export interface PairSlot {
  number: number;
  start: string; // "08:30"
  end: string;   // "10:00"
}

export const PAIRS: PairSlot[] = [
  { number: 1, start: "08:30", end: "10:00" },
  { number: 2, start: "10:10", end: "11:40" },
  { number: 3, start: "12:40", end: "14:10" },
  { number: 4, start: "14:20", end: "15:50" },
  { number: 5, start: "16:00", end: "17:30" },
  { number: 6, start: "17:40", end: "19:10" },
  { number: 7, start: "19:20", end: "20:50" },
  { number: 8, start: "21:00", end: "22:30" },
];

export function getCurrentPairNumber(now: Date = new Date()): number {
  const minutes = now.getHours() * 60 + now.getMinutes();
  for (const p of PAIRS) {
    const [sh, sm] = p.start.split(":").map(Number);
    const [eh, em] = p.end.split(":").map(Number);
    const startMin = sh * 60 + sm;
    const endMin = eh * 60 + em;
    if (minutes >= startMin && minutes <= endMin) return p.number;
  }
  const firstStart = PAIRS[0].start.split(":").map(Number);
  if (minutes < firstStart[0] * 60 + firstStart[1]) return 1;
  return PAIRS[PAIRS.length - 1].number;
}

/**
 * Возвращает дату и номер пары по умолчанию:
 * - если сейчас идёт пара — текущая пара сегодня;
 * - если до первой пары — первая пара сегодня;
 * - если после последней пары — первая пара завтра.
 */
export function getDefaultSchedule(now: Date = new Date()): { date: string; pair: number } {
  const minutes = now.getHours() * 60 + now.getMinutes();
  const firstStart = PAIRS[0].start.split(":").map(Number);
  const lastEnd = PAIRS[PAIRS.length - 1].end.split(":").map(Number);
  const firstStartMin = firstStart[0] * 60 + firstStart[1];
  const lastEndMin = lastEnd[0] * 60 + lastEnd[1];

  const toDateStr = (d: Date) => {
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, "0");
    const day = String(d.getDate()).padStart(2, "0");
    return `${y}-${m}-${day}`;
  };

  // После последней пары — первая пара завтра
  if (minutes > lastEndMin) {
    const tomorrow = new Date(now);
    tomorrow.setDate(tomorrow.getDate() + 1);
    return { date: toDateStr(tomorrow), pair: 1 };
  }

  // До первой пары — первая пара сегодня
  if (minutes < firstStartMin) {
    return { date: toDateStr(now), pair: 1 };
  }

  // Ищем: если сейчас идёт пара — она; если перерыв — следующая
  for (const p of PAIRS) {
    const [sh, sm] = p.start.split(":").map(Number);
    const [eh, em] = p.end.split(":").map(Number);
    const startMin = sh * 60 + sm;
    const endMin = eh * 60 + em;
    if (minutes >= startMin && minutes <= endMin) {
      return { date: toDateStr(now), pair: p.number };
    }
  }

  // Если мы в перерыве — находим первую пару, которая ещё не началась
  for (const p of PAIRS) {
    const [sh, sm] = p.start.split(":").map(Number);
    const startMin = sh * 60 + sm;
    if (minutes < startMin) {
      return { date: toDateStr(now), pair: p.number };
    }
  }

  // Fallback (не должен сработать)
  return { date: toDateStr(now), pair: PAIRS[PAIRS.length - 1].number };
}

export function pairToISO(date: string, pairNumber: number): { startTime: string; endTime: string } {
  const pair = PAIRS.find((p) => p.number === pairNumber) ?? PAIRS[0];
  return {
    startTime: `${date}T${pair.start}:00.000Z`,
    endTime: `${date}T${pair.end}:00.000Z`,
  };
}

export function getPairLabel(iso: string): string {
  const d = new Date(iso);
  const hh = String(d.getUTCHours()).padStart(2, "0");
  const mm = String(d.getUTCMinutes()).padStart(2, "0");
  const time = `${hh}:${mm}`;
  const pair = PAIRS.find((p) => p.start === time);
  if (pair) return `Пара ${pair.number}: ${pair.start}–${pair.end}`;
  return time;
}