import { PrismaClient } from './src/generated/prisma/client.js';
import bcrypt from 'bcryptjs';

const p = new PrismaClient();

async function main() {
  const hash = await bcrypt.hash('admin123', 10);
  const existing = await p.user.findUnique({ where: { login: 'admin' } });
  if (existing) {
    await p.user.update({
      where: { login: 'admin' },
      data: { role: 'admin', password: hash, emailVerified: true },
    });
    console.log('Админ обновлён');
  } else {
    await p.user.create({
      data: {
        login: 'admin',
        email: 'admin@roombooking.local',
        password: hash,
        firstName: 'Администратор',
        lastName: 'Системы',
        role: 'admin',
        occupation: 'администратор',
        emailVerified: true,
      },
    });
    console.log('Админ создан');
  }
  await p.$disconnect();
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});