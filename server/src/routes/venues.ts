import { Router, Response } from 'express';
import { prisma } from '../db';
import { authenticate, AuthRequest } from '../middleware/auth';
import { searchPlace, getPlaceSummary } from '../utils/google-places';

const router = Router();

// GET /venues — list & search venues
router.get('/', authenticate, async (req: AuthRequest, res: Response) => {
  try {
    const { search, min_rating, best_for } = req.query;

    const where: any = {};

    // Search by name
    if (search && typeof search === 'string') {
      where.name = { contains: search, mode: 'insensitive' };
    }

    let venues = await prisma.venue.findMany({
      where,
      include: {
        venueRatings: {
          include: {
            bestForTags: { include: { bestForTag: true } },
          },
        },
        martiniRatings: true,
      },
      orderBy: { createdAt: 'desc' },
    });

    // Compute avg ratings and best-for tags
    let result = venues.map((v) => {
      const venueAvg = v.venueRatings.length
        ? v.venueRatings.reduce((sum, r) => sum + r.oliveRating, 0) / v.venueRatings.length
        : null;
      const martiniAvg = v.martiniRatings.length
        ? v.martiniRatings.reduce((sum, r) => sum + r.oliveRating, 0) / v.martiniRatings.length
        : null;

      // Count best-for tags across all venue ratings
      const tagCounts: Record<string, { id: string; name: string; count: number }> = {};
      v.venueRatings.forEach((vr) => {
        vr.bestForTags.forEach((bt) => {
          const tag = bt.bestForTag;
          if (!tagCounts[tag.id]) {
            tagCounts[tag.id] = { id: tag.id, name: tag.name, count: 0 };
          }
          tagCounts[tag.id].count++;
        });
      });
      const bestForTags = Object.values(tagCounts).sort((a, b) => b.count - a.count);

      return {
        id: v.id,
        name: v.name,
        address: v.address,
        neighborhood: v.neighborhood,
        resyUrl: v.resyUrl,
        note: v.note,
        latitude: v.latitude,
        longitude: v.longitude,
        avgVenueRating: venueAvg ? Math.round(venueAvg * 10) / 10 : null,
        avgMartiniRating: martiniAvg ? Math.round(martiniAvg * 10) / 10 : null,
        ratingCount: v.venueRatings.length + v.martiniRatings.length,
        createdAt: v.createdAt,
        addedBy: v.addedById,
        bestForTags,
      };
    });

    // Filter by min rating
    if (min_rating) {
      const minR = parseFloat(min_rating as string);
      result = result.filter(
        (v) => (v.avgVenueRating && v.avgVenueRating >= minR) || (v.avgMartiniRating && v.avgMartiniRating >= minR)
      );
    }

    // Filter by best-for tag
    if (best_for && typeof best_for === 'string') {
      result = result.filter((v) => v.bestForTags.some((t) => t.id === best_for));
    }

    res.json(result);
  } catch (err) {
    console.error('Get venues error:', err);
    res.status(500).json({ message: 'Server error' });
  }
});

// GET /venues/suggest — suggest a bar tonight
router.get('/suggest', authenticate, async (req: AuthRequest, res: Response) => {
  try {
    const userId = req.userId!;
    const excludeId = req.query.exclude as string | undefined;
    const userLat = req.query.lat ? parseFloat(req.query.lat as string) : null;
    const userLng = req.query.lng ? parseFloat(req.query.lng as string) : null;

    // Fetch user profile
    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: { martiniOrder: true, strength: true },
    });

    // Detect spirit preference from martiniOrder
    const orderLower = (user?.martiniOrder || '').toLowerCase();
    let preferredSpirit: string | null = null;
    if (orderLower.includes('gin')) preferredSpirit = 'Gin';
    else if (orderLower.includes('vodka')) preferredSpirit = 'Vodka';

    // Detect style preference from martiniOrder
    let preferredStyle: string | null = null;
    for (const s of ['dirty', 'classic', 'twist', 'funky']) {
      if (orderLower.includes(s)) { preferredStyle = s; break; }
    }

    // User's rated venue IDs
    const [userMartiniRatings, userVenueRatings, userWantToTry] = await Promise.all([
      prisma.martiniRating.findMany({ where: { userId }, select: { venueId: true } }),
      prisma.venueRating.findMany({ where: { userId }, select: { venueId: true } }),
      prisma.wantToTry.findMany({ where: { userId }, select: { venueId: true } }),
    ]);
    const ratedVenueIds = new Set([
      ...userMartiniRatings.map((r) => r.venueId),
      ...userVenueRatings.map((r) => r.venueId),
    ]);
    const wantToTryIds = new Set(userWantToTry.map((w) => w.venueId));

    // All venues with ratings (flat queries to avoid deep nesting)
    const [venues, allMartiniRatings, allVenueRatings] = await Promise.all([
      prisma.venue.findMany({
        select: { id: true, name: true, neighborhood: true, address: true, latitude: true, longitude: true, resyUrl: true },
      }),
      prisma.martiniRating.findMany({
        select: { venueId: true, oliveRating: true, spirit: true, style: true, userId: true },
      }),
      prisma.venueRating.findMany({
        select: { venueId: true, oliveRating: true, userId: true },
      }),
    ]);

    // Index ratings by venue
    const martiniByVenue: Record<string, typeof allMartiniRatings> = {};
    for (const r of allMartiniRatings) {
      (martiniByVenue[r.venueId] ||= []).push(r);
    }
    const venueRByVenue: Record<string, typeof allVenueRatings> = {};
    for (const r of allVenueRatings) {
      (venueRByVenue[r.venueId] ||= []).push(r);
    }

    // Haversine distance in km
    function distanceKm(lat1: number, lng1: number, lat2: number, lng2: number): number {
      const R = 6371;
      const dLat = (lat2 - lat1) * Math.PI / 180;
      const dLng = (lng2 - lng1) * Math.PI / 180;
      const a = Math.sin(dLat / 2) ** 2 +
        Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) * Math.sin(dLng / 2) ** 2;
      return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    }

    // Score each venue
    const scored = venues
      .filter((v) => v.id !== excludeId)
      .map((v) => {
        const reasons: string[] = [];
        const vMartini = martiniByVenue[v.id] || [];
        const vVenue = venueRByVenue[v.id] || [];

        // ── 1. TASTE MATCH (40 pts) ──
        let tasteScore = 0;

        if (preferredSpirit) {
          const spiritMatches = vMartini.filter(
            (r) => r.userId !== userId && r.spirit?.toLowerCase() === preferredSpirit!.toLowerCase()
          );
          if (spiritMatches.length > 0) {
            tasteScore += 20;
            reasons.push(`Matches your ${preferredSpirit.toLowerCase()} preference`);
          }
        }

        if (preferredStyle) {
          const hasStyleMatch = vMartini.some(
            (r) => r.userId !== userId && r.style?.toLowerCase() === preferredStyle
          );
          if (hasStyleMatch) {
            tasteScore += 20;
            reasons.push(`Matches your "${preferredStyle}" style`);
          }
        }

        if (!preferredSpirit && !preferredStyle) {
          tasteScore += Math.min((vMartini.length + vVenue.length) * 3, 20);
        }

        // ── 2. COMMUNITY RATING (30 pts) ──
        const otherRatings = [
          ...vMartini.filter((r) => r.userId !== userId).map((r) => r.oliveRating),
          ...vVenue.filter((r) => r.userId !== userId).map((r) => r.oliveRating),
        ];
        const avgRating = otherRatings.length > 0
          ? otherRatings.reduce((a, b) => a + b, 0) / otherRatings.length
          : 0;
        const raterCount = new Set([
          ...vMartini.filter((r) => r.userId !== userId).map((r) => r.userId),
          ...vVenue.filter((r) => r.userId !== userId).map((r) => r.userId),
        ]).size;

        const ratingBase = (avgRating / 5) * 20;
        const popularityBonus = Math.min(raterCount, 5) * 2;
        const communityScore = ratingBase + popularityBonus;

        if (avgRating >= 4) {
          reasons.push(`Rated ${avgRating.toFixed(1)} by the community`);
        }
        if (raterCount >= 3) {
          reasons.push(`${raterCount} people have been here`);
        }

        // ── 3. NOT BEEN YET (20 pts) ──
        let noveltyScore = 0;
        if (!ratedVenueIds.has(v.id)) {
          noveltyScore += 15;
          reasons.push("You haven't been yet");
        }
        if (wantToTryIds.has(v.id)) {
          noveltyScore += 5;
          reasons.push("On your want-to-try list");
        }

        // ── 4. NEARBY (10 pts) ──
        let nearbyScore = 0;
        let distanceMiles: number | null = null;
        if (userLat && userLng && v.latitude && v.longitude) {
          const km = distanceKm(userLat, userLng, v.latitude, v.longitude);
          distanceMiles = Math.round(km * 0.621371 * 10) / 10;
          nearbyScore = Math.max(0, 10 * (1 - km / 1.6));
          if (distanceMiles <= 0.5) {
            reasons.push(`${distanceMiles} mi away`);
          }
        }

        const totalScore = tasteScore + communityScore + noveltyScore + nearbyScore;

        return {
          venue: {
            id: v.id,
            name: v.name,
            neighborhood: v.neighborhood,
            address: v.address,
            latitude: v.latitude,
            longitude: v.longitude,
            resyUrl: v.resyUrl,
          },
          score: Math.round(totalScore),
          breakdown: {
            taste: Math.round(tasteScore),
            community: Math.round(communityScore),
            novelty: Math.round(noveltyScore),
            nearby: Math.round(nearbyScore),
          },
          avgRating: avgRating ? Math.round(avgRating * 10) / 10 : null,
          raterCount,
          distanceMiles,
          reasons: reasons.slice(0, 3),
        };
      })
      .sort((a, b) => b.score - a.score);

    if (scored.length === 0) {
      res.json(null);
      return;
    }

    res.json(scored[0]);
  } catch (err) {
    console.error('Suggest venue error:', err);
    res.status(500).json({ message: 'Server error' });
  }
});

// GET /venues/:id — venue detail
router.get('/:id', authenticate, async (req: AuthRequest, res: Response) => {
  try {
    const venue = await prisma.venue.findUnique({
      where: { id: req.params.id },
      include: {
        venueRatings: {
          include: {
            user: { select: { id: true, name: true, email: true, createdAt: true } },
            bestForTags: { include: { bestForTag: true } },
          },
          orderBy: { createdAt: 'desc' },
        },
        martiniRatings: {
          include: {
            user: { select: { id: true, name: true, email: true, createdAt: true } },
          },
          orderBy: { createdAt: 'desc' },
        },
      },
    });

    if (!venue) {
      res.status(404).json({ message: 'Venue not found' });
      return;
    }

    const venueAvg = venue.venueRatings.length
      ? venue.venueRatings.reduce((sum, r) => sum + r.oliveRating, 0) / venue.venueRatings.length
      : null;
    const martiniAvg = venue.martiniRatings.length
      ? venue.martiniRatings.reduce((sum, r) => sum + r.oliveRating, 0) / venue.martiniRatings.length
      : null;

    const tagCounts: Record<string, { id: string; name: string; count: number }> = {};
    venue.venueRatings.forEach((vr) => {
      vr.bestForTags.forEach((bt) => {
        const tag = bt.bestForTag;
        if (!tagCounts[tag.id]) {
          tagCounts[tag.id] = { id: tag.id, name: tag.name, count: 0 };
        }
        tagCounts[tag.id].count++;
      });
    });

    // Count unique raters
    const raterIds = new Set<string>();
    venue.venueRatings.forEach((r) => raterIds.add(r.userId));
    venue.martiniRatings.forEach((r) => raterIds.add(r.userId));

    // Get Google Places details (summary + hours), cache hours on first fetch
    let googleSummary: string | null = null;
    let hours: string | null = venue.hours;
    try {
      const details = await getPlaceSummary(`${venue.name} ${venue.neighborhood} NYC`);
      googleSummary = details?.editorialSummary || null;
      if (!venue.hours && details?.hours) {
        hours = details.hours;
        await prisma.venue.update({
          where: { id: venue.id },
          data: { hours },
        });
      }
    } catch {}

    res.json({
      id: venue.id,
      name: venue.name,
      address: venue.address,
      neighborhood: venue.neighborhood,
      resyUrl: venue.resyUrl,
      note: venue.note,
      hours,
      latitude: venue.latitude,
      longitude: venue.longitude,
      avgVenueRating: venueAvg ? Math.round(venueAvg * 10) / 10 : null,
      avgMartiniRating: martiniAvg ? Math.round(martiniAvg * 10) / 10 : null,
      ratingCount: venue.venueRatings.length + venue.martiniRatings.length,
      raterCount: raterIds.size,
      googleSummary,
      createdAt: venue.createdAt,
      addedBy: venue.addedById,
      bestForTags: Object.values(tagCounts).sort((a, b) => b.count - a.count),
      venueRatings: venue.venueRatings,
      martiniRatings: venue.martiniRatings,
    });
  } catch (err) {
    console.error('Get venue error:', err);
    res.status(500).json({ message: 'Server error' });
  }
});

// POST /venues — add a new venue
router.post('/', authenticate, async (req: AuthRequest, res: Response) => {
  try {
    const { name, address, neighborhood, resyUrl, note } = req.body;

    if (!name) {
      res.status(400).json({ message: 'Venue name is required' });
      return;
    }

    // Use Google Places to enrich venue data
    let finalAddress = address || '';
    let finalNeighborhood = neighborhood || '';
    let latitude: number | null = null;
    let longitude: number | null = null;

    const place = await searchPlace(`${name} ${neighborhood || ''} NYC`);
    if (place) {
      if (!finalAddress) finalAddress = place.address;
      if (!finalNeighborhood && place.neighborhood) finalNeighborhood = place.neighborhood;
      latitude = place.latitude;
      longitude = place.longitude;
    }

    const venue = await prisma.venue.create({
      data: {
        name,
        address: finalAddress,
        neighborhood: finalNeighborhood,
        resyUrl: resyUrl || null,
        note: note || null,
        latitude,
        longitude,
        addedById: req.userId!,
      },
    });

    res.status(201).json(venue);
  } catch (err) {
    console.error('Create venue error:', err);
    res.status(500).json({ message: 'Server error' });
  }
});

export default router;
