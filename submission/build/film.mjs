// Demo video: real app footage per scene (Playwright), timed to the Kokoro narration, joined with ffmpeg.
// Needs `npm run preview -- --port 4317` serving the built site, and work/timeline.json from tts.py.
import { chromium } from 'playwright-core';
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
const BASE = process.env.BASE ?? 'http://localhost:4317/';
const FF = 'C:/Users/shaha_aqyzcmu/AppData/Local/Programs/ChimeraX 1.12/bin/ffmpeg.exe';
const TL = JSON.parse(readFileSync('work/timeline.json', 'utf8'));
const KEY = 'not-just-cramps.v1';
const b = await chromium.launch({ channel: 'chrome' });
const CURSOR = `addEventListener('DOMContentLoaded',()=>{const c=document.createElement('div');c.style.cssText='position:fixed;left:-60px;top:0;width:24px;height:24px;border-radius:50%;background:rgba(43,37,34,.28);border:2px solid #2b2522;pointer-events:none;z-index:99999;transform:translate(-50%,-50%);transition:width .1s,height .1s';document.body.appendChild(c);addEventListener('mousemove',e=>{c.style.left=e.clientX+'px';c.style.top=e.clientY+'px'},true);addEventListener('mousedown',()=>{c.style.width=c.style.height='16px'},true);addEventListener('mouseup',()=>{c.style.width=c.style.height='24px'},true)});`;
const move = async (p, sel) => { const l = p.locator(sel).first(); await l.scrollIntoViewIfNeeded(); const bx = await l.boundingBox(); const x = bx.x + bx.width / 2, y = bx.y + bx.height / 2; await p.mouse.move(x, y, { steps: 16 }); await p.waitForTimeout(120); return { x, y }; };
const click = async (p, sel) => { const { x, y } = await move(p, sel); await p.mouse.click(x, y); await p.waitForTimeout(160); };
const smooth = async (p, y) => { await p.evaluate((v) => scrollTo({ top: v, behavior: 'smooth' }), y); await p.waitForTimeout(700); };
const meta = {};
let sample = null;

async function scene(name, run, { mobile = false, storage = null } = {}) {
  const sc = TL.scenes.find((s) => s.scene === name), D = sc.end - sc.start;
  const size = mobile ? { width: 390, height: 720 } : { width: 1280, height: 720 };
  const ctx = await b.newContext({ viewport: size, colorScheme: 'light' });
  await ctx.addInitScript(CURSOR);
  await ctx.addInitScript(([k, s]) => { if (!sessionStorage.getItem('init')) { localStorage.clear(); if (s) localStorage.setItem(k, s); sessionStorage.setItem('init', '1'); } }, [KEY, storage]);
  const p = await ctx.newPage();
  await p.goto(BASE); await p.waitForSelector('.sheet'); await p.mouse.move(size.width * 0.62, size.height * 0.55); await p.waitForTimeout(300);
  const dir = `work/frames-${name}`; mkdirSync(dir, { recursive: true }); const frames = []; let n = 0;
  const cdp = await ctx.newCDPSession(p);
  cdp.on('Page.screencastFrame', ({ data, sessionId }) => { const f = `${dir}/${String(n++).padStart(5, '0')}.jpg`; writeFileSync(f, Buffer.from(data, 'base64')); frames.push({ t: Date.now(), f }); cdp.send('Page.screencastFrameAck', { sessionId }).catch(() => {}); });
  await cdp.send('Page.startScreencast', { format: 'jpeg', quality: 92, maxWidth: size.width, maxHeight: size.height, everyNthFrame: 1 });
  await p.waitForTimeout(400); await p.mouse.move(size.width * 0.62 + 1, size.height * 0.55);
  await p.waitForTimeout(200); const s0 = Date.now();
  const at = async (k, extra = 0) => { const w = (sc.lines[k].start - sc.start + extra) * 1000 - (Date.now() - s0); if (w > 0) await p.waitForTimeout(w); };
  await run(p, at);
  const rem = D * 1000 - (Date.now() - s0); if (rem > 0) await p.waitForTimeout(rem); else console.log('OVER', name, (-rem / 1000).toFixed(2));
  const out = await p.evaluate((k) => localStorage.getItem(k), KEY);
  await cdp.send('Page.stopScreencast'); await ctx.close();
  const end = s0 + D * 1000; let i0 = frames.findLastIndex((x) => x.t <= s0); if (i0 < 0) i0 = 0;
  const use = frames.slice(i0).filter((x) => x.t < end); const lines = [];
  use.forEach((x, k) => { const from = Math.max(x.t, s0), to = k + 1 < use.length ? use[k + 1].t : end; lines.push(`file '${x.f.replace('work/', '')}'`, `duration ${((to - from) / 1000).toFixed(3)}`); });
  lines.push(`file '${use[use.length - 1].f.replace('work/', '')}'`);
  writeFileSync(`work/${name}.txt`, lines.join('\n'));
  const vf = `fps=30,${mobile ? 'pad=1280:720:(ow-iw)/2:0:color=0xf3eee6' : 'scale=1280:720'},setsar=1,format=yuv420p`;
  const r = spawnSync(FF, ['-y', '-loglevel', 'error', '-f', 'concat', '-safe', '0', '-i', `work/${name}.txt`, '-vf', vf, '-t', D.toFixed(3), '-c:v', 'libx264', '-crf', '18', '-preset', 'fast', `work/clip-${name}.mp4`], { stdio: 'inherit' });
  console.log(name, 'frames', use.length, 'ffmpeg', r.status); meta[name] = { path: `work/clip-${name}.mp4`, D };
  return out;
}

async function card(name, html) {
  const sc = TL.scenes.find((s) => s.scene === name);
  const p = await b.newPage({ viewport: { width: 1280, height: 720 } });
  await p.goto(BASE + '?card'); await p.waitForSelector('.sheet');
  await p.evaluate((h) => { document.body.innerHTML = h; }, html); await p.evaluate(() => document.fonts.ready); await p.waitForTimeout(300);
  await p.screenshot({ path: `work/${name}.png` }); await p.close();
  meta[name] = { png: `work/${name}.png`, D: sc.end - sc.start };
}
const CARD = (inner) => `<div style="height:100vh;display:flex;flex-direction:column;justify-content:center;padding:0 120px;background:#f3eee6;color:#2b2522;font-family:'Atkinson Hyperlegible',sans-serif">${inner}</div>`;
await card('hook', CARD(`<p style="font:italic 600 76px/1.1 'Source Serif 4 Variable',serif;margin:0">“It’s just cramps.”</p><p style="font-size:30px;max-width:900px;margin:34px 0 0;line-height:1.35">Period pain that makes you miss school is worth telling a doctor about.</p><div style="width:120px;height:6px;background:#9b1c2c;margin-top:40px"></div>`));
await card('close', CARD(`<p style="font:700 72px/1.1 'Source Serif 4 Variable',serif;margin:0">Not Just Cramps</p><p style="font-size:30px;margin:18px 0 0">aayush10shah-tech.github.io/not-just-cramps</p><div style="width:120px;height:6px;background:#9b1c2c;margin:36px 0"></div><p style="font-size:22px;margin:0;line-height:1.5">Women’s Health &amp; Wellness · InnovateHER Hackathon 2026<br>Made by Aayush Shah with the assistance of Claude Code.<br><span style="color:#6e635c">Sample data is fictional. The app does not diagnose anything.</span></p>`));

await scene('title', async (p, at) => { await at(1, 1.2); await move(p, '.tabs button:has-text("Doctor note")'); await at(2); await move(p, '.masthead .lock'); });
await scene('log', async (p, at) => {
  await at(0, 0.4); await click(p, '#date'); await p.fill('#date', '2026-12-10');
  await at(1); await click(p, '.seg button:has-text("Heavy")');
  await at(2, 1.6); await click(p, '[aria-label^="8:"]');
  await at(3, -0.4); await smooth(p, 300); await click(p, 'label.chip:has-text("Lower belly")'); await click(p, 'label.chip:has-text("Lower back")'); await click(p, 'label.chip:has-text("Down the legs")');
  await at(3, 2.4); await click(p, 'label.chip:has-text("School")'); await click(p, 'label.chip:has-text("Sleep")');
  await at(4, -0.3); await smooth(p, 520); await click(p, 'button.add'); await click(p, '.med input[aria-label="What you tried"]'); await p.keyboard.type('Ibuprofen', { delay: 45 });
  await click(p, '.med input[aria-label="Dose"]'); await p.keyboard.type('400 mg', { delay: 45 }); await click(p, '.med button:has-text("A little")');
  await at(5, -0.3); await click(p, '#words'); await p.keyboard.type('Could not get out of bed until noon.', { delay: 30 }); await click(p, 'button:has-text("Save this day")');
});
sample = await scene('pattern', async (p, at) => {
  await at(0, 1.4); await click(p, '.first button');
  await at(2); await move(p, '.grid thead th:nth-child(5)');
  await at(3, 0.5); await move(p, '.callout b');
  await at(4); await move(p, '.cell .dot');
});
await scene('note', async (p, at) => {
  await click(p, '.tabs button:has-text("Doctor note")');
  await at(2); await move(p, '.note li:has-text("school on 6")');
  await at(3); await move(p, '.note li:has-text("Ibuprofen")');
  await at(4); await smooth(p, 640); await p.mouse.move(700, 420, { steps: 10 }); await at(4, 2.6); await smooth(p, 1300);
  await at(5); await smooth(p, 0); await move(p, 'button.primary');
}, { storage: sample });
await scene('questions', async (p, at) => {
  await click(p, '.tabs button:has-text("Doctor note")');
  await at(0); await click(p, '.toolbar input'); await p.keyboard.type('Sam R.', { delay: 60 });
  await click(p, '.toolbar summary'); await click(p, '.toolbar textarea'); await p.keyboard.press('Control+End');
  await p.keyboard.type('\nCould something like endometriosis cause this?', { delay: 22 });
  await at(1, 0.8); await smooth(p, 5000);
}, { storage: sample });
await scene('privacy', async (p, at) => {
  await click(p, '.tabs button:has-text("Your data")');
  await at(1); await move(p, '.data pre');
  await at(2); await move(p, 'button:has-text("Save a backup file")'); await at(2, 1.8); await move(p, 'button.danger');
}, { storage: sample });
await scene('phone', async (p, at) => { await at(0, 0.8); await smooth(p, 380); await at(1, 1.0); await smooth(p, 760); }, { mobile: true, storage: sample });

// Stills for Devpost.
const shot = async (name, fn, vp = { width: 1280, height: 800 }, dsf = 2) => {
  const ctx = await b.newContext({ viewport: vp, deviceScaleFactor: dsf });
  await ctx.addInitScript(([k, s]) => { if (!sessionStorage.getItem('init')) { localStorage.setItem(k, s); sessionStorage.setItem('init', '1'); } }, [KEY, sample]);
  const p = await ctx.newPage(); await p.goto(BASE); await p.waitForSelector('.sheet'); await fn(p); await p.waitForTimeout(300);
  await p.screenshot({ path: `../screenshots/${name}.png` }); await ctx.close();
};
await shot('01-log-a-day', async (p) => { await p.fill('#date', '2026-12-10'); await p.click('.seg button:has-text("Heavy")'); await p.click('[aria-label^="8:"]'); for (const c of ['Lower belly', 'Lower back', 'School']) await p.click(`label.chip:has-text("${c}")`); await p.evaluate(() => scrollTo(0, 120)); });
await shot('02-pattern', (p) => p.click('.tabs button:has-text("Pattern")'));
await shot('03-doctor-note', (p) => p.click('.tabs button:has-text("Doctor note")'));
await shot('04-doctor-note-questions', async (p) => { await p.click('.tabs button:has-text("Doctor note")'); await p.evaluate(() => scrollTo(0, 99999)); });
await shot('05-your-data', (p) => p.click('.tabs button:has-text("Your data")'));
await shot('06-phone', (p) => p.evaluate(() => scrollTo(0, 200)), { width: 390, height: 844 }, 3);
await b.close();
writeFileSync('work/film.json', JSON.stringify(meta, null, 1));

// Assemble.
const order = TL.scenes.map((s) => s.scene), args = ['-y', '-loglevel', 'error'], f = [];
order.forEach((n, i) => {
  const m = meta[n];
  if (m.png) { args.push('-loop', '1', '-t', m.D.toFixed(3), '-i', m.png); f.push(`[${i}:v]fps=30,scale=1280:720,setsar=1,format=yuv420p[v${i}]`); }
  else { args.push('-i', m.path); f.push(`[${i}:v]fps=30,setsar=1,format=yuv420p,tpad=stop_mode=clone:stop_duration=1,trim=duration=${m.D.toFixed(3)},setpts=PTS-STARTPTS[v${i}]`); }
});
const total = TL.duration;
f.push(`${order.map((_, i) => `[v${i}]`).join('')}concat=n=${order.length}:v=1:a=0,fade=t=in:st=0:d=0.5,fade=t=out:st=${(total - 0.8).toFixed(2)}:d=0.8[v]`);
args.push('-i', 'work/voice.wav', '-filter_complex', f.join(';'), '-map', '[v]', '-map', `${order.length}:a`, '-c:v', 'libx264', '-preset', 'medium', '-crf', '21', '-c:a', 'aac', '-b:a', '160k', '-movflags', '+faststart', '-t', total.toFixed(3), '../NotJustCramps_Demo.mp4');
const r = spawnSync(FF, args, { stdio: 'inherit' }); console.log('ffmpeg exit', r.status);
