import { PrismaClient } from '../src/generated/prisma/client.js';
import { PrismaPg } from '@prisma/adapter-pg';
import dotenv from 'dotenv';

dotenv.config();

const adapter = new PrismaPg({ connectionString: process.env.DATABASE_URL! });
const prisma = new PrismaClient({ adapter });

async function main() {
  // Get the test user (Emma) and admin
  let emma = await prisma.user.findUnique({ where: { email: 'emma@test.com' } });
  const admin = await prisma.user.findUnique({ where: { email: 'admin@olove.app' } });

  if (!emma || !admin) {
    console.error('Run the main seed first, and sign up a test user');
    return;
  }

  // Get all best-for tags
  const tags = await prisma.bestForTag.findMany();
  const tagMap: Record<string, string> = {};
  tags.forEach((t) => { tagMap[t.name] = t.id; });

  // Venues with ratings
  const venueData = [
    {
      name: 'Bemelmans Bar',
      address: '35 E 76th St, New York, NY 10021',
      neighborhood: 'Upper East Side',
      resyUrl: 'https://resy.com/cities/ny/bemelmans-bar',
      martinis: [
        { name: 'Classic Dry Martini', rating: 5, review: 'Perfection. Ice cold, proper coupe glass, in one of the most beautiful rooms in NYC.' },
        { name: 'Dirty Martini', rating: 4, review: 'Excellent olive brine ratio. The murals make everything taste better.' },
      ],
      venueRating: { rating: 5, review: 'The gold standard. Live piano, Madeline murals, flawless martinis.', bestFor: ['Special Occasion', 'Vibes / Ambiance', 'Classic Martini'] },
    },
    {
      name: 'Dante',
      address: '79-81 MacDougal St, New York, NY 10012',
      neighborhood: 'West Village',
      resyUrl: 'https://resy.com/cities/ny/dante',
      martinis: [
        { name: 'Classic Dry Martini', rating: 5, review: 'Textbook perfect. Great gin selection too.' },
        { name: 'Espresso Martini', rating: 4, review: 'One of the best in the city. Rich crema on top.' },
      ],
      venueRating: { rating: 5, review: 'World-class bar. Never misses.', bestFor: ['Date Night', 'Classic Martini', 'Espresso Martini'] },
    },
    {
      name: 'The Polo Bar',
      address: '1 E 55th St, New York, NY 10022',
      neighborhood: 'Midtown',
      resyUrl: 'https://resy.com/cities/ny/the-polo-bar',
      martinis: [
        { name: 'Classic Dry Martini', rating: 3, review: 'Fine but nothing special for the price. You are paying for the room.' },
      ],
      venueRating: { rating: 3, review: 'Beautiful space, overpriced drinks. More about the scene than the cocktails.', bestFor: ['People Watching', 'Special Occasion'] },
    },
    {
      name: 'Attaboy',
      address: '134 Eldridge St, New York, NY 10002',
      neighborhood: 'Lower East Side',
      resyUrl: 'https://resy.com/cities/ny/attaboy',
      martinis: [
        { name: 'Bartender\'s Choice Martini', rating: 5, review: 'Tell them you want a martini and let them work. Absolute magic.' },
        { name: 'Dirty Martini Riff', rating: 5, review: 'They do a twist on the dirty martini that is unreal. Trust the bartender.' },
      ],
      venueRating: { rating: 5, review: 'No menu, no sign, no pretension. Just the best cocktails in NYC.', bestFor: ['Late Night', 'Vibes / Ambiance', 'Dirty Martini'] },
    },
    {
      name: 'Katana Kitten',
      address: '531 Hudson St, New York, NY 10014',
      neighborhood: 'West Village',
      resyUrl: 'https://resy.com/cities/ny/katana-kitten',
      martinis: [
        { name: 'Japanese-Style Martini', rating: 4, review: 'Unique twist with Japanese gin. Super clean and aromatic.' },
      ],
      venueRating: { rating: 4, review: 'Fun Japanese-American cocktail bar. Great vibe, creative drinks.', bestFor: ['Date Night', 'Vibes / Ambiance'] },
    },
    {
      name: 'Temple Bar',
      address: '332 Lafayette St, New York, NY 10012',
      neighborhood: 'NoHo',
      resyUrl: 'https://resy.com/cities/ny/temple-bar',
      martinis: [
        { name: 'Classic Dry Martini', rating: 4, review: 'Old school NYC martini bar energy. Solid pour.' },
        { name: 'Vesper Martini', rating: 5, review: 'Best Vesper in the city. Period.' },
      ],
      venueRating: { rating: 4, review: 'Dark, moody, romantic. The martini bar NYC deserves.', bestFor: ['Date Night', 'Classic Martini', 'Pre-Dinner'] },
    },
    {
      name: 'The Campbell',
      address: '15 Vanderbilt Ave, New York, NY 10017',
      neighborhood: 'Midtown',
      resyUrl: 'https://resy.com/cities/ny/the-campbell',
      martinis: [
        { name: 'Classic Dry Martini', rating: 4, review: 'Grand Central never looked so good. Great martini in a stunning room.' },
      ],
      venueRating: { rating: 4, review: 'Jaw-dropping space inside Grand Central. Martinis are legit too.', bestFor: ['Pre-Dinner', 'Special Occasion', 'Vibes / Ambiance'] },
    },
    {
      name: 'Employees Only',
      address: '510 Hudson St, New York, NY 10014',
      neighborhood: 'West Village',
      resyUrl: 'https://resy.com/cities/ny/employees-only',
      martinis: [
        { name: 'Classic Dry Martini', rating: 4, review: 'Speakeasy vibes with substance. These guys know what they are doing.' },
        { name: 'Espresso Martini', rating: 3, review: 'Decent but not their best work. Stick to the classics here.' },
      ],
      venueRating: { rating: 4, review: 'Late night classic. The psychic at the door is a nice touch.', bestFor: ['Late Night', 'Happy Hour', 'Classic Martini'] },
    },
    {
      name: 'Bar Pisellino',
      address: '52 Grove St, New York, NY 10014',
      neighborhood: 'West Village',
      resyUrl: 'https://resy.com/cities/ny/bar-pisellino',
      martinis: [
        { name: 'Martini', rating: 4, review: 'Italian-leaning bar that does a beautiful, simple martini.' },
      ],
      venueRating: { rating: 4, review: 'Gorgeous Italian cafe-bar. Perfect for an afternoon martini.', bestFor: ['Pre-Dinner', 'People Watching', 'Date Night'] },
    },
    {
      name: 'Maison Premiere',
      address: '298 Bedford Ave, Brooklyn, NY 11249',
      neighborhood: 'Williamsburg',
      resyUrl: 'https://resy.com/cities/ny/maison-premiere',
      martinis: [
        { name: 'Classic Dry Martini', rating: 5, review: 'Brooklyn\'s best martini. Absinthe rinse option is chef\'s kiss.' },
        { name: 'Dirty Martini', rating: 4, review: 'House-made olive brine. Come on.' },
      ],
      venueRating: { rating: 5, review: 'New Orleans meets Brooklyn. Oysters + martinis = perfect evening.', bestFor: ['Date Night', 'Classic Martini', 'Special Occasion'] },
    },
  ];

  const users = [emma, admin];

  for (const v of venueData) {
    const venue = await prisma.venue.create({
      data: {
        name: v.name,
        address: v.address,
        neighborhood: v.neighborhood,
        resyUrl: v.resyUrl,
        addedById: emma.id,
      },
    });
    console.log(`Created venue: ${venue.name}`);

    // Add martini ratings (alternate between users)
    for (let i = 0; i < v.martinis.length; i++) {
      const m = v.martinis[i];
      const user = users[i % users.length];
      await prisma.martiniRating.create({
        data: {
          userId: user.id,
          venueId: venue.id,
          martiniName: m.name,
          oliveRating: m.rating,
          reviewText: m.review,
        },
      });
    }

    // Add venue rating
    const venueRating = await prisma.venueRating.create({
      data: {
        userId: emma.id,
        venueId: venue.id,
        oliveRating: v.venueRating.rating,
        reviewText: v.venueRating.review,
      },
    });

    // Add best-for tags
    for (const tagName of v.venueRating.bestFor) {
      if (tagMap[tagName]) {
        await prisma.venueRatingBestFor.create({
          data: {
            venueRatingId: venueRating.id,
            bestForTagId: tagMap[tagName],
          },
        });
      }
    }
  }

  console.log(`\nSeeded ${venueData.length} venues with ratings!`);
}

main()
  .catch(console.error)
  .finally(() => prisma.$disconnect());
