# Washed

Original year-end quiz hosting interface, inspired by least-common-answer trivia. Static browser application; no dependencies or build step.

## Run locally (recommended for private hosting)
Double-click start-quiz.cmd or open PowerShell in this folder and run:
```
node server.mjs
```
Open http://localhost:4173 in your browser. Click **Open audience view** and move that window to the projector. Fullscreen it with the on-screen button or F11. Both views must use the same browser profile and origin; they share live state via localStorage and BroadcastChannel. No internet needed.

## Play
1. Set up teams on the opening title screen, then press **Start show** to present Question 0, “Name a fruit”. Demonstrate scoring with the illustrative practice weights; **Begin real quiz** removes all practice points and opens Question 1.
2. Select a question. Search the accepted answers or select a clue/tile. The audience only sees the prompt.
3. Select a score, then reveal. Wrong answers score 100; zero is the best score.
4. Next team clears the result but keeps used answers/totals. Undo reverses the last answer, including the total. Reveal key when the question is finished.
5. Mark teams out manually between rounds. The lowest active total wins; tie-break and eliminations are host-controlled.
6. Reset show clears the state after confirmation. Browser refresh retains a session.

## Question bank
`questions.json` is a snapshot of the 12 competitive questions plus the unscored practice round. Existing points are working/proxy scores, not a real survey. The interactive rounds (stable IDs q10, q11, q12) appear at live positions 4, 7, and 9 (plus q13 at position 11), with editorial or previously discussed recognition weights. The Q-number references below refer to stable question IDs, not their display positions. Hosts can override points before revealing. Picture tiles currently reference external photos; use local images only with appropriate permission.

### December 27 practice and question-bank revision
- Q0: 45 culinary fruits with illustrative practice scores; named varieties count as the parent fruit. Q7 (AI language models) removed; Q13 (AI-assisted mathematics and physics) retained.

### December 24 answer-bank revision
- Q2: 55 films with at least US$100m worldwide per The Numbers, checked December 24; logarithmic gross-based weights (0–90).
- Q3: 50 songs from Songray's December 22 snapshot, minimum 290.1m Spotify streams; linear relative-stream weights (0–90).
- Q4: 30 grouped sports and event formats from the [official Milano Cortina 2026 programme](https://stillmed.olympics.com/media/Documents/Olympic-Games/Milano-Cortina-2026/Milano-Cortina-2026-Event-Programme.pdf). Gender equivalents are combined, and distance/team variants are grouped under 11 sports. Alpine skiing, figure skating, freestyle skiing and snowboarding retain distinct formats; moguls/dual moguls, individual/team aerials, individual/team snowboard cross, and slalom/giant slalom/Super-G each share an answer. Scores are provisional editorial recognition estimates (0–90), not survey results.
- Q5: 143 titles with a dated 2026 IGN review, including games rated below 9/10 and separately reviewed expansions/remakes. Sources: [Gamerable](https://gamerable.com/outlets/ign), [whatoplay](https://whatoplay.com/critics/ign/), [MobyGames](https://www.mobygames.com/critic/2/ign/), [La Critic](https://www.lacritic.com/critic/ign), and the [IGN Game Reviews podcast index](https://popdex.fm/publishers/youtube-at-ign/shows/ign-game-reviews-67). The archive is not exhaustive; host may accept a manually verified 2026 review and set a provisional quiz score. Old points are retained; new points are editorial recognition estimates, not IGN ratings.
- Q6: 179 anime candidates after checking 2026 seasonal and streaming lists, including Overgeared. Existing AniList member counts are retained and newly identified anime use available current counts; lowest 15% score zero, higher counts log-scaled. Three obscure shorts have provisional zero because comparable popularity counts are unavailable. Anime coverage remains a working list; franchise additions and adult-only eligibility need review.
- Q10: all 16 scores are new editorial estimates, not a poll. Tile 11 uses a Kraft promotional picture of a TSA-friendly ranch kit in an airport tray (The Independent), and World Cup recognition is required.
- Q13: Possible answers board on 2026 AI-assisted math and physics results. Eight valid choices with editorial recognition scores; six decoys automatically score 100. Proposed, formally verified Millennium solutions count without implying official prize acceptance. See question notes for sources.
- Q11/Q12: prior per-clue estimates restored, with 7 Wonders scored 69. Incorrect answers still score 100.

## GitHub Pages
The project is compatible with GitHub Pages. Push it to a repository and configure Pages to serve the root of the main branch. No server needed. However, **all JSON answer keys will be downloadable by anyone with site access**, and browser-local synchronization only works on the same browser/profile. Keep the site local if surprise questions matter or use a private network server with authentication and a backend for multi-device play. The current public site is https://niftygrimoire.github.io/year-end-quiz/.

## Phone remote control (Firebase)
1. Create a Firebase project on the Spark (no-cost) plan at https://console.firebase.google.com/.
2. Register a Web app, enable Authentication > Sign-in method > Anonymous. Add the Pages domain (niftygrimoire.github.io) under Authentication > Settings > Authorized domains if needed.
3. Create a Realtime Database in locked mode. In its Rules tab publish the contents of `database.rules.json`. Do not use public test-mode rules.
4. Copy the Web app configuration into `firebase-config.js` in place of null, including the actual Realtime Database URL. Push to Pages. Client config is public; never add private keys.
5. Open the deployed host site on your phone, tap **Create room**, and copy the audience link to the projector browser. The phone is the sole writer and the desktop audience receives live updates.
6. The room is retained in your phone's browser on refresh. Starting a new room does not delete older rooms. The room URL is a private viewing link; don't broadcast it to contestants. The public repository still contains the answer bank.

The phone must host the session from the start. The existing same-browser desktop setup still works without Firebase. The room only contains the audience projection, not the full host state. Keep your phone browser open and connected while hosting.

## Checks
`node --test` runs the scoring/state tests.

