import { dayNum, fromDayNum, type Day, type Flow, type Med } from './model';

// Made-up example data: three periods from a fictional student. No real person.
type Spec = [offset: number, flow: Flow, pain: number, where: Day['where'], missed: Day['missed'], meds: Med[], words?: string];

const ibu = (helped: Med['helped']): Med => ({ name: 'Ibuprofen', dose: '200 mg', helped });
const heat: Med = { name: 'Heating pad', dose: '', helped: 1 };

const CYCLE: Spec[][] = [
  [
    [-2, 0, 3, ['belly', 'back'], [], []],
    [-1, 1, 5, ['belly', 'back'], ['sport'], [ibu(0)]],
    [0, 4, 8, ['belly', 'back', 'legs', 'sick'], ['school', 'sleep'], [ibu(1), heat], 'Curled up on the floor of the nurse’s office. They said it was normal cramps and sent me back to class.'],
    [1, 4, 7, ['belly', 'back', 'poop'], ['school'], [ibu(1)]],
    [2, 3, 5, ['belly'], [], [ibu(1)]],
    [3, 2, 3, ['belly'], [], []],
    [4, 1, 1, [], [], []],
  ],
  [
    [-3, 0, 2, ['back'], [], []],
    [-2, 0, 4, ['belly', 'back'], [], []],
    [-1, 1, 6, ['belly', 'back', 'head'], ['plans'], [ibu(0)]],
    [0, 4, 9, ['belly', 'back', 'legs', 'faint'], ['school', 'sleep'], [{ name: 'Ibuprofen', dose: '400 mg', helped: 1 }, heat], 'Almost fainted getting up. Pain went down my legs.'],
    [1, 4, 7, ['belly', 'poop'], ['school', 'sport'], [{ name: 'Ibuprofen', dose: '400 mg', helped: 1 }]],
    [2, 3, 5, ['belly'], [], [ibu(2)]],
    [3, 2, 2, [], [], []],
    [4, 2, 1, [], [], []],
  ],
  [
    [-2, 0, 5, ['belly', 'back'], [], [ibu(0)]],
    [-1, 1, 6, ['belly', 'back', 'poop'], ['sport'], [ibu(0)]],
    [0, 4, 8, ['belly', 'back', 'legs', 'sick'], ['school', 'sleep'], [{ name: 'Ibuprofen', dose: '400 mg', helped: 0 }, heat], 'Missed my chemistry test. I am tired of being told everyone gets this.'],
    [1, 4, 8, ['belly', 'back', 'poop'], ['school'], [{ name: 'Ibuprofen', dose: '400 mg', helped: 1 }]],
    [2, 3, 6, ['belly'], ['plans'], [ibu(1)]],
    [3, 2, 3, ['belly'], [], []],
    [4, 1, 1, [], [], []],
  ],
];

export function sampleDays(firstStart = '2026-09-03', length = 28): Day[] {
  const s0 = dayNum(firstStart);
  return CYCLE.flatMap((cycle, i) =>
    cycle.map(([o, flow, pain, where, missed, meds, words]) => ({
      date: fromDayNum(s0 + i * length + o),
      flow,
      pain,
      where,
      missed,
      meds,
      words: words ?? '',
    })),
  );
}
