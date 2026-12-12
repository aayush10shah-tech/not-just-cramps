# Not Just Cramps

**Live:** https://aayush10shah-tech.github.io/not-just-cramps/ · Track: **Women's Health & Wellness** (InnovateHER Hackathon)

Period pain that makes you miss school is worth telling a doctor about. But "it hurts a lot" is easy to brush off as normal cramps, even by the person saying it. Not Just Cramps is a small daily log that turns a few weeks of notes into **one printed page a doctor can read in a minute**. The page is built from facts that are hard to wave away: days of school missed, medicines that did not work, and whether the pain starts before the bleeding does.

## What it does

- **Log a day in about 20 seconds.** Record bleeding (none to heavy) and the worst pain from 0 to 10. Each number has words, such as "8: can only lie down". Then add where it hurt, what the pain stopped you doing, what you tried and whether it helped, and a line in your own words.
- **Pattern view.** Every period is lined up on its first day of bleeding, with the five days before it to the left. If pain keeps showing up two days early, you see it as a column.
- **Doctor note.** One printable page, also saved as PDF from the print dialog. It contains plain sentences counted from the log, the pattern grid, up to three of your own quotes, and the questions you want to ask, which you can edit.
- **Your data.** The log lives only in this browser's local storage. You can save a backup file, open it again, or delete everything.

## How it works

- Vite, React and TypeScript, built as a static site and deployed to GitHub Pages.
- `src/model.ts` holds all the logic as plain arithmetic:
  - A period starts on the first day of light-or-heavier bleeding after at least 10 days without it. Spotting alone does not start one.
  - Days are aligned to that start, and the counts are summarized into sentences.
- The production build ships a Content-Security-Policy with `connect-src 'none'`. The browser blocks every network request the page tries to make, so the log cannot be sent anywhere. The Your data tab shows the policy.
- There is no AI model, account, server, tracker or cookie.
- Tests (`npm test`, vitest) check the period detection, the alignment, and the counts on the sample data. They also check that the note never uses diagnosis language.

## Limits

- It does not diagnose anything and never guesses a cause. It only counts what you wrote down.
- If pain is sudden and severe, or you faint, get medical help right away.
- Data is per browser and per device. Clearing site data deletes the log, so save a backup file if you want to keep it.
- The sample data is made up (three fictional periods). It describes no real person.
- Period detection is a simple rule. Irregular cycles or long spotting can split or merge periods differently from how you would.

## Run it

```
npm install
npm run dev     # local
npm test        # unit tests
npm run build   # static site in dist/
```

## AI statement

This project was made by Aayush Shah with the assistance of Claude Code. Claude was used to propose the idea, write the code and test features, and draft the write-up, slides and demo video. The app itself uses no AI. The demo narration is synthetic speech made with Kokoro TTS, run locally.

Reused from an earlier project of mine: the Vite config pattern for the CSP meta tag, the GitHub Pages workflow and the MIT LICENSE.

Licence: MIT.
