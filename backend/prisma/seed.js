import 'dotenv/config';
import bcrypt from 'bcryptjs';
import { PrismaClient } from '../src/generated/prisma/index.js';

const prisma = new PrismaClient();

async function main() {
  const { BOOTSTRAP_ADMIN_NAME, BOOTSTRAP_ADMIN_EMAIL, BOOTSTRAP_ADMIN_PASSWORD } = process.env;
  if (!BOOTSTRAP_ADMIN_NAME || !BOOTSTRAP_ADMIN_EMAIL || !BOOTSTRAP_ADMIN_PASSWORD) {
    throw new Error('Set BOOTSTRAP_ADMIN_NAME, BOOTSTRAP_ADMIN_EMAIL, and BOOTSTRAP_ADMIN_PASSWORD before seeding.');
  }
  if (BOOTSTRAP_ADMIN_PASSWORD.length < 12) {
    throw new Error('BOOTSTRAP_ADMIN_PASSWORD must contain at least 12 characters.');
  }

  const passwordHash = await bcrypt.hash(BOOTSTRAP_ADMIN_PASSWORD, 12);
  await prisma.user.upsert({
    where: { email: BOOTSTRAP_ADMIN_EMAIL.trim().toLowerCase() },
    update: {
      name: BOOTSTRAP_ADMIN_NAME.trim(),
      passwordHash,
      role: 'SUPER_ADMIN',
      status: 'ACTIVE',
    },
    create: {
      name: BOOTSTRAP_ADMIN_NAME.trim(),
      email: BOOTSTRAP_ADMIN_EMAIL.trim().toLowerCase(),
      passwordHash,
      role: 'SUPER_ADMIN',
    },
  });
  console.info(`Bootstrap administrator ensured for ${BOOTSTRAP_ADMIN_EMAIL.trim().toLowerCase()}.`);
}

main()
  .catch((error) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(async () => prisma.$disconnect());
