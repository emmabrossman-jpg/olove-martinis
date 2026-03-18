import { Router, Response } from 'express';
import { prisma } from '../db';
import { authenticate, AuthRequest } from '../middleware/auth';

const router = Router();

// Check if a venue was on the user's want-to-try list, and remove it if so.
// Returns true if it was on the list (i.e. the user "completed" it).
async function completeWantToTry(userId: string, venueId: string): Promise<boolean> {
  const wantToTry = await prisma.wantToTry.findUnique({
    where: { userId_venueId: { userId, venueId } },
  });
  if (wantToTry) {
    await prisma.wantToTry.delete({
      where: { userId_venueId: { userId, venueId } },
    });
    return true;
  }
  return false;
}

// POST /venues/:id/martini-ratings
router.post('/venues/:id/martini-ratings', authenticate, async (req: AuthRequest, res: Response) => {
  try {
    const { martiniName, spirit, style, strength, oliveRating, reviewText } = req.body;

    if (!oliveRating) {
      res.status(400).json({ message: 'Olive rating is required' });
      return;
    }

    if (oliveRating < 1 || oliveRating > 5) {
      res.status(400).json({ message: 'Rating must be 1-5' });
      return;
    }

    const venue = await prisma.venue.findUnique({ where: { id: req.params.id } });
    if (!venue) {
      res.status(404).json({ message: 'Venue not found' });
      return;
    }

    const rating = await prisma.martiniRating.create({
      data: {
        userId: req.userId!,
        venueId: req.params.id,
        martiniName: martiniName || '',
        spirit: spirit || null,
        style: style || null,
        strength: strength || null,
        oliveRating,
        reviewText: reviewText || null,
      },
      include: {
        user: { select: { id: true, name: true, email: true, createdAt: true } },
        venue: true,
      },
    });

    const completedWantToTry = await completeWantToTry(req.userId!, req.params.id);

    res.status(201).json({ ...rating, completedWantToTry });
  } catch (err) {
    console.error('Create martini rating error:', err);
    res.status(500).json({ message: 'Server error' });
  }
});

// POST /venues/:id/venue-ratings
router.post('/venues/:id/venue-ratings', authenticate, async (req: AuthRequest, res: Response) => {
  try {
    const { oliveRating, bestForTagIds, reviewText } = req.body;

    if (!oliveRating) {
      res.status(400).json({ message: 'Rating is required' });
      return;
    }

    if (oliveRating < 1 || oliveRating > 5) {
      res.status(400).json({ message: 'Rating must be 1-5' });
      return;
    }

    const venue = await prisma.venue.findUnique({ where: { id: req.params.id } });
    if (!venue) {
      res.status(404).json({ message: 'Venue not found' });
      return;
    }

    const rating = await prisma.venueRating.create({
      data: {
        userId: req.userId!,
        venueId: req.params.id,
        oliveRating,
        reviewText: reviewText || null,
        bestForTags: {
          create: (bestForTagIds || []).map((tagId: string) => ({
            bestForTagId: tagId,
          })),
        },
      },
      include: {
        user: { select: { id: true, name: true, email: true, createdAt: true } },
        venue: true,
        bestForTags: { include: { bestForTag: true } },
      },
    });

    const completedWantToTry = await completeWantToTry(req.userId!, req.params.id);

    res.status(201).json({ ...rating, completedWantToTry });
  } catch (err) {
    console.error('Create venue rating error:', err);
    res.status(500).json({ message: 'Server error' });
  }
});

// GET /feed — group feed, newest first
router.get('/feed', authenticate, async (req: AuthRequest, res: Response) => {
  try {
    const page = parseInt(req.query.page as string) || 1;
    const limit = 20;
    const skip = (page - 1) * limit;

    const [martiniRatings, venueRatings, wantToTryItems] = await Promise.all([
      prisma.martiniRating.findMany({
        include: {
          user: { select: { id: true, name: true, email: true, createdAt: true } },
          venue: true,
        },
        orderBy: { createdAt: 'desc' },
        take: limit,
        skip,
      }),
      prisma.venueRating.findMany({
        include: {
          user: { select: { id: true, name: true, email: true, createdAt: true } },
          venue: true,
          bestForTags: { include: { bestForTag: true } },
        },
        orderBy: { createdAt: 'desc' },
        take: limit,
        skip,
      }),
      prisma.wantToTry.findMany({
        include: {
          user: { select: { id: true, name: true, email: true, createdAt: true } },
          venue: true,
        },
        orderBy: { createdAt: 'desc' },
        take: limit,
        skip,
      }),
    ]);

    const feed = [
      ...martiniRatings.map((r) => ({
        id: r.id,
        type: 'martini' as const,
        userId: r.userId,
        venueId: r.venueId,
        oliveRating: r.oliveRating,
        reviewText: r.reviewText,
        createdAt: r.createdAt.toISOString(),
        martiniName: r.martiniName,
        user: r.user,
        venue: r.venue,
      })),
      ...venueRatings.map((r) => ({
        id: r.id,
        type: 'venue' as const,
        userId: r.userId,
        venueId: r.venueId,
        oliveRating: r.oliveRating,
        reviewText: r.reviewText,
        createdAt: r.createdAt.toISOString(),
        bestForTags: r.bestForTags.map((bt) => bt.bestForTag),
        user: r.user,
        venue: r.venue,
      })),
      ...wantToTryItems.map((w) => ({
        id: w.id,
        type: 'wantToTry' as const,
        userId: w.userId,
        venueId: w.venueId,
        createdAt: w.createdAt.toISOString(),
        user: w.user,
        venue: w.venue,
      })),
    ].sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());

    res.json(feed.slice(0, limit));
  } catch (err) {
    console.error('Feed error:', err);
    res.status(500).json({ message: 'Server error' });
  }
});

// GET /me — current user with profile and stats
router.get('/me', authenticate, async (req: AuthRequest, res: Response) => {
  try {
    const user = await prisma.user.findUnique({
      where: { id: req.userId },
      select: {
        id: true, name: true, email: true, createdAt: true,
        bio: true, martiniOrder: true, strength: true, city: true,
      },
    });
    if (!user) {
      res.status(404).json({ message: 'User not found' });
      return;
    }

    // Compute stats
    const [martiniCount, venueRatingCount, wantToTryCount, martiniRatings] = await Promise.all([
      prisma.martiniRating.count({ where: { userId: req.userId } }),
      prisma.venueRating.count({ where: { userId: req.userId } }),
      prisma.wantToTry.count({ where: { userId: req.userId } }),
      prisma.martiniRating.findMany({
        where: { userId: req.userId },
        select: { oliveRating: true },
      }),
    ]);

    const allRatings = [
      ...martiniRatings.map((r) => r.oliveRating),
    ];
    const avgOliveScore = allRatings.length > 0
      ? Math.round((allRatings.reduce((a, b) => a + b, 0) / allRatings.length) * 10) / 10
      : null;

    res.json({
      ...user,
      stats: {
        martiniCount,
        avgOliveScore,
        wantToTryCount,
      },
    });
  } catch (err) {
    console.error('Get me error:', err);
    res.status(500).json({ message: 'Server error' });
  }
});

// PATCH /me — update user profile
router.patch('/me', authenticate, async (req: AuthRequest, res: Response) => {
  try {
    const { bio, martiniOrder, strength, city, name } = req.body;

    const user = await prisma.user.update({
      where: { id: req.userId },
      data: {
        ...(name !== undefined && { name }),
        ...(bio !== undefined && { bio }),
        ...(martiniOrder !== undefined && { martiniOrder }),
        ...(strength !== undefined && { strength }),
        ...(city !== undefined && { city }),
      },
      select: {
        id: true, name: true, email: true, createdAt: true,
        bio: true, martiniOrder: true, strength: true, city: true,
      },
    });

    res.json(user);
  } catch (err) {
    console.error('Update profile error:', err);
    res.status(500).json({ message: 'Server error' });
  }
});

// GET /me/ratings — current user's rating history
router.get('/me/ratings', authenticate, async (req: AuthRequest, res: Response) => {
  try {
    const [martiniRatings, venueRatings] = await Promise.all([
      prisma.martiniRating.findMany({
        where: { userId: req.userId },
        include: {
          user: { select: { id: true, name: true, email: true, createdAt: true } },
          venue: true,
        },
        orderBy: { createdAt: 'desc' },
      }),
      prisma.venueRating.findMany({
        where: { userId: req.userId },
        include: {
          user: { select: { id: true, name: true, email: true, createdAt: true } },
          venue: true,
          bestForTags: { include: { bestForTag: true } },
        },
        orderBy: { createdAt: 'desc' },
      }),
    ]);

    const ratings = [
      ...martiniRatings.map((r) => ({
        id: r.id,
        type: 'martini' as const,
        userId: r.userId,
        venueId: r.venueId,
        oliveRating: r.oliveRating,
        reviewText: r.reviewText,
        createdAt: r.createdAt.toISOString(),
        martiniName: r.martiniName,
        user: r.user,
        venue: r.venue,
      })),
      ...venueRatings.map((r) => ({
        id: r.id,
        type: 'venue' as const,
        userId: r.userId,
        venueId: r.venueId,
        oliveRating: r.oliveRating,
        reviewText: r.reviewText,
        createdAt: r.createdAt.toISOString(),
        bestForTags: r.bestForTags.map((bt) => bt.bestForTag),
        user: r.user,
        venue: r.venue,
      })),
    ].sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());

    res.json(ratings);
  } catch (err) {
    console.error('My ratings error:', err);
    res.status(500).json({ message: 'Server error' });
  }
});

// POST /venues/:id/want-to-try — mark a venue as want-to-try
router.post('/venues/:id/want-to-try', authenticate, async (req: AuthRequest, res: Response) => {
  try {
    const venue = await prisma.venue.findUnique({ where: { id: req.params.id } });
    if (!venue) {
      res.status(404).json({ message: 'Venue not found' });
      return;
    }

    const existing = await prisma.wantToTry.findUnique({
      where: { userId_venueId: { userId: req.userId!, venueId: req.params.id } },
    });
    if (existing) {
      res.json(existing);
      return;
    }

    const wantToTry = await prisma.wantToTry.create({
      data: {
        userId: req.userId!,
        venueId: req.params.id,
      },
      include: {
        user: { select: { id: true, name: true, email: true, createdAt: true } },
        venue: true,
      },
    });

    res.status(201).json(wantToTry);
  } catch (err) {
    console.error('Add want-to-try error:', err);
    res.status(500).json({ message: 'Server error' });
  }
});

// DELETE /venues/:id/want-to-try — remove from want-to-try
router.delete('/venues/:id/want-to-try', authenticate, async (req: AuthRequest, res: Response) => {
  try {
    await prisma.wantToTry.deleteMany({
      where: { userId: req.userId!, venueId: req.params.id },
    });
    res.json({ message: 'Removed from want-to-try' });
  } catch (err) {
    console.error('Remove want-to-try error:', err);
    res.status(500).json({ message: 'Server error' });
  }
});

// GET /me/want-to-try — list current user's want-to-try venue IDs
router.get('/me/want-to-try', authenticate, async (req: AuthRequest, res: Response) => {
  try {
    const items = await prisma.wantToTry.findMany({
      where: { userId: req.userId },
      orderBy: { createdAt: 'desc' },
    });
    res.json(items.map((item) => item.venueId));
  } catch (err) {
    console.error('Get want-to-try error:', err);
    res.status(500).json({ message: 'Server error' });
  }
});

// GET /me/want-to-try-venues — list with full venue details
router.get('/me/want-to-try-venues', authenticate, async (req: AuthRequest, res: Response) => {
  try {
    const items = await prisma.wantToTry.findMany({
      where: { userId: req.userId },
      include: {
        venue: true,
      },
      orderBy: { createdAt: 'desc' },
    });
    res.json(items.map((item) => ({
      id: item.id,
      venueId: item.venueId,
      createdAt: item.createdAt.toISOString(),
      venue: item.venue,
    })));
  } catch (err) {
    console.error('Get want-to-try venues error:', err);
    res.status(500).json({ message: 'Server error' });
  }
});

// GET /best-for-tags — list all tags
router.get('/best-for-tags', authenticate, async (_req: AuthRequest, res: Response) => {
  try {
    const tags = await prisma.bestForTag.findMany({ orderBy: { name: 'asc' } });
    res.json(tags);
  } catch (err) {
    console.error('Tags error:', err);
    res.status(500).json({ message: 'Server error' });
  }
});

export default router;
