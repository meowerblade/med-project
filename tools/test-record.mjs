// Checks the History Log: only what the patient said, no duplicates, honest completeness. Three patients.
import * as BROOKS from '../js/cases/chest-pain.js'; import { makeInterview } from '../js/interview.js';

// Two small made-up patients, only for this test.
const BELLY = { jargon: {}, marks: [], topics: [
  { id: 'onset', ask: [/when did/], say: 'It started three days ago.' },
  { id: 'nausea', ask: [/nausea|vomit/], say: "I've been feeling nauseated, but I haven't vomited." },
  { id: 'pmh', ask: [/medical conditions/], say: 'Yes, I was diagnosed with diabetes five years ago.' },
  { id: 'lmp', ask: [/last period/], say: 'Maybe five weeks ago? I am not sure.' },
], record: [
  ['onset', 'hpi.onset', '', '3 days ago', '', /three days/],
  ['nausea', 'assoc.pos', '+', 'Nausea', '', /nauseated/],
  ['nausea', 'assoc.neg', '-', 'Vomiting', '', /not vomited/],
  ['pmh', 'pmh.chronic', '+', 'Diabetes mellitus', 'diagnosed 5 years ago', /diabetes five years/],
  ['lmp', 'obs.lmp', '?', 'About five weeks ago', 'not sure', /five weeks/],
] };
const COUGH = { jargon: {}, marks: [], hpi: [['onset', 'Onset'], ['sputum', 'Sputum'], ['blood', 'Blood in sputum']], topics: [
  { id: 'sputum', ask: [/bring anything up|phlegm/], say: 'Yes, green phlegm.' },
  { id: 'blood', ask: [/blood/], no: 'blood', say: 'No blood.' },
  { id: 'flu', ask: [/vaccin|flu shot/], say: 'I had my flu shot in October.' },
], record: [
  ['sputum', 'hpi.sputum', '+', 'Green phlegm', '', /green phlegm/],
  ['blood', 'hpi.blood', '-', 'Blood', '', /no blood/],
  ['flu', 'vaccines.recent', '', 'Flu shot', 'in October', /october/],
] };

let bad = 0, n = 0;
const show = iv => iv.state.notes.map(x => `${x.place} ${x.sign}${x.label}${x.details.length ? ` (${x.details.join('; ')})` : ''}`);
const is = (name, got, want) => { n++; const g = JSON.stringify(got), w = JSON.stringify(want); if (g !== w) { bad++; console.log(`${name}\n   want ${w}\n   got  ${g}`); } };
const after = (kase, ...qs) => { const iv = makeInterview(kase); qs.forEach(q => iv.ask(q)); return iv; };
const status = (iv, id) => iv.rec.progress(iv.state.notes).find(s => s.id === id)?.status;

// Belly pain
is('empty at the start', show(makeInterview(BELLY)), []);
is('onset', show(after(BELLY, 'When did your abdominal pain start?')), ['hpi.onset 3 days ago']);
is('positive and negative in one answer', show(after(BELLY, 'Do you have any nausea or vomiting?')), ['assoc.pos +Nausea', 'assoc.neg -Vomiting']);
is('condition with its date', show(after(BELLY, 'Do you have any previous medical conditions?')), ['pmh.chronic +Diabetes mellitus (diagnosed 5 years ago)']);
is('unsure stays uncertain', show(after(BELLY, 'When was your last period?')), ['obs.lmp ?About five weeks ago (not sure)']);
is('women\'s health section shown', makeInterview(BELLY).rec.form.some(s => s.id === 'obs'), true);
// Cough: its own characteristics instead of SOCRATES
is('own HPI fields', makeInterview(COUGH).rec.form.find(s => s.id === 'hpi').fields.slice(0, 4).map(f => f.name), ['Onset', 'Sputum', 'Blood in sputum', 'Other presenting symptoms']);
is('sputum', show(after(COUGH, 'Any phlegm?')), ['hpi.sputum +Green phlegm']);
is('vaccines shown, women\'s health not', ['vaccines', 'obs'].map(id => makeInterview(COUGH).rec.form.some(s => s.id === id)), [true, false]);

// Mr. Brooks
is('nothing known at the start', show(makeInterview(BROOKS)), []);
is('small talk adds nothing', show(after(BROOKS, 'Hello', 'How are you?', 'Do you like football?', 'Any dyspnea?')), []);
is('only the symptom asked about', show(after(BROOKS, 'Any palpitations?')), ['assoc.neg -Palpitations', 'ros.cardio -Palpitations']);
is('several denied at once', show(after(BROOKS, 'Any fever, cough or leg swelling?')).filter(x => x.startsWith('assoc')), ['assoc.const -Fever', 'assoc.neg -Cough', 'assoc.neg -Leg swelling', 'assoc.neg -Calf pain']);
is('asthma does not answer for cancer', show(after(BROOKS, 'Do you have asthma?')), ['pmh.conditions -Asthma']);
is('borderline is uncertain', show(after(BROOKS, 'Are you diabetic?')).filter(x => x.startsWith('pmh')), ['pmh.conditions -Diabetes', 'pmh.conditions ?Blood sugar (“borderline” at a blood test about two years ago)']);
is('pressure does not reveal cholesterol', show(after(BROOKS, 'Do you have any medical conditions?')), ['pmh.chronic +High blood pressure (for about eight years)']);
is('no name for a medicine he has not named', show(after(BROOKS, 'Do you ever miss a dose?')), ['drugs.dose Misses his regular medicine (two or three days a week)']);
is('later details join the same entry', show(after(BROOKS, 'Do you take Viagra?', 'When did you last take it?')), ['drugs.current Viagra (now and then)', 'drugs.dose Viagra (last one the night before last; 50 mg; maybe twice a month)']);
{ const a = after(BROOKS, 'Where is the pain?'), b = after(BROOKS, 'Where is the pain?', 'Where is the pain?'); is('asking twice writes once', show(b), show(a)); }
is('one question does not complete the HPI', status(after(BROOKS, 'Where is the pain?'), 'hpi'), 'Partially explored');
is('others stay unexplored', status(after(BROOKS, 'Where is the pain?'), 'family'), 'Not explored');
{ const a = after(BROOKS, 'Any palpitations?', 'Do you smoke?'), b = makeInterview(BROOKS, JSON.parse(JSON.stringify(a.state))); is('kept when saved and restored', show(b), show(a)); is('an old save without notes still opens', show(makeInterview(BROOKS, { ...a.state, notes: undefined })), []); }
// When Claude words the answers
{ const iv = makeInterview(BROOKS), say = (q, topics, a) => iv.record(q, { topics, say: a, mood: 'calm' });
  say('smoker?', ['smoking'], 'Yeah, a pack a day.'); is('own words, only the part he said', show(iv), ['social.smoking +Smokes (about a pack a day)']);
  say('dizzy?', ['faint'], 'Hmm, hard to say.'); is('unclear answer', show(iv).slice(1), ['assoc.neg ?“Hmm, hard to say.”']);
  say('did you faint or feel dizzy?', ['faint'], 'No, I never fainted, and no dizziness.'); is('cleared up later', show(iv).slice(1), ['assoc.neg -Fainting', 'ros.cardio -Fainting', 'assoc.neg -Dizziness', 'ros.neuro -Dizziness']); }

// Every row can be reached by asking his topics, and every one is then written down.
{ const ids = new Set(BROOKS.topics.map(t => t.id)), iv = makeInterview(BROOKS), places = new Set(iv.rec.form.flatMap(s => s.fields.map(f => f.place)));
  is('topic names exist', iv.rec.rows.flatMap(r => r.from).filter(i => !ids.has(i)), []); is('places exist', iv.rec.rows.flatMap(r => r.places).filter(p => !places.has(p)), []);
  for (const t of BROOKS.topics) iv.rec.hear(iv.state.notes, 1, [t.id], t.id === 'organs' ? 'kidney liver lung asthma copd thyroid cancer' : '', [].concat(t.say)[0], false);
  is('rows that never match his answer', iv.rec.rows.filter(r => r.places.some(p => !iv.state.notes.some(x => x.place === p && x.label === r.label && (!r.detail || x.details.includes(r.detail))))).map(r => `${r.from} ${r.label} ${r.detail}`), []);
  is('everything asked: every section complete', iv.rec.progress(iv.state.notes).filter(s => s.status !== 'Complete').map(s => s.id), []);
  const logs = new Set(iv.rec.rows.flatMap(r => r.from)); is('topics that write nothing', BROOKS.topics.map(t => t.id).filter(i => !logs.has(i)), ['greet', 'intro', 'name', 'dob', 'howru', 'consent', 'anyelse', 'empathy', 'summary', 'emergency', 'bye']);
  // The short "No X, Y or Z" answers must still record each thing denied.
  is('merged denials that write nothing', BROOKS.topics.filter(t => t.no && t.id !== 'organs').filter(t => { const s = makeInterview(BROOKS); s.rec.hear(s.state.notes, 1, [t.id], '', `No rash, ${t.no}, or itching.`, false); return !s.state.notes.length; }).map(t => t.id), []); }
console.log(bad, 'of', n, 'record checks wrong');
