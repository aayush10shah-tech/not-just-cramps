import { useEffect, useMemo, useState } from 'react';
import {
  alignToBleeds, BEFORE, DEFAULT_QUESTIONS, emptyDay, FLOW, HELPED, MISSED, noteLines, OFFSETS, painWord,
  shortDate, sortDays, summarize, WHERE, type Day, type Helped, type Missed, type Where,
} from './model';
import { sampleDays } from './sample';
import { CSP } from './policy';

const KEY = 'not-just-cramps.v1';
interface Store { days: Day[]; questions: string[]; name: string }
const load = (): Store => {
  try {
    const s = JSON.parse(localStorage.getItem(KEY) ?? '');
    if (Array.isArray(s.days)) return { days: s.days, questions: s.questions ?? DEFAULT_QUESTIONS, name: s.name ?? '' };
  } catch { /* first visit */ }
  return { days: [], questions: DEFAULT_QUESTIONS, name: '' };
};
const today = () => new Date().toLocaleDateString('en-CA');
type Tab = 'log' | 'pattern' | 'note' | 'data';
const TABS: [Tab, string][] = [['log', 'Log a day'], ['pattern', 'Pattern'], ['note', 'Doctor note'], ['data', 'Your data']];

export default function App() {
  const [store, setStore] = useState<Store>(load);
  const [tab, setTab] = useState<Tab>('log');
  const [editing, setEditing] = useState<string>(today());
  useEffect(() => localStorage.setItem(KEY, JSON.stringify(store)), [store]);
  const days = useMemo(() => sortDays(store.days), [store.days]);
  const set = (p: Partial<Store>) => setStore((s) => ({ ...s, ...p }));
  const save = (d: Day) => set({ days: [...store.days.filter((x) => x.date !== d.date), d] });
  const loadSample = () => {
    if (store.days.length && !confirm('Replace your log with the made-up sample?')) return;
    set({ days: sampleDays() });
    setTab('pattern');
  };

  return (
    <div className="page">
      <header className="masthead">
        <h1>Not Just Cramps</h1>
        <p>Write down what period pain actually does to your days. Print one page for your doctor.</p>
        <p className="lock">Your log stays in this browser. The page is blocked from sending it anywhere.</p>
      </header>
      {!days.length && (
        <div className="first">
          <span>New here? See how it works with three made-up periods.</span>
          <button onClick={loadSample}>Load the made-up sample</button>
        </div>
      )}
      <nav className="tabs" role="tablist">
        {TABS.map(([id, label]) => (
          <button key={id} role="tab" aria-selected={tab === id} className={tab === id ? 'on' : ''} onClick={() => setTab(id)}>
            {label}
          </button>
        ))}
      </nav>
      <main className="sheet">
        {tab === 'log' && <LogTab days={days} date={editing} setDate={setEditing} save={save} remove={(d) => set({ days: store.days.filter((x) => x.date !== d) })} />}
        {tab === 'pattern' && <PatternTab days={days} />}
        {tab === 'note' && <NoteTab days={days} store={store} set={set} />}
        {tab === 'data' && <DataTab store={store} set={set} loadSample={loadSample} />}
      </main>
      <footer>Not Just Cramps does not diagnose anything. If pain is sudden and severe, or you faint, get help now.</footer>
    </div>
  );
}

function Chips<K extends string>({ all, on, toggle }: { all: Record<K, string>; on: K[]; toggle: (k: K) => void }) {
  return (
    <div className="chips">
      {(Object.keys(all) as K[]).map((k) => (
        <label key={k} className={on.includes(k) ? 'chip on' : 'chip'}>
          <input type="checkbox" checked={on.includes(k)} onChange={() => toggle(k)} />
          {all[k]}
        </label>
      ))}
    </div>
  );
}

function LogTab({ days, date, setDate, save, remove }: { days: Day[]; date: string; setDate: (d: string) => void; save: (d: Day) => void; remove: (d: string) => void }) {
  const existing = days.find((d) => d.date === date);
  const [d, setD] = useState<Day>(existing ?? emptyDay(date));
  const [saved, setSaved] = useState('');
  useEffect(() => { setD(existing ?? emptyDay(date)); setSaved(''); }, [date]); // eslint-disable-line react-hooks/exhaustive-deps
  const up = (p: Partial<Day>) => { setD({ ...d, ...p }); setSaved(''); };
  const toggle = <K extends string>(list: K[], k: K) => (list.includes(k) ? list.filter((x) => x !== k) : [...list, k]);
  const med = (i: number, p: Partial<Day['meds'][number]>) => up({ meds: d.meds.map((m, j) => (j === i ? { ...m, ...p } : m)) });

  return (
    <div className="log">
      <form className="form" onSubmit={(e) => { e.preventDefault(); save(d); setSaved(`Saved ${shortDate(d.date)}.`); }}>
        <div className="field">
          <label htmlFor="date">Day</label>
          <input id="date" type="date" value={date} max={today()} onChange={(e) => e.target.value && setDate(e.target.value)} />
          {existing && <span className="hint">Editing a day you already logged.</span>}
        </div>
        <fieldset>
          <legend>Bleeding</legend>
          <div className="seg">
            {FLOW.map((f, i) => (
              <button type="button" key={f} className={d.flow === i ? 'on' : ''} aria-pressed={d.flow === i} onClick={() => up({ flow: i as Day['flow'] })}>{f}</button>
            ))}
          </div>
        </fieldset>
        <fieldset>
          <legend>Worst pain today</legend>
          <div className="seg pain">
            {Array.from({ length: 11 }, (_, p) => (
              <button type="button" key={p} className={d.pain === p ? 'on' : ''} aria-pressed={d.pain === p} aria-label={`${p}: ${painWord(p)}`} style={{ ['--p' as string]: p / 10 }} onClick={() => up({ pain: p })}>{p}</button>
            ))}
          </div>
          <p className="painword"><b>{d.pain}</b> {painWord(d.pain)}</p>
        </fieldset>
        <fieldset>
          <legend>Where, and what came with it</legend>
          <Chips all={WHERE} on={d.where} toggle={(k: Where) => up({ where: toggle(d.where, k) })} />
        </fieldset>
        <fieldset>
          <legend>What the pain stopped you doing</legend>
          <Chips all={MISSED} on={d.missed} toggle={(k: Missed) => up({ missed: toggle(d.missed, k) })} />
        </fieldset>
        <fieldset>
          <legend>What you tried</legend>
          {d.meds.map((m, i) => (
            <div className="med" key={i}>
              <input aria-label="What you tried" list="meds" placeholder="Ibuprofen, heating pad…" value={m.name} onChange={(e) => med(i, { name: e.target.value })} />
              <input aria-label="Dose" placeholder="Dose" value={m.dose} onChange={(e) => med(i, { dose: e.target.value })} />
              <div className="seg small">
                {HELPED.map((h, k) => (
                  <button type="button" key={h} className={m.helped === k ? 'on' : ''} aria-pressed={m.helped === k} onClick={() => med(i, { helped: k as Helped })}>{h}</button>
                ))}
              </div>
              <button type="button" className="x" aria-label="Remove" onClick={() => up({ meds: d.meds.filter((_, j) => j !== i) })}>×</button>
            </div>
          ))}
          <datalist id="meds">{['Ibuprofen', 'Naproxen', 'Acetaminophen', 'Heating pad', 'Birth control pill'].map((m) => <option key={m} value={m} />)}</datalist>
          <button type="button" className="add" onClick={() => up({ meds: [...d.meds, { name: '', dose: '', helped: 0 }] })}>+ Add something you tried</button>
        </fieldset>
        <div className="field">
          <label htmlFor="words">In your own words <span className="hint">(optional, goes on the note)</span></label>
          <textarea id="words" maxLength={280} rows={3} value={d.words} onChange={(e) => up({ words: e.target.value })} placeholder="What was today like?" />
        </div>
        <div className="actions">
          <button type="submit" className="primary">Save this day</button>
          <span role="status">{saved}</span>
        </div>
      </form>
      <aside className="list">
        <h2>Logged days <span className="count">{days.length}</span></h2>
        {!days.length && <p className="hint">Nothing yet.</p>}
        <ol>
          {[...days].reverse().map((x) => (
            <li key={x.date} className={x.date === date ? 'cur' : ''}>
              <button className="row" onClick={() => setDate(x.date)}>
                <span className="dt">{shortDate(x.date)}</span>
                <span className="pn" style={{ ['--p' as string]: x.pain / 10 }}>{x.pain}</span>
                <span className="fl">{x.flow ? FLOW[x.flow] : ''}</span>
                <span className="ms">{x.missed.map((m) => MISSED[m].split(' ')[0]).join(', ')}</span>
              </button>
              <button className="x" aria-label={`Delete ${shortDate(x.date)}`} onClick={() => confirm(`Delete ${shortDate(x.date)}?`) && remove(x.date)}>×</button>
            </li>
          ))}
        </ol>
      </aside>
    </div>
  );
}

function Grid({ days }: { days: Day[] }) {
  const rows = alignToBleeds(days);
  if (!rows.length) return <p className="hint">No period found yet. A period starts on a day with light, medium or heavy bleeding.</p>;
  return (
    <table className="grid">
      <thead>
        <tr>
          <th>Period</th>
          {OFFSETS.map((o) => <th key={o} className={o === 1 ? 'd1' : ''}>{o > 0 ? o : o}</th>)}
        </tr>
      </thead>
      <tbody>
        {rows.map((r) => (
          <tr key={r.start}>
            <th>{shortDate(r.start)}</th>
            {r.cells.map((c, i) => (
              <td key={i} className={i === BEFORE ? 'd1' : ''} title={c ? `${shortDate(c.date)}: pain ${c.pain}, ${FLOW[c.flow].toLowerCase()} bleeding${c.missed.length ? ', missed ' + c.missed.map((m) => MISSED[m].toLowerCase()).join(', ') : ''}` : 'Not logged'}>
                {c && (
                  <div className={c.pain >= 6 ? "cell dark" : "cell"} style={{ ['--p' as string]: c.pain / 10 }}>
                    <span className="n">{c.pain}</span>
                    {c.missed.length > 0 && <span className="dot" />}
                    <span className="flow" style={{ height: c.flow * 3 }} />
                  </div>
                )}
              </td>
            ))}
          </tr>
        ))}
      </tbody>
    </table>
  );
}

function Legend() {
  return (
    <p className="legend">
      <span><i className="sw" style={{ ['--p' as string]: 0.2 }} /> <i className="sw" style={{ ['--p' as string]: 0.8 }} /> darker = more pain</span>
      <span><i className="fb" /> bar = bleeding</span>
      <span><i className="dt2" /> dot = missed something</span>
      <span>blank = not logged</span>
    </p>
  );
}

function PatternTab({ days }: { days: Day[] }) {
  const s = summarize(days);
  return (
    <div>
      <h2>Every period, lined up on its first day of bleeding</h2>
      <p className="lede">Columns to the left of <b>1</b> are the days before bleeding started. A column that keeps lighting up is a pattern worth showing someone.</p>
      <Grid days={days} />
      <Legend />
      {s.rowsWithBefore > 0 && (
        <p className="callout">Pain of 4 or more started <b>before</b> bleeding in <b>{s.earlyPain} of {s.rowsWithBefore}</b> periods you logged.</p>
      )}
    </div>
  );
}

function NoteTab({ days, store, set }: { days: Day[]; store: Store; set: (p: Partial<Store>) => void }) {
  const s = summarize(days);
  const lines = noteLines(s);
  const quotes = days.filter((d) => d.words.trim()).sort((a, b) => b.pain - a.pain).slice(0, 3).sort((a, b) => a.date.localeCompare(b.date));
  if (!days.length) return <p className="hint">Log a few days first, or load the made-up sample from the Your data tab.</p>;
  return (
    <div>
      <div className="toolbar">
        <label>Name on the note <input value={store.name} onChange={(e) => set({ name: e.target.value })} placeholder="optional" /></label>
        <details>
          <summary>Edit my questions</summary>
          <textarea rows={5} value={store.questions.join('\n')} onChange={(e) => set({ questions: e.target.value.split('\n') })} />
          <p className="hint">One question per line.</p>
        </details>
        <button className="primary" onClick={() => window.print()}>Print or save as PDF</button>
      </div>
      <article className="note">
        <header>
          <h2>Period pain: what I logged</h2>
          <dl>
            <div><dt>Name</dt><dd>{store.name || ' '}</dd></div>
            <div><dt>Printed</dt><dd>{shortDate(today())}, {today().slice(0, 4)}</dd></div>
          </dl>
        </header>
        <p className="fine">I made this from my own daily log. It records what I wrote down. It is not a diagnosis.</p>
        <h3>What happened</h3>
        <ul>{lines.map((l) => <li key={l}>{l}</li>)}</ul>
        <h3>Pain by day of my period</h3>
        <Grid days={days} />
        <Legend />
        {quotes.length > 0 && (
          <>
            <h3>In my own words</h3>
            {quotes.map((q) => <blockquote key={q.date}><span>{shortDate(q.date)}, pain {q.pain}</span> “{q.words.trim()}”</blockquote>)}
          </>
        )}
        <h3>What I want to ask</h3>
        <ol className="qs">{store.questions.filter((q) => q.trim()).map((q) => <li key={q}>{q}</li>)}</ol>
      </article>
    </div>
  );
}

function DataTab({ store, set, loadSample }: { store: Store; set: (p: Partial<Store>) => void; loadSample: () => void }) {
  const [msg, setMsg] = useState('');
  const exportJson = () => {
    const url = URL.createObjectURL(new Blob([JSON.stringify(store, null, 1)], { type: 'application/json' }));
    const a = Object.assign(document.createElement('a'), { href: url, download: `period-log-${today()}.json` });
    a.click();
    URL.revokeObjectURL(url);
  };
  const importJson = async (f?: File) => {
    if (!f) return;
    try {
      const s = JSON.parse(await f.text());
      if (!Array.isArray(s.days)) throw new Error();
      set({ days: s.days, questions: s.questions ?? DEFAULT_QUESTIONS, name: s.name ?? '' });
      setMsg(`Loaded ${s.days.length} days.`);
    } catch { setMsg('That file is not a Not Just Cramps backup.'); }
  };
  return (
    <div className="data">
      <h2>Where your log lives</h2>
      <p>Only in this browser, on this device (its local storage). There is no account and no server. This site's security policy tells the browser to block every network request the page tries to make:</p>
      <pre>{CSP.split('; ').join(';\n')}</pre>
      <p>Period data can be sensitive. If someone else uses this device, delete the log when you are done, or keep a backup file somewhere private.</p>
      <div className="btns">
        <button onClick={exportJson} disabled={!store.days.length}>Save a backup file</button>
        <label className="btn">Open a backup file<input type="file" accept="application/json" onChange={(e) => importJson(e.target.files?.[0])} hidden /></label>
        <button onClick={loadSample}>Load the made-up sample</button>
        <button className="danger" disabled={!store.days.length} onClick={() => confirm('Delete every logged day from this browser? This cannot be undone.') && set({ days: [], name: '' })}>Delete everything</button>
      </div>
      <p role="status">{msg}</p>
    </div>
  );
}
