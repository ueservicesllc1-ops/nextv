import bcrypt from 'bcryptjs';
import { PrismaClient, Role } from '@prisma/client';

const prisma = new PrismaClient();

async function main() {
  const adminEmail = process.env.ADMIN_EMAIL ?? 'admin@nexttv.local';
  const adminPassword = process.env.ADMIN_PASSWORD ?? 'cambiar123';
  const adminName = process.env.ADMIN_NAME ?? 'Admin NextTV';

  const passwordHash = await bcrypt.hash(adminPassword, 10);

  await prisma.user.upsert({
    where: { email: adminEmail },
    update: {
      name: adminName,
      passwordHash,
      role: Role.ADMIN
    },
    create: {
      name: adminName,
      email: adminEmail,
      passwordHash,
      role: Role.ADMIN
    }
  });

  console.log(`Admin ready: ${adminEmail}`);
  if (!process.env.ADMIN_PASSWORD) {
    console.log('Default admin password used: cambiar123');
  }
}

main()
  .catch((error) => {
    console.error(error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });

