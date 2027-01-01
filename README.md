# med-project

A first-person medical game set in a GP clinic. You read the patient sheet, take a history by typing questions in your own words, submit a ranked differential diagnosis whenever you are ready, and get a score out of 100 with feedback.

There are 57 patients: Mr. Brooks (`js/cases/chest-pain.js`) and one typical case for each of the 56 diseases in the cardiology collection (`js/cases/cardiology/`). Choose one on the start screen, or take a random one. All cases are drafts. The patients are fictional and the medical content has not been approved yet.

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
- `js/looks.js`: what every patient looks like: face, age, build, hair, clothes, and the signs of the illness that can be seen. `sign` says it in words, for a doctor to check
- `models/patients/`: the finished 3D people, one file each. After a change in `js/looks.js` other than `act` or `height`, make them again with `tools/make-people.html`
- `js/patient.js`, `js/patients/clips.js`: how people sit, breathe, talk and move, and how an illness changes that (`act` in `js/looks.js`)
- `js/arrival.js`: how the patient opens the door, walks in and sits down at the start
- `js/exams.js`: who can be examined, and what is heard in each area of the chest. Only Mr. Vance so far
- `js/heart.js`, `js/stethoscope.js`: the beating heart with its sounds, and the stethoscope
- `js/visit.js`, `js/interview.js`, `js/mind.js`, `js/voice.js`: the visit, understanding questions, and speech
- `js/cases/`: the medical content of each case
  - `cardiology/`: the short cases. Each holds only what is special about that patient, and `check` names what a doctor should still confirm
  - `library.js`: the questions every patient understands, and what tells the diagnoses apart
  - `make.js`: turns a short case into a full one; the format is described at the top
  - `vitals.js`: the vital signs of every patient. A new patient does not load without them
  - `index.js`: the list of patients. Add a new file of cases here
- `tools/`: question tests, and the page that makes the patients' models
- `models/`: the original hand models and the licences, which must stay with the game
- `js/score.js`, `js/diagnoses.js`, `js/results.js`: the score out of 100, the diagnoses and their other names, and the results screen; each case sets its own `rubric` and `dx`
- `js/chat.js`: everyday, odd and silly questions; who each patient is lives in `person` in the case file
- `js/record.js`, `js/history-log.js`: the History Log, which writes down only what the patient has said

After changing a case, run `node tools/test-questions.mjs`, `node tools/test-short-questions.mjs`, `node tools/test-record.mjs`, `node tools/test-chat.mjs`, `node tools/test-score.mjs` and `node tools/test-cases.mjs` (every patient). If you change what a patient says, update its rows in `record` too, or the History Log will miss it.
