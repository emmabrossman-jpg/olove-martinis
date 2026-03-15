import { PrismaClient } from '../src/generated/prisma/client.js';
import { PrismaPg } from '@prisma/adapter-pg';
import bcrypt from 'bcryptjs';
import dotenv from 'dotenv';

dotenv.config();

const adapter = new PrismaPg({ connectionString: process.env.DATABASE_URL! });
const prisma = new PrismaClient({ adapter });

async function main() {
  // Seed Best For Tags
  const tags = [
    'Date Night',
    'Happy Hour',
    'Classic Martini',
    'Dirty Martini',
    'Espresso Martini',
    'Vibes / Ambiance',
    'Late Night',
    'Pre-Dinner',
    'People Watching',
    'Special Occasion',
    // Venue vibe tags
    'Classic & Classy',
    'Divey & Fun',
    'Loud & Lively',
    'Dance Dance Dance',
  ];

  for (const name of tags) {
    await prisma.bestForTag.upsert({
      where: { name },
      update: {},
      create: { name },
    });
  }

  console.log(`Seeded ${tags.length} Best For tags`);

  // Create an admin user to own invite codes
  const adminEmail = 'admin@olove.app';
  let admin = await prisma.user.findUnique({ where: { email: adminEmail } });

  if (!admin) {
    admin = await prisma.user.create({
      data: {
        name: 'Admin',
        email: adminEmail,
        password: await bcrypt.hash('admin-password-change-me', 12),
      },
    });
    console.log('Created admin user');
  }

  // Create starter invite codes
  const codes = ['OLOVE2026', 'MARTINI1', 'SHAKEN', 'STIRRED', 'DIRTYMARTINI'];

  for (const code of codes) {
    await prisma.inviteCode.upsert({
      where: { code },
      update: {},
      create: { code, createdById: admin.id },
    });
  }

  console.log(`Seeded ${codes.length} invite codes: ${codes.join(', ')}`);
}

main()
  .catch(console.error)
  .finally(() => prisma.$disconnect());
