import { PrismaClient } from './src/generated/prisma/client.js';

const p = new PrismaClient();

async function main() {
  // Удаляем всех, кроме admin
  const users = await p.user.findMany({ where: { login: { not: 'admin' } } });
  for (const u of users) {
    await p.booking.deleteMany({ where: { userId: u.id } });
    await p.userFavoriteRoom.deleteMany({ where: { userId: u.id } });
    await p.user.delete({ where: { id: u.id } });
  }
  // Удаляем pending-регистрации
  await p.pendingRegistration.deleteMany();
  // Убедимся, что у админа emailVerified = true
  await p.user.updateMany({ where: { login: 'admin' }, data: { emailVerified: true } });
  console.log(`Удалено пользователей: ${users.length}, pending-регистрации очищены. Админ сохранён.`);
  await p.$disconnect();
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});