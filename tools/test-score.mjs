// Checks the score on six cases from different specialties. All but the first exist only for this test.
import * as CHEST from '../js/cases/chest-pain.js'; import { makeInterview } from '../js/interview.js'; import { scoreInfo, scoreDiagnosis, answerTo } from '../js/score.js'; import { DIAGNOSES, recognize } from '../js/diagnoses.js';
import '../js/results.js'; // only to be sure that it loads

const PAIN = /(stomach|abdom\w*|belly|tummy).{0,20}(hurt|pain|ache)|(pain|ache|hurt).{0,20}(stomach|abdomen|belly|tummy)/;
const BELLY = { jargon: {}, topics: [
  { id: 'pain', ask: [PAIN], say: 'Yes, low down on the right.' }, { id: 'move', ask: [/(where|did).{0,20}(start|move)/], say: 'It started around my belly button and then moved to the right.' },
  { id: 'nausea', ask: [/nausea|sick/], say: 'Yes, I feel sick.' }, { id: 'fever', ask: [/fever/], no: 'fever', say: 'No, no fever.' }, { id: 'vague', ask: [/appetite|hungry/], say: 'Hard to say.' },
], record: [['pain', 'hpi.site', '+', 'Right lower belly', '', /low down on the right/], ['move', 'hpi.radiation', '+', 'Moved from the navel', '', /belly button.*moved/], ['nausea', 'assoc.pos', '+', 'Nausea', '', /feel sick/], ['fever', 'assoc.const', '-', 'Fever', '', /no fever/], ['vague', 'func.appetite', '+', 'Loss of appetite', '', /not hungry/]],
marks: [{ title: 'Pain', items: [{ id: 'site', label: 'Site', key: true, why: 'x' }, { id: 'move', label: 'Migration', key: true, why: 'x' }, { id: 'nausea', label: 'Nausea' }, { id: 'fever', label: 'No fever' }, { id: 'appetite', label: 'Appetite' }] }],
rubric: { essential: { site: [5, 'Does your stomach hurt?', ['Right lower belly']], move: [10, 'Where did it start?', ['Moved from the navel']], nausea: [5, 'Any nausea?', ['Nausea']], appetite: [5, 'How is your appetite?', ['Loss of appetite']] }, negative: { fever: [5, 'Any fever?', ['Fever']] } },
dx: { correct: 'appendicitis', why: 'x', support: ['site', 'move'], others: [['mesenteric-adenitis', 0.8, 1, 'x', 'x'], ['ovarian-torsion', 1, 1, 'x', 'x'], ['ectopic', 1, 2, 'x', 'x'], ['gastroenteritis', 0.6, 3, 'x', 'x']] } };
const HEAD = { jargon: {}, topics: [{ id: 'sudden', ask: [/sudden|how.{0,10}start/], say: 'It hit me in one second.' }, { id: 'neck', ask: [/neck/], say: 'My neck is stiff.' }],
  record: [['sudden', 'hpi.onset', '', 'In one second', '', /one second/], ['neck', 'assoc.pos', '+', 'Stiff neck', '', /stiff/]],
  marks: [{ title: 'Headache', items: [{ id: 'sudden', label: 'Sudden', key: true, why: 'x' }, { id: 'neck', label: 'Neck' }] }], rubric: { essential: { sudden: [3, 'Did it start suddenly?', ['In one second']] }, supporting: { neck: [1, 'Is your neck stiff?', ['Stiff neck']] } },
  dx: { correct: 'sah', why: 'x', support: ['sudden'], enough: 2, others: [['meningitis', 1, 1, 'x', 'x'], ['migraine', 0.5, 2, 'x', 'x']] } };

// A short way to write a case: [group, sign, finding, points, question, pattern, answer]. Without points: he can say it, but it does not matter.
const build = (correct, rows) => ({ jargon: {}, marks: [], dx: { correct, why: 'x', support: [], others: [] },
  topics: rows.map((r, i) => ({ id: `t${i}`, ask: [r[5]], say: r[6] })), record: rows.map((r, i) => [`t${i}`, 'hpi.other', r[1], r[2], '', /\w/]),
  rubric: rows.reduce((o, r, i) => { if (r[3]) (o[r[0]] ||= {})[`t${i}`] = [r[3], r[4], [r[2]], [], r[2], 'x']; return o; }, {}) });
const APPENDIX = build('appendicitis', [
  ['essential', '+', 'Moved to the right iliac fossa', 12, 'Has the pain migrated?', /(move|migrat|start somewhere)/, 'It began around my navel and moved down to the right.'], ['essential', '+', 'Right lower belly', 10, 'Where is the pain now?', /^where/, 'Down here on the right.'],
  ['essential', '+', 'Nausea and vomiting', 8, 'Any nausea or vomiting?', /nausea|vomit|sick/, 'I threw up twice.'], ['essential', '+', 'Loss of appetite', 6, 'How is your appetite?', /appetite|hungry/, 'I do not want to eat.'], ['essential', '+', 'Fever', 5, 'Any fever?', /fever/, 'I felt hot.'],
  ['essential', '', 'Constant ache', 5, 'What is the pain like?', /like/, 'A constant ache.'], ['supporting', '+', 'Worse on moving', 4, 'What makes it worse?', /worse/, 'Walking, coughing.'], ['supporting', '-', 'Previous abdominal surgery', 4, 'Any surgery before?', /surgery/, 'No.'],
  ['negative', '-', 'Burning on passing urine', 3, 'Any burning when you pass urine?', /urine/, 'No.'], ['negative', '-', 'Diarrhea', 3, 'Any diarrhea?', /diarrh/, 'No.'],
  [null, '', 'Sleeps well', 0, 'How do you sleep?', /sleep/, 'Fine.'], [null, '', 'Teacher', 0, 'What is your job?', /job/, 'I teach.'], [null, '+', 'Smokes', 0, 'Do you smoke?', /smoke/, 'A little.']]);
const CLOT = build('pe', [
  ['essential', '', 'Sudden breathlessness', 12, 'What brings you in?', /brings/, 'I suddenly could not breathe.'], ['essential', '+', 'Sharp pain on breathing in', 9, 'Does it hurt to breathe in?', /breathe in/, 'Yes, it is sharp.'], ['essential', '+', 'Coughing up blood', 7, 'Have you coughed up blood?', /blood$/, 'A little.'],
  ['essential', '+', 'Previous DVT', 9, 'Have you ever had a clot?', /^have .*clot/, 'Yes, in my leg, years ago.'], ['essential', '', 'Hip operation last month', 9, 'Any recent surgery?', /surgery/, 'My hip, last month.'], ['supporting', '+', 'Smokes', 2, 'Do you smoke?', /smoke/, 'A little.'],
  ['supporting', '', 'Combined pill', 4, 'Do you take any medication?', /medication/, 'Just the pill.'], ['supporting', '+', 'Mother: clot', 2, 'Any clots in the family?', /family/, 'My mother had one.'], ['negative', '-', 'Fever', 3, 'Any fever?', /fever/, 'No.'], ['negative', '-', 'Pressure on effort', 3, 'Is it a pressure on effort?', /effort/, 'No.'], [null, '', 'Vegetarian', 0, 'What do you eat?', /eat/, 'Mostly vegetables.']]);
const FEVER = build('meningitis', [
  ['essential', '+', 'Stiff neck', 15, 'Is your neck stiff?', /neck/, 'Yes, very.'], ['essential', '+', 'Light hurts', 12, 'Does light bother you?', /light/, 'Yes.'], ['supporting', '', 'Lives in a dormitory', 6, 'Where do you live?', /live/, 'In a dorm.'], ['supporting', '', 'No meningitis vaccine', 7, 'Did you have your vaccines?', /vaccin/, 'Not the meningitis one.'],
  ['negative', '-', 'Rash', 10, 'Any rash?', /rash/, 'No.'], [null, '', 'Hip operation last month', 0, 'Any recent surgery?', /surgery/, 'My hip, last month.']]);

let bad = 0, n = 0; const is = (name, got, want) => { n++; const g = JSON.stringify(got), w = JSON.stringify(want); if (g !== w) { bad++; console.log(`WRONG ${name}: want ${w} got ${g}`); } };
const info = (kase, ...qs) => { const iv = makeInterview(kase); qs.forEach(q => iv.ask(q)); return scoreInfo(kase, iv.state.notes).points; };
const dx = (kase, ...p) => { const r = scoreDiagnosis(kase, p); return [r.first, r.alternatives, r.order]; };

// Information
for (const [name, k] of Object.entries({ CHEST, BELLY, HEAD, APPENDIX, CLOT, FEVER })) { is(`${name} starts at 0`, info(k), 0); is(`${name} weights add up to 60`, Math.round(scoreInfo(k, []).list.reduce((a, i) => a + i.points, 0) * 1e6) / 1e6, 60); }
is('three ways of asking, same points', ['Does your stomach hurt?', 'Are you experiencing abdominal pain?', 'Do you have any pain in your abdomen?'].map(q => info(BELLY, q)), [10, 10, 10]);
is('asked three ways in a row, paid once', info(BELLY, 'Does your stomach hurt?', 'Are you experiencing abdominal pain?', 'Do you have any pain in your abdomen?'), 10);
is('the bigger clue is worth more', info(BELLY, 'Where did it start?'), 20); is('a negative finding counts', info(BELLY, 'Any fever?'), 10);
is('asked but not told: nothing', info(BELLY, 'How is your appetite?'), 0); is('other cases scale too', info(HEAD, 'Did it start suddenly?'), 45);
is('irrelevant questions cost and earn nothing', [info(CHEST, 'Do you like pizza?', 'Are you a robot?', 'asdfgh'), info(CHEST, 'Where is the pain?') === info(CHEST, 'Do you like pizza?', 'Where is the pain?')], [0, true]);
is('a hard word earns nothing', info(CHEST, 'Any dyspnea?'), 0);
{ const iv = makeInterview(CHEST); iv.record('Is it worse at rest?', { topics: ['rest'], say: 'Hmm, hard to say.', mood: 'calm' }); is('Claude naming a topic is not enough', scoreInfo(CHEST, iv.state.notes).points, 0);
  iv.record('At rest?', { topics: ['rest'], say: 'Yes, last night, watching TV.', mood: 'calm' }); is('once he says it, it counts', scoreInfo(CHEST, iv.state.notes).points > 0, true); }
// Every teaching question works in the game and earns its own finding.
for (const [name, k] of Object.entries({ CHEST, HEAD, APPENDIX, CLOT, FEVER })) for (const i of scoreInfo(k, []).list) { const iv = makeInterview(k); iv.ask(i.question); is(`${name}: "${i.question}" brings out ${i.id}`, scoreInfo(k, iv.state.notes).list.find(x => x.id === i.id).got, true); is(`${i.id} has an answer`, /\w/.test(answerTo(k, i.question)), true); }
const every = k => Object.values(k.rubric).flatMap(s => Object.entries(s)), asks = (k, ...ids) => ids.flatMap(i => Object.values(k.rubric[i]).map(r => r[1]));
for (const [name, k] of Object.entries({ CHEST, APPENDIX, CLOT, FEVER })) is(`${name}: finding all that matters earns 60`, info(k, ...every(k).map(([, r]) => r[1])), 60);
// The illness decides what counts.
const share = (k, g) => scoreInfo(k, []).groups.find(x => x.id === g)?.max || 0, worth = (k, q) => info(k, q);
for (const [name, k] of Object.entries({ CHEST, APPENDIX, CLOT })) { is(`${name}: essential clues are most of the score`, share(k, 'essential') > 30, true); is(`${name}: asking for them earns their share`, info(k, ...asks(k, 'essential')) >= Math.round(share(k, 'essential')), true); is(`${name}: negatives count`, share(k, 'negative') > 0 && info(k, ...asks(k, 'negative')) > 0, true); }
is('generic questions earn nothing here', ['How are you sleeping?', 'What do you do for work?', 'Are you married?', 'What is your diet like?', 'Do you drink alcohol?', 'Have you ever had any surgeries?', 'Do you have any allergies?', 'How are your bowels?', 'Any headaches?', 'What is your job like?', 'Describe your typical day', 'What is your home life like?'].map(q => worth(CHEST, q)), Array(12).fill(0));
is('and nothing in the other cases', [worth(APPENDIX, 'How do you sleep?'), worth(APPENDIX, 'What is your job?'), worth(CLOT, 'What do you eat?')], [0, 0, 0]);
is('the same finding is worth something else in each case', [worth(APPENDIX, 'Any recent surgery?'), worth(CLOT, 'Any recent surgery?'), worth(FEVER, 'Any recent surgery?')], [4, 9, 0]); is('smoking too', [worth(CHEST, 'Do you smoke?'), worth(CLOT, 'Do you smoke?'), worth(APPENDIX, 'Do you smoke?')], [2, 2, 0]);
is('migration, asked three ways', ['Does the pain move anywhere?', 'Did the pain start somewhere else?', 'Has the pain migrated?'].map(q => worth(APPENDIX, q)), [12, 12, 12]); is('migration is paid once', info(APPENDIX, 'Does the pain move anywhere?', 'Did the pain start somewhere else?', 'Has the pain migrated?'), 12);
is('a few good questions beat many idle ones', info(CHEST, 'Does it ever come on at rest?', 'What brings it on?', 'Has it been getting worse?') > info(CHEST, 'How are you sleeping?', 'What do you do for work?', 'Are you married?', 'Any headaches?', 'How are your bowels?', 'Do you drink alcohol?', 'Any cough?', 'Any allergies?'), true);
is('whole points', scoreInfo(CHEST, []).list.filter(i => Math.abs(i.points - i.weight) > 1e-9).map(i => i.id), []);
// Mr. Brooks's clues, each asked in several ways
for (const [id, qs] of Object.entries({
  rest: ['Do you get it when you are resting?', 'Has it ever happened while sitting down?', 'Does it come on without any exertion?', 'Does it wake you at night?'], exertion: ['Does it come on with exercise?', 'Is there anything that triggers it?', 'Does walking make it worse?', 'What makes it worse?'], pattern: ['Is it getting more frequent?', 'Has it changed over time?', 'Is it worse than before?', 'How often does it happen?'],
  character: ['Can you describe the pain?', 'Is it sharp or dull?', 'What kind of pain is it?'], radiation: ['Does the pain move anywhere?', 'Did the pain start somewhere else?', 'Has the pain migrated?', 'Do you feel it in your arm or jaw?'], relief: ['Does rest help?', 'Does anything relieve it?', 'Does it go away when you stop?'], sweat: ['Were you sweating?', 'Did you feel clammy?'],
  onset: ['How long has this been going on?', 'When did you first notice it?', 'Since when?'], site: ['Can you point to where it hurts?', 'Where is the pain?'], smoking: ['Are you a smoker?', 'How many cigarettes a day?'], family: ['Did your father have heart problems?', 'Does heart disease run in your family?'], tearing: ['Does it go through to your back?', 'Is it ripping?'], pleuritic: ['Is it worse when you breathe in?', 'Does coughing make it hurt?'],
})) for (const q of qs) { const iv = makeInterview(CHEST); iv.ask(q); is(`"${q}" finds ${id}`, scoreInfo(CHEST, iv.state.notes).list.find(i => i.id === id).got, true); }
{ const l = every(CHEST).flatMap(([, r]) => r[2]); is('no entry is paid twice', l.filter((x, i) => l.indexOf(x) !== i), []); is('no id is used twice', new Set(every(CHEST).map(e => e[0])).size, every(CHEST).length); }
{ const list = scoreInfo(CHEST, []).list, ids = new Set(list.map(i => i.id)), labels = new Set(CHEST.record.map(r => r[3])); is('every finding has a name', list.filter(i => !i.label).map(i => i.id), []); is('proofs exist', every(CHEST).flatMap(([, r]) => r[2]).filter(l => !labels.has(l)), []);
  is('every finding explains why', list.filter(i => !i.why).map(i => i.id), []); is('what it is told apart from is explained', list.flatMap(i => i.versus).filter(v => !CHEST.dx.others.some(o => o[0] === v)), []); is('negatives rule something out', list.filter(i => i.group === 'negative' && !i.versus.length).map(i => i.id), []); is('support is scored', CHEST.dx.support.filter(i => !ids.has(i)), []); }

// Questions about every section reach the right answer, and never contradict the case.
for (const [q, id] of Object.entries({ 'Any hereditary conditions in your family?': 'family', 'Does cancer run in your family?': 'famother', 'What happens when you take penicillin?': 'allergy', 'Any drug or food allergies?': 'allergy', 'Do you have any food allergies?': 'allergyother', 'Any significant infections?': 'fever', 'Any other chronic illness?': 'pmh', 'Did you have rheumatic fever as a child?': 'childhood',
  'Why did you have surgery?': 'surgerywhy', 'Any problems with anaesthesia?': 'surgeryhow', 'Have you recently stopped any medications?': 'medchange', 'Have you stopped taking your medication?': 'adherence', 'Can you walk normally?': 'adl', 'Can you dress yourself?': 'adl', 'Are you exposed to chemicals at work?': 'exposure', 'Any recent changes in your pain?': 'pattern', 'How are your bowels?': 'gi', 'Any joint pain?': 'knee' })) is(q, makeInterview(CHEST).ask(q).topics, [id]);

// Names
for (const [text, id] of Object.entries({ 'heart attack': 'mi', NSTEMI: 'nstemi', 'Non-ST elevation MI': 'nstemi', 'unstable angina': 'unstable-angina', 'Acute Coronary Syndrome': 'acs', 'inferior STEMI': 'stemi', GORD: 'gerd', 'acid reflux': 'gerd', "crohn's": 'crohns', "Crohn's disease": 'crohns', 'acute appendicitis': 'appendicitis', appendisitis: 'appendicitis', 'pulmonary embolisum': 'pe', 'probable PE': 'pe', 'blood clot in the lung': 'pe', hyperthyroidism: 'hyperthyroidism', hypothyroidism: 'hypothyroidism', hyperthyroidsm: 'hyperthyroidism', 'aortic disection': 'aortic-dissection', 'brain aneurysm': 'sah', 'panic attack': 'panic', banana: null, '': null, x: null })) is(`"${text}"`, recognize(text), id);
is('every name leads back to itself', DIAGNOSES.filter(d => recognize(d.name) !== d.id).map(d => d.name), []); is('ids are unique', new Set(DIAGNOSES.map(d => d.id)).size, DIAGNOSES.length);
{ const owner = {}; for (const d of DIAGNOSES) for (const a of d.also) (owner[a] ||= []).push(d.id); is('no name has two meanings', Object.entries(owner).filter(([, v]) => v.length > 1), []); }
for (const k of [CHEST, BELLY, HEAD, APPENDIX, CLOT, FEVER]) is('case diagnoses are in the list', [k.dx.correct, ...(k.dx.accept || []), ...k.dx.others.map(o => o[0])].filter(i => !DIAGNOSES.some(d => d.id === i)), []);

// Differential: [main 25, alternatives 10, ranking 5]
is('perfect', dx(CHEST, 'unstable angina', 'STEMI', 'pulmonary embolism', 'aortic dissection'), [25, 10, 5]); is('only the right one', dx(CHEST, 'heart attack'), [25, 0, 2]);
is('right one second', dx(CHEST, 'GERD', 'NSTEMI', 'PE'), [0, 10, 0]); is('nothing fits', dx(CHEST, 'migraine', 'gout', 'banana'), [0, 0, 0]); is('nothing typed', dx(CHEST, '', ' '), [0, 0, 0]);
is('same disease three times', dx(CHEST, 'ACS', 'unstable angina', 'NSTEMI'), [25, 0, 2]); is('implausible ahead of plausible', dx(CHEST, 'ACS', 'gout', 'PE'), [25, 3, 2]); is('plausible ahead of implausible', dx(CHEST, 'ACS', 'PE', 'gout'), [25, 3, 5]);
is('a sixth is ignored', scoreDiagnosis(CHEST, ['a', 'b', 'c', 'd', 'e', 'ACS']).picks.length, 5); is('belly, perfect', dx(BELLY, 'appendicitis', 'ovarian torsion', 'mesenteric adenitis', 'ectopic pregnancy'), [25, 9, 5]); is('belly, partly', dx(BELLY, 'Appendicitis', 'stomach flu'), [25, 2, 2]);
is('head, its own "enough"', dx(HEAD, 'subarachnoid haemorrhage', 'meningitis', 'migraine'), [25, 8, 5]); is('chest answer in the head case', dx(HEAD, 'ACS'), [0, 0, 0]);
console.log(bad, 'of', n, 'score checks wrong');
