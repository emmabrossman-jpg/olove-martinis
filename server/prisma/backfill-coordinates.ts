import { PrismaClient } from '../src/generated/prisma/client.js';
import { PrismaPg } from '@prisma/adapter-pg';
import { geocodeAddress } from '../src/utils/geocode.js';

const connectionString = process.env.DATABASE_URL || 'postgresql://emmabrossman@localhost:5432/olove_martinis';
const adapter = new PrismaPg({ connectionString });
const prisma = new PrismaClient({ adapter });

async function backfill() {
  const venues = await prisma.venue.findMany({
    where: { latitude: null },
  });

  console.log(`Found ${venues.length} venues without coordinates`);

  for (const venue of venues) {
    if (!venue.address) {
      console.log(`  Skipping "${venue.name}" — no address`);
      continue;
    }

    const coords = await geocodeAddress(venue.address);
    if (coords) {
      await prisma.venue.update({
        where: { id: venue.id },
        data: { latitude: coords.latitude, longitude: coords.longitude },
      });
      console.log(`  ✓ ${venue.name}: ${coords.latitude}, ${coords.longitude}`);
    } else {
      console.log(`  ✗ ${venue.name}: geocoding failed`);
    }

    // Nominatim requires ~1s between requests
    await new Promise((r) => setTimeout(r, 1100));
  }

  console.log('Done!');
  await prisma.$disconnect();
}

backfill().catch((err) => {
  console.error(err);
  process.exit(1);
});
