import { PrismaClient } from './src/generated/prisma/client.js';

const prisma = new PrismaClient();

async function main() {
  console.log('Начинаем заполнение базы...');
  
  // Удаляем старые данные (чтобы не было дублей)
  await prisma.booking.deleteMany();
  await prisma.room.deleteMany();

  // Добавляем аудитории
  const room1 = await prisma.room.create({
    data: {
      code: '101',
      name: 'Лекционная аудитория',
      capacity: 120,
      equipment: ['projector', 'wifi'],
      status: 'available',
    },
  });

  const room2 = await prisma.room.create({
    data: {
      code: '102',
      name: 'Компьютерный класс',
      capacity: 30,
      equipment: ['computers', 'projector', 'board'],
      status: 'booked',
    },
  });

  // Добавляем тестовое бронирование
  await prisma.booking.create({
    data: {
      roomId: room1.id,
      userName: 'Иван Иванов',
      startTime: new Date('2026-12-20T10:00:00Z'),
      endTime: new Date('2026-12-20T12:00:00Z'),
    },
  });

  console.log('База успешно заполнена!');
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });