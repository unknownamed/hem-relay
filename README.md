# Hem Relay

A local-first clothing repair intake desk for four community workstations. Review a repair note, inspect the suggested station and its nearest example, then confirm, correct or leave the note open. Export confirmed handoffs as a CSV. No account, application backend, external model or API key is needed.

## Run

Open `index.html` in a current browser, or serve the directory with `python -m http.server 8000` and visit localhost port 8000. The interface supports keyboard, mouse and touch. Browser storage keeps tickets on this device. Clearing the device removes the queue and all learned examples.

## Model and limitations

The initial corpus contains 48 original, invented English notes evenly distributed over seam/hem, zip hardware, buttons/snaps and patch/darn work. Text is represented by word unigrams, bigrams and character trigrams with smoothed inverse document frequency weighting. A weighted mean of the three nearest examples ranks each class. Low coverage, low scores and competing class evidence send a ticket to manual review. Scores are similarities. They are not probabilities.

Opting in on a confirmed assignment includes it in the examples for other tickets. The active ticket is excluded when explaining its own prediction. No anonymous uploads or telemetry. Ticket text can contain personal information, so participants should enter item descriptions only.

This is an English prototype for four workstations. Fit on synthetic notes and manually tuned thresholds do not establish real-world accuracy. A clerk chooses every final assignment. Complex, unfamiliar or multilingual notes may need a human decision. CSV output quotes fields and neutralizes leading spreadsheet formulas.

## Verify

`node check-model.js` runs 16 synthetic regression examples, including four expected deferrals, and tests opt-in learning. The checks informed threshold development. They are not a blind evaluation or measured repair-shop outcomes.

Created during SLAY HACKS 2026 with OpenAI Codex assistance for concept, implementation, synthetic example writing, graphics and testing. The project includes no customer or third-party training records.
