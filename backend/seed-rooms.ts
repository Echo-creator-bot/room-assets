import { PrismaClient } from './src/generated/prisma/client.js';

const p = new PrismaClient();

const rooms = [
  { code: '101', name: 'Лекционная аудитория', nameEn: 'Lecture Hall', capacity: 120, equipment: ['projector', 'wifi'], status: 'available' },
  { code: '102', name: 'Компьютерный класс', nameEn: 'Computer Class', capacity: 30, equipment: ['computers', 'projector', 'board'], status: 'available' },
  { code: '103', name: 'Семинарская', nameEn: 'Seminar Room', capacity: 25, equipment: ['board', 'wifi'], status: 'available' },
  { code: '104', name: 'Аудитория для практических занятий', nameEn: 'Practical Room', capacity: 40, equipment: ['board', 'wifi'], status: 'available' },
  { code: '105', name: 'Лаборатория физики', nameEn: 'Physics Lab', capacity: 20, equipment: ['projector', 'computers'], status: 'available' },
  { code: '106', name: 'Лаборатория химии', nameEn: 'Chemistry Lab', capacity: 20, equipment: ['board'], status: 'available' },
  { code: '107', name: 'Малая переговорная', nameEn: 'Small Meeting Room', capacity: 10, equipment: ['wifi'], status: 'available' },
  { code: '108', name: 'Студия звукозаписи', nameEn: 'Recording Studio', capacity: 8, equipment: ['microphone', 'computers'], status: 'available' },
  { code: '201', name: 'Конференц-зал', nameEn: 'Conference Hall', capacity: 50, equipment: ['projector', 'microphone', 'wifi'], status: 'available' },
  { code: '202', name: 'Актовый зал', nameEn: 'Assembly Hall', capacity: 200, equipment: ['projector', 'microphone', 'wifi'], status: 'available' },
  { code: '203', name: 'Лекционная аудитория (корпус Б)', nameEn: 'Lecture Hall (Building B)', capacity: 100, equipment: ['projector', 'wifi', 'microphone'], status: 'available' },
  { code: '204', name: 'Компьютерный класс (корпус Б)', nameEn: 'Computer Class (Building B)', capacity: 25, equipment: ['computers', 'projector', 'wifi'], status: 'available' },
  { code: '205', name: 'Семинарская (корпус Б)', nameEn: 'Seminar Room (Building B)', capacity: 20, equipment: ['board', 'wifi'], status: 'available' },
  { code: '206', name: 'Лаборатория робототехники', nameEn: 'Robotics Lab', capacity: 15, equipment: ['computers', 'projector'], status: 'available' },
  { code: '207', name: 'Лаборатория программирования', nameEn: 'Programming Lab', capacity: 25, equipment: ['computers', 'wifi'], status: 'available' },
  { code: '208', name: 'Аудитория для онлайн-занятий', nameEn: 'Online Class Room', capacity: 12, equipment: ['projector', 'microphone', 'wifi'], status: 'available' },
  { code: '301', name: 'Большая лекционная', nameEn: 'Large Lecture Hall', capacity: 150, equipment: ['projector', 'microphone', 'wifi'], status: 'available' },
  { code: '302', name: 'Аудитория для дипломного проектирования', nameEn: 'Thesis Room', capacity: 15, equipment: ['board', 'wifi'], status: 'available' },
  { code: '303', name: 'Лаборатория электроники', nameEn: 'Electronics Lab', capacity: 18, equipment: ['projector', 'computers'], status: 'available' },
  { code: '304', name: 'Лаборатория механики', nameEn: 'Mechanics Lab', capacity: 18, equipment: ['board'], status: 'available' },
  { code: '305', name: 'Аудитория для иностранных языков', nameEn: 'Language Room', capacity: 22, equipment: ['board', 'wifi'], status: 'available' },
  { code: '306', name: 'Медиа-лаборатория', nameEn: 'Media Lab', capacity: 16, equipment: ['computers', 'projector', 'microphone'], status: 'available' },
  { code: '307', name: 'Аудитория для тестирования', nameEn: 'Testing Room', capacity: 30, equipment: ['computers', 'wifi'], status: 'available' },
  { code: '308', name: 'Аудитория для групповых проектов', nameEn: 'Group Project Room', capacity: 14, equipment: ['board', 'wifi'], status: 'available' },
  { code: '401', name: 'Лекционная аудитория (корпус В)', nameEn: 'Lecture Hall (Building C)', capacity: 110, equipment: ['projector', 'wifi'], status: 'available' },
  { code: '402', name: 'Компьютерный класс (корпус В)', nameEn: 'Computer Class (Building C)', capacity: 28, equipment: ['computers', 'projector'], status: 'available' },
  { code: '403', name: 'Семинарская (корпус В)', nameEn: 'Seminar Room (Building C)', capacity: 22, equipment: ['board', 'wifi'], status: 'available' },
  { code: '404', name: 'Лаборатория искусственного интеллекта', nameEn: 'AI Lab', capacity: 20, equipment: ['computers', 'projector', 'wifi'], status: 'available' },
  { code: '405', name: 'Аудитория для вебинаров', nameEn: 'Webinar Room', capacity: 15, equipment: ['projector', 'microphone', 'wifi'], status: 'available' },
  { code: '406', name: 'Аудитория для консультаций', nameEn: 'Consultation Room', capacity: 10, equipment: ['board', 'wifi'], status: 'available' },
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