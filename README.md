# med-project

A first-person medical game set in a GP clinic. You read the patient sheet, take a history by typing questions in your own words, submit a ranked differential diagnosis whenever you are ready, and get a score out of 100 with feedback.

The one case so far (`js/cases/chest-pain.js`) is a draft. The patient is fictional and the medical content has not been approved yet.

## Run it

There is nothing to build, but the game needs a small local web server and an internet connection, because Three.js loads from a CDN. Opening `index.html` by double-clicking does not work. In this folder, run one of these:

    npx http-server -c-1 -p 8000
    python -m http.server 8000

Then open http://localhost:8000.

Outside Claude, the patient answers from the written script and uses your computer's own voice.

## Where things are

- `index.html`: the page, its styles and on-screen buttons
- `js/main.js`: starts the game and ties everything together
- `js/room.js`, `js/textures.js`: the exam room
- `js/controls.js`, `js/hands.js`, `js/hand-models.js`: movement and the doctor's hands
- `js/patient.js`, `js/patients/`: the patient's body and animation
- `js/visit.js`, `js/interview.js`, `js/mind.js`, `js/voice.js`: the visit, understanding questions, and speech
- `js/cases/`: the medical content of each case
- `tools/`: question tests and the script that prepares a patient model
- `models/`: the original hand models and the licences, which must stay with the game
- `js/score.js`, `js/diagnoses.js`, `js/results.js`: the score out of 100, the diagnoses and their other names, and the results screen; each case sets its own `rubric` and `dx`
- `js/chat.js`: everyday, odd and silly questions; who each patient is lives in `person` in the case file
- `js/record.js`, `js/history-log.js`: the History Log, which writes down only what the patient has said

After changing a case, run `node tools/test-questions.mjs`, `node tools/test-short-questions.mjs`, `node tools/test-record.mjs`, `node tools/test-chat.mjs` and `node tools/test-score.mjs`. If you change what a patient says, update its rows in `record` too, or the History Log will miss it.
