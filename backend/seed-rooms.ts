import { PrismaClient } from './src/generated/prisma/client.js';

const p = new PrismaClient();

const rooms = [
  { code: '101', name: 'Лекционная аудитория', capacity: 120, equipment: ['projector', 'wifi'], status: 'available' },
  { code: '102', name: 'Компьютерный класс', capacity: 30, equipment: ['computers', 'projector', 'board'], status: 'available' },
  { code: '103', name: 'Семинарская', capacity: 25, equipment: ['board', 'wifi'], status: 'available' },
  { code: '201', name: 'Конференц-зал', capacity: 50, equipment: ['projector', 'microphone', 'wifi'], status: 'available' },
  { code: '202', name: 'Аудитория для практических занятий', capacity: 40, equipment: ['board', 'wifi'], status: 'available' },
  { code: '203', name: 'Лаборатория физики', capacity: 20, equipment: ['projector', 'computers'], status: 'available' },
  { code: '204', name: 'Лаборатория химии', capacity: 20, equipment: ['board'], status: 'available' },
  { code: '301', name: 'Актовый зал', capacity: 200, equipment: ['projector', 'microphone', 'wifi'], status: 'available' },
  { code: '302', name: 'Малая переговорная', capacity: 10, equipment: ['wifi'], status: 'available' },
  { code: '303', name: 'Студия звукозаписи', capacity: 8, equipment: ['microphone', 'computers'], status: 'available' },
  { code: '401', name: 'Лекционная аудитория (корпус Б)', capacity: 100, equipment: ['projector', 'wifi', 'microphone'], status: 'available' },
  { code: '402', name: 'Компьютерный класс (корпус Б)', capacity: 25, equipment: ['computers', 'projector', 'wifi'], status: 'available' },
];

async function main() {
  let created = 0;
  let skipped = 0;
  for (const r of rooms) {
    const existing = await p.room.findUnique({ where: { code: r.code } });
    if (existing) {
      skipped++;
      continue;
    }
    await p.room.create({ data: r });
    created++;
  }
  console.log(`Создано: ${created}, пропущено (уже есть): ${skipped}`);
  await p.$disconnect();
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});