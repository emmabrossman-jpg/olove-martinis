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
