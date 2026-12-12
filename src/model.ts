// Everything here is plain arithmetic on the log. Nothing is sent anywhere and nothing is diagnosed.

export type Flow = 0 | 1 | 2 | 3 | 4;
export const FLOW = ['None', 'Spotting', 'Light', 'Medium', 'Heavy'] as const;

export const WHERE = {
  belly: 'Lower belly',
  back: 'Lower back',
  legs: 'Down the legs',
  poop: 'When pooping',
  pee: 'When peeing',
  head: 'Headache',
  sick: 'Felt sick or threw up',
  faint: 'Dizzy or fainted',
} as const;
export type Where = keyof typeof WHERE;

export const MISSED = {
  school: 'School',
  sport: 'Sport or practice',
  sleep: 'Sleep',
  plans: 'Plans with friends',
  work: 'Work or job',
} as const;
export type Missed = keyof typeof MISSED;

export const HELPED = ['Not at all', 'A little', 'A lot'] as const;
export type Helped = 0 | 1 | 2;

export interface Med {
  name: string;
  dose: string;
  helped: Helped;
}

export interface Day {
  date: string; // YYYY-MM-DD
  flow: Flow;
  pain: number; // 0-10
  where: Where[];
  missed: Missed[];
  meds: Med[];
  words: string;
}

/** Words on the pain scale describe what pain does, not just how big a number feels. */
export const PAIN_WORDS = [
  'No pain',
  'Barely there',
  'Notice it, carry on',
  'Annoying, but I can do things',
  'Hard to ignore',
  'Slowing me down',
  'Hard to focus or sit still',
  'Had to stop what I was doing',
  'Can only lie down',
  'Can barely talk or think',
  'Worst I can imagine',
];
export const painWord = (p: number) => PAIN_WORDS[p] ?? '';

// ---- dates (whole days, UTC, so time zones never shift a log) ----
export const dayNum = (d: string) => {
  const [y, m, dd] = d.split('-').map(Number);
  return Math.round(Date.UTC(y, m - 1, dd) / 86400000);
};
export const fromDayNum = (n: number) => new Date(n * 86400000).toISOString().slice(0, 10);
export const shortDate = (d: string) =>
  new Date(dayNum(d) * 86400000).toLocaleDateString('en-US', { month: 'short', day: 'numeric', timeZone: 'UTC' });

export const sortDays = (days: Day[]) => [...days].sort((a, b) => dayNum(a.date) - dayNum(b.date));

/**
 * A period starts on a day with light flow or more, after at least 10 days with no light-or-heavier flow.
 * Spotting alone does not start a period (cycle day 1 is the first day of real bleeding).
 */
export function bleedStarts(days: Day[]): string[] {
  const starts: string[] = [];
  let lastBleed = -Infinity;
  for (const d of sortDays(days)) {
    if (d.flow < 2) continue;
    const n = dayNum(d.date);
    if (n - lastBleed > 10) starts.push(d.date);
    lastBleed = n;
  }
  return starts;
}

export const BEFORE = 5; // days shown before bleeding starts
export const AFTER = 10; // cycle days 1..10

/** Column labels: -5..-1 then 1..10 (there is no cycle day 0). */
export const OFFSETS = [...Array.from({ length: BEFORE }, (_, i) => i - BEFORE), ...Array.from({ length: AFTER }, (_, i) => i + 1)];

export interface Row {
  start: string;
  cells: (Day | null)[]; // one per OFFSETS entry
}

/** Lines up every period on its first day of bleeding, so pain that starts early shows up as a column. */
export function alignToBleeds(days: Day[]): Row[] {
  const byNum = new Map(days.map((d) => [dayNum(d.date), d]));
  return bleedStarts(days).map((start) => {
    const s = dayNum(start);
    return { start, cells: OFFSETS.map((o) => byNum.get(o < 0 ? s + o : s + o - 1) ?? null) };
  });
}

export interface MedSummary {
  name: string;
  doses: string[];
  times: number;
  helped: [number, number, number];
}

export interface Summary {
  logged: number;
  periods: number;
  first?: string;
  last?: string;
  severeDays: number; // pain 7+
  missed: Partial<Record<Missed, number>>;
  where: Partial<Record<Where, number>>;
  meds: MedSummary[];
  earlyPain: number; // periods with pain 4+ before bleeding started
  rowsWithBefore: number; // periods that have any log in the days before
  heavyDays: number;
  longestBleed: number;
  worst: number;
}

export function summarize(days: Day[]): Summary {
  const sorted = sortDays(days);
  const rows = alignToBleeds(sorted);
  const missed: Summary['missed'] = {};
  const where: Summary['where'] = {};
  const meds = new Map<string, MedSummary>();
  for (const d of sorted) {
    for (const m of d.missed) missed[m] = (missed[m] ?? 0) + 1;
    for (const w of d.where) where[w] = (where[w] ?? 0) + 1;
    for (const m of d.meds) {
      const key = m.name.trim().toLowerCase();
      if (!key) continue;
      const s = meds.get(key) ?? { name: m.name.trim(), doses: [], times: 0, helped: [0, 0, 0] };
      s.times++;
      s.helped[m.helped]++;
      if (m.dose.trim() && !s.doses.includes(m.dose.trim())) s.doses.push(m.dose.trim());
      meds.set(key, s);
    }
  }
  const before = rows.map((r) => r.cells.slice(0, BEFORE).filter((c): c is Day => !!c));
  // Longest run of consecutive days with light flow or more.
  let longest = 0;
  let run = 0;
  let prev = -Infinity;
  for (const d of sorted) {
    if (d.flow < 2) continue;
    const n = dayNum(d.date);
    run = n - prev === 1 ? run + 1 : 1;
    prev = n;
    longest = Math.max(longest, run);
  }
  return {
    logged: sorted.length,
    periods: rows.length,
    first: sorted[0]?.date,
    last: sorted[sorted.length - 1]?.date,
    severeDays: sorted.filter((d) => d.pain >= 7).length,
    missed,
    where,
    meds: [...meds.values()].sort((a, b) => b.times - a.times),
    earlyPain: before.filter((b) => b.some((d) => d.pain >= 4)).length,
    rowsWithBefore: before.filter((b) => b.length > 0).length,
    heavyDays: sorted.filter((d) => d.flow === 4).length,
    longestBleed: longest,
    worst: Math.max(0, ...sorted.map((d) => d.pain)),
  };
}

const plural = (n: number, one: string, many = one + 's') => `${n} ${n === 1 ? one : many}`;

/** Plain sentences for the doctor note. Each one is a count from the log, never a guess about a cause. */
export function noteLines(s: Summary): string[] {
  if (!s.logged) return [];
  const out: string[] = [];
  out.push(
    `I logged ${plural(s.logged, 'day')} from ${shortDate(s.first!)} to ${shortDate(s.last!)}, covering ${plural(s.periods, 'period')}.`,
  );
  if (s.severeDays) out.push(`Pain was 7 or more out of 10 on ${plural(s.severeDays, 'day')}. The worst was ${s.worst}.`);
  const missed = (Object.keys(MISSED) as Missed[]).filter((k) => s.missed[k]);
  if (missed.length)
    out.push(
      `Because of the pain I missed: ${missed.map((k) => `${MISSED[k].toLowerCase()} on ${plural(s.missed[k]!, 'day')}`).join(', ')}.`,
    );
  if (s.rowsWithBefore)
    out.push(`Pain of 4 or more started before bleeding in ${s.earlyPain} of ${plural(s.rowsWithBefore, 'period')} where I logged those days.`);
  for (const m of s.meds) {
    const [no, little, lot] = m.helped;
    out.push(
      `${m.name}${m.doses.length ? ` (${m.doses.join(', ')})` : ''}: taken on ${plural(m.times, 'day')}; helped a lot ${lot}, a little ${little}, not at all ${no}.`,
    );
  }
  const unusual = (['poop', 'pee', 'faint', 'sick'] as Where[]).filter((k) => s.where[k]);
  if (unusual.length)
    out.push(`I also noted: ${unusual.map((k) => `${WHERE[k].toLowerCase()} (${plural(s.where[k]!, 'day')})`).join(', ')}.`);
  if (s.heavyDays) out.push(`Heavy bleeding on ${plural(s.heavyDays, 'day')}; the longest bleed lasted ${plural(s.longestBleed, 'day')}.`);
  return out;
}

export const DEFAULT_QUESTIONS = [
  'Is this much pain something I should just put up with?',
  'Why might the pain start before my period does?',
  'What can I try if ibuprofen is not enough?',
  'Should I see a gynecologist about this?',
];

export const emptyDay = (date: string): Day => ({ date, flow: 0, pain: 0, where: [], missed: [], meds: [], words: '' });
