import { describe, expect, it } from 'vitest';
import { alignToBleeds, BEFORE, bleedStarts, emptyDay, noteLines, OFFSETS, summarize, type Day } from '../src/model';
import { sampleDays } from '../src/sample';

const day = (date: string, flow: Day['flow'], pain = 0): Day => ({ ...emptyDay(date), flow, pain });

describe('bleedStarts', () => {
  it('starts a period on the first light-or-heavier day, not on spotting', () => {
    const days = [day('2026-01-01', 1), day('2026-01-02', 3), day('2026-01-03', 2)];
    expect(bleedStarts(days)).toEqual(['2026-01-02']);
  });
  it('needs more than 10 bleed-free days to start a new period', () => {
    const days = [day('2026-01-01', 3), day('2026-01-08', 2), day('2026-01-29', 3)];
    expect(bleedStarts(days)).toEqual(['2026-01-01', '2026-01-29']);
  });
});

describe('alignToBleeds', () => {
  it('puts the day before bleeding in column -1 and the first bleeding day in column 1', () => {
    const rows = alignToBleeds([day('2026-03-09', 0, 6), day('2026-03-10', 4, 8)]);
    expect(rows).toHaveLength(1);
    expect(OFFSETS[BEFORE - 1]).toBe(-1);
    expect(rows[0].cells[BEFORE - 1]?.pain).toBe(6);
    expect(OFFSETS[BEFORE]).toBe(1);
    expect(rows[0].cells[BEFORE]?.pain).toBe(8);
  });
});

describe('summarize the fictional sample', () => {
  const s = summarize(sampleDays());
  it('finds three periods', () => expect(s.periods).toBe(3));
  it('counts school days missed', () => expect(s.missed.school).toBe(6));
  it('sees pain before bleeding in every period', () => expect([s.earlyPain, s.rowsWithBefore]).toEqual([3, 3]));
  it('groups the same medicine regardless of dose', () => {
    const ibu = s.meds.find((m) => m.name === 'Ibuprofen')!;
    expect(ibu.doses).toEqual(['200 mg', '400 mg']);
    expect(ibu.helped.reduce((a, b) => a + b)).toBe(ibu.times);
  });
  it('writes counts, never a diagnosis', () => {
    const text = noteLines(s).join(' ');
    expect(text).toMatch(/missed: school on 6 days/);
    expect(text).not.toMatch(/endometriosis|diagnos/i);
  });
});
