import { PrismaClient } from './src/generated/prisma/client.js';
const p = new PrismaClient();
async function main() {
    await p.booking.deleteMany();
    await p.user.deleteMany();
    console.log('Пользователи и брони удалены');
    await p.$disconnect();
}
main().catch((e) => {
    console.error(e);
    process.exit(1);
});
//# sourceMappingURL=delete-users.js.map