import { PrismaClient } from './generated/prisma/client.js';
import { PrismaPg } from '@prisma/adapter-pg';

const connectionString = process.env.DATABASE_URL || 'postgresql://emmabrossman@localhost:5432/olove_martinis';
const adapter = new PrismaPg({ connectionString });
export const prisma = new PrismaClient({ adapter });
