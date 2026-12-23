# Washed

Original year-end quiz hosting interface, inspired by least-common-answer trivia. Static browser application; no dependencies or build step.

## Run locally (recommended for private hosting)
Double-click start-quiz.cmd or open PowerShell in this folder and run:
```
node server.mjs
```
Open http://localhost:4173 in your browser. Click **Open audience view** and move that window to the projector. Fullscreen it with the on-screen button or F11. Both views must use the same browser profile and origin; they share live state via localStorage and BroadcastChannel. No internet needed.

## Play
1. Set up teams on the opening title screen, then press **Start show** to present the selected first question.
2. Select a question. Search the accepted answers or select a clue/tile. The audience only sees the prompt.
3. Select a score, then reveal. Wrong answers score 100; zero is the best score.
4. Next team clears the result but keeps used answers/totals. Undo reverses the last answer, including the total. Reveal key when the question is finished.
5. Mark teams out manually between rounds. The lowest active total wins; tie-break and eliminations are host-controlled.
6. Reset show clears the state after confirmation. Browser refresh retains a session.

## Question bank
`questions.json` is a snapshot of the 12 questions in the planning document. Existing points are working/proxy scores, not a real survey. Questions 10–12 use null (pending) scores; the host must enter them before revealing a correct answer. Change scores in JSON when finalized. Picture tiles show placeholders until real source photos are added to `images/` and each answer's `image` set to its relative path. Do not publish copyrighted photos without permission.

## GitHub Pages
The project is compatible with GitHub Pages. Push it to a repository and configure Pages to serve the root of the main branch. No server needed. However, **all JSON answer keys will be downloadable by anyone with site access**, and browser-local synchronization only works on the same browser/profile. Keep the site local if surprise questions matter or use a private network server with authentication and a backend for multi-device play. This project intentionally has not been published.

## Checks
`node --test` runs the scoring/state tests.
