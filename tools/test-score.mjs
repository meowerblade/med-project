// Checks the score on five cases from different specialties. All but the first exist only for this test.
import * as CHEST from '../js/cases/chest-pain.js'; import { makeInterview } from '../js/interview.js'; import { scoreInfo, scoreDiagnosis, answerTo } from '../js/score.js'; import { DIAGNOSES, recognize } from '../js/diagnoses.js';
import '../js/results.js'; // only to be sure that it loads

const PAIN = /(stomach|abdom\w*|belly|tummy).{0,20}(hurt|pain|ache)|(pain|ache|hurt).{0,20}(stomach|abdomen|belly|tummy)/;
const BELLY = { jargon: {}, topics: [
  { id: 'pain', ask: [PAIN], say: 'Yes, low down on the right.' }, { id: 'move', ask: [/(where|did).{0,20}(start|move)/], say: 'It started around my belly button and then moved to the right.' },
  { id: 'nausea', ask: [/nausea|sick/], say: 'Yes, I feel sick.' }, { id: 'fever', ask: [/fever/], no: 'fever', say: 'No, no fever.' }, { id: 'vague', ask: [/appetite|hungry/], say: 'Hard to say.' },
], record: [['pain', 'hpi.site', '+', 'Right lower belly', '', /low down on the right/], ['move', 'hpi.radiation', '+', 'Moved from the navel', '', /belly button.*moved/], ['nausea', 'assoc.pos', '+', 'Nausea', '', /feel sick/], ['fever', 'assoc.const', '-', 'Fever', '', /no fever/], ['vague', 'func.appetite', '+', 'Loss of appetite', '', /not hungry/]],
marks: [{ title: 'Pain', items: [{ id: 'site', label: 'Site', key: true, why: 'x' }, { id: 'move', label: 'Migration', key: true, why: 'x' }, { id: 'nausea', label: 'Nausea' }, { id: 'fever', label: 'No fever' }, { id: 'appetite', label: 'Appetite' }] }],
rubric: { hpi: { site: ['essential', 'Does your stomach hurt?', ['Right lower belly']], move: [['essential', 10], 'Where did it start?', ['Moved from the navel']] }, assoc: { nausea: ['essential', 'Any nausea?', ['Nausea']], fever: ['essential', 'Any fever?', ['Fever']] }, func: { appetite: ['essential', 'How is your appetite?', ['Loss of appetite']] } },
dx: { correct: 'appendicitis', why: 'x', support: ['site', 'move'], others: [['mesenteric-adenitis', 0.8, 1, 'x', 'x'], ['ovarian-torsion', 1, 1, 'x', 'x'], ['ectopic', 1, 2, 'x', 'x'], ['gastroenteritis', 0.6, 3, 'x', 'x']] } };
const HEAD = { jargon: {}, topics: [{ id: 'sudden', ask: [/sudden|how.{0,10}start/], say: 'It hit me in one second.' }, { id: 'neck', ask: [/neck/], say: 'My neck is stiff.' }],
  record: [['sudden', 'hpi.onset', '', 'In one second', '', /one second/], ['neck', 'assoc.pos', '+', 'Stiff neck', '', /stiff/]],
  marks: [{ title: 'Headache', items: [{ id: 'sudden', label: 'Sudden', key: true, why: 'x' }, { id: 'neck', label: 'Neck' }] }], rubric: { hpi: { sudden: ['important', 'Did it start suddenly?', ['In one second']] }, assoc: { neck: ['low', 'Is your neck stiff?', ['Stiff neck']] } },
  dx: { correct: 'sah', why: 'x', support: ['sudden'], enough: 2, others: [['meningitis', 1, 1, 'x', 'x'], ['migraine', 0.5, 2, 'x', 'x']] } };

// A short way to write a case: [section, field, sign, finding, importance, question, pattern, answer]
const build = (correct, rows) => ({ jargon: {}, marks: [], dx: { correct, why: 'x', support: [], others: [] },
  topics: rows.map((r, i) => ({ id: `t${i}`, ask: [r[6]], say: r[7] })), record: rows.map((r, i) => [`t${i}`, `${r[0]}.${r[1]}`, r[2], r[3], '', /\w/]),
  rubric: rows.reduce((o, r, i) => { if (r[4]) (o[r[0]] ||= {})[`t${i}`] = [r[4], r[5], [r[3]], r[3], 'x']; return o; }, {}) });
const CLOT = build('pe', [
  ['pc', 'reason', '', 'Sudden breathlessness', 'essential', 'What brings you in?', /brings/, 'I suddenly could not breathe.'], ['hpi', 'worse', '+', 'Sharp pain on breathing in', 'essential', 'Does it hurt to breathe in?', /breathe in/, 'Yes, it is sharp.'],
  ['pmh', 'conditions', '+', 'Previous DVT', 'essential', 'Have you ever had a blood clot?', /^have .*clot/, 'Yes, in my leg, years ago.'], ['psh', 'ops', '', 'Hip operation last month', 'essential', 'Any recent surgery?', /surgery/, 'My hip, last month.'],
  ['drugs', 'current', '', 'Combined pill', 'important', 'Do you take any medication?', /medication/, 'Just the pill.'], ['family', 'hereditary', '+', 'Mother: blood clot', 'background', 'Any blood clots in the family?', /family/, 'My mother had one.'],
  ['social', 'travel', '-', 'Long trips', 'background', 'Any long trips?', /trips/, 'No.'], ['obs', 'pregnancy', '-', 'Pregnant', 'important', 'Could you be pregnant?', /pregnant/, 'No.'], ['social', 'diet', '', 'Vegetarian', null, 'What do you eat?', /eat/, 'Mostly vegetables.']]);
const FEVER = build('meningitis', [
  ['hpi', 'site', '', 'Whole head', 'important', 'Where does it hurt?', /where/, 'All over my head.'], ['assoc', 'pos', '+', 'Stiff neck', 'essential', 'Is your neck stiff?', /neck/, 'Yes, very.'], ['assoc', 'other', '+', 'Light hurts', 'essential', 'Does light bother you?', /light/, 'Yes.'],
  ['ros', 'skin', '-', 'Rash', 'essential', 'Any rash?', /rash/, 'No.'], ['social', 'living', '', 'Lives in a dormitory', 'important', 'Where do you live?', /live/, 'In a dorm.'], ['vaccines', 'missing', '', 'No meningitis vaccine', 'important', 'Did you have your vaccines?', /vaccin/, 'Not the meningitis one.'],
  ['psh', 'ops', '', 'Hip operation last month', 'low', 'Any recent surgery?', /surgery/, 'My hip, last month.']]);

let bad = 0, n = 0; const is = (name, got, want) => { n++; const g = JSON.stringify(got), w = JSON.stringify(want); if (g !== w) { bad++; console.log(`WRONG ${name}: want ${w} got ${g}`); } };
const info = (kase, ...qs) => { const iv = makeInterview(kase); qs.forEach(q => iv.ask(q)); return scoreInfo(kase, iv.state.notes).points; };
const dx = (kase, ...p) => { const r = scoreDiagnosis(kase, p); return [r.first, r.alternatives, r.order]; };

// Information
for (const [name, k] of Object.entries({ CHEST, BELLY, HEAD, CLOT, FEVER })) { is(`${name} starts at 0`, info(k), 0); is(`${name} weights add up to 60`, Math.round(scoreInfo(k, []).list.reduce((a, i) => a + i.points, 0) * 1e6) / 1e6, 60); }
is('three ways of asking, same points', ['Does your stomach hurt?', 'Are you experiencing abdominal pain?', 'Do you have any pain in your abdomen?'].map(q => info(BELLY, q)), [10, 10, 10]);
is('asked three ways in a row, paid once', info(BELLY, 'Does your stomach hurt?', 'Are you experiencing abdominal pain?', 'Do you have any pain in your abdomen?'), 10);
is('the bigger clue is worth more', info(BELLY, 'Where did it start?'), 20); is('a negative finding counts', info(BELLY, 'Any fever?'), 10);
is('asked but not told: nothing', info(BELLY, 'How is your appetite?'), 0); is('other cases scale too', info(HEAD, 'Did it start suddenly?'), 45);
is('irrelevant questions cost and earn nothing', [info(CHEST, 'Do you like pizza?', 'Are you a robot?', 'asdfgh'), info(CHEST, 'Where is the pain?') === info(CHEST, 'Do you like pizza?', 'Where is the pain?')], [0, true]);
is('a hard word earns nothing', info(CHEST, 'Any dyspnea?'), 0);
{ const iv = makeInterview(CHEST); iv.record('Is it worse at rest?', { topics: ['rest'], say: 'Hmm, hard to say.', mood: 'calm' }); is('Claude naming a topic is not enough', scoreInfo(CHEST, iv.state.notes).points, 0);
  iv.record('At rest?', { topics: ['rest'], say: 'Yes, last night, watching TV.', mood: 'calm' }); is('once he says it, it counts', scoreInfo(CHEST, iv.state.notes).points > 0, true); }
// Every teaching question works in the game and earns its own finding.
for (const [name, k] of Object.entries({ CHEST, HEAD, CLOT, FEVER })) for (const i of scoreInfo(k, []).list) { const iv = makeInterview(k); iv.ask(i.question); is(`${name}: "${i.question}" brings out ${i.id}`, scoreInfo(k, iv.state.notes).list.find(x => x.id === i.id).got, true); is(`${i.id} has an answer`, /\w/.test(answerTo(k, i.question)), true); }
const every = k => Object.values(k.rubric).flatMap(s => Object.entries(s)), asks = (k, ...ids) => ids.flatMap(i => Object.values(k.rubric[i]).map(r => r[1]));
for (const [name, k] of Object.entries({ CHEST, CLOT, FEVER })) is(`${name}: a full history earns 60`, info(k, ...every(k).map(([, r]) => r[1])), 60);
// The whole history, not only the symptoms
const part = (k, id, qs = asks(k, id)) => { const iv = makeInterview(k); qs.forEach(q => iv.ask(q)); return scoreInfo(k, iv.state.notes).sections.find(s => s.id === id); };
for (const id of Object.keys(CHEST.rubric)) { const s = part(CHEST, id); is(`asking about ${id} earns all of it`, [s.max > 0, Math.abs(s.points - s.max) < 1e-9], [true, true]); }
is('symptoms alone are not enough', info(CHEST, ...asks(CHEST, 'pc', 'hpi', 'assoc')) < 40, true); is('each section adds to the total', ['pmh', 'psh', 'drugs', 'allergy', 'family', 'social', 'func', 'ros'].every(id => info(CHEST, ...asks(CHEST, id)) >= 1), true);
is('weights differ by case', [part(CLOT, 'psh', []).max > 8, part(FEVER, 'psh', []).max < 4], [true, true]); is('sections that do not matter are left out', [scoreInfo(CHEST, []).unused.map(s => s.id), scoreInfo(CLOT, []).sections.some(s => s.id === 'obs'), scoreInfo(FEVER, []).sections.some(s => s.id === 'vaccines')], [['obs', 'vaccines'], true, true]);
is('a noted but irrelevant answer earns nothing', info(CLOT, 'What do you eat?'), 0); is('a clue outranks a detail', Math.max(...scoreInfo(CHEST, []).list.filter(i => i.level === 'low').map(i => i.points)) < Math.min(...scoreInfo(CHEST, []).list.filter(i => i.level === 'essential').map(i => i.points)), true);
{ const l = every(CHEST).flatMap(([, r]) => r[2]); is('no entry is paid twice', l.filter((x, i) => l.indexOf(x) !== i), []); is('no id is used twice', new Set(every(CHEST).map(e => e[0])).size, every(CHEST).length); }
{ const list = scoreInfo(CHEST, []).list, ids = new Set(list.map(i => i.id)), labels = new Set(CHEST.record.map(r => r[3])); is('every finding has a name', list.filter(i => !i.label).map(i => i.id), []); is('proofs exist', every(CHEST).flatMap(([, r]) => r[2]).filter(l => !labels.has(l)), []);
  is('important points explain why', list.filter(i => i.level !== 'low' && !i.why).map(i => i.id), []); is('support is scored', CHEST.dx.support.filter(i => !ids.has(i)), []); }

// Questions about every section reach the right answer, and never contradict the case.
for (const [q, id] of Object.entries({ 'Any hereditary conditions in your family?': 'family', 'Does cancer run in your family?': 'famother', 'What happens when you take penicillin?': 'allergy', 'Any drug or food allergies?': 'allergy', 'Do you have any food allergies?': 'allergyother', 'Any significant infections?': 'fever', 'Any other chronic illness?': 'pmh', 'Did you have rheumatic fever as a child?': 'childhood',
  'Why did you have surgery?': 'surgerywhy', 'Any problems with anaesthesia?': 'surgeryhow', 'Have you recently stopped any medications?': 'medchange', 'Have you stopped taking your medication?': 'adherence', 'Can you walk normally?': 'adl', 'Can you dress yourself?': 'adl', 'Are you exposed to chemicals at work?': 'exposure', 'Any recent changes in your pain?': 'pattern', 'How are your bowels?': 'gi', 'Any joint pain?': 'knee' })) is(q, makeInterview(CHEST).ask(q).topics, [id]);

// Names
for (const [text, id] of Object.entries({ 'heart attack': 'mi', NSTEMI: 'nstemi', 'Non-ST elevation MI': 'nstemi', 'unstable angina': 'unstable-angina', 'Acute Coronary Syndrome': 'acs', 'inferior STEMI': 'stemi', GORD: 'gerd', 'acid reflux': 'gerd', "crohn's": 'crohns', "Crohn's disease": 'crohns', 'acute appendicitis': 'appendicitis', appendisitis: 'appendicitis', 'pulmonary embolisum': 'pe', 'probable PE': 'pe', 'blood clot in the lung': 'pe', hyperthyroidism: 'hyperthyroidism', hypothyroidism: 'hypothyroidism', hyperthyroidsm: 'hyperthyroidism', 'aortic disection': 'aortic-dissection', 'brain aneurysm': 'sah', 'panic attack': 'panic', banana: null, '': null, x: null })) is(`"${text}"`, recognize(text), id);
is('every name leads back to itself', DIAGNOSES.filter(d => recognize(d.name) !== d.id).map(d => d.name), []); is('ids are unique', new Set(DIAGNOSES.map(d => d.id)).size, DIAGNOSES.length);
{ const owner = {}; for (const d of DIAGNOSES) for (const a of d.also) (owner[a] ||= []).push(d.id); is('no name has two meanings', Object.entries(owner).filter(([, v]) => v.length > 1), []); }
for (const k of [CHEST, BELLY, HEAD, CLOT, FEVER]) is('case diagnoses are in the list', [k.dx.correct, ...(k.dx.accept || []), ...k.dx.others.map(o => o[0])].filter(i => !DIAGNOSES.some(d => d.id === i)), []);

// Differential: [main 25, alternatives 10, ranking 5]
is('perfect', dx(CHEST, 'unstable angina', 'STEMI', 'pulmonary embolism', 'aortic dissection'), [25, 10, 5]); is('only the right one', dx(CHEST, 'heart attack'), [25, 0, 2]);
is('right one second', dx(CHEST, 'GERD', 'NSTEMI', 'PE'), [0, 10, 0]); is('nothing fits', dx(CHEST, 'migraine', 'gout', 'banana'), [0, 0, 0]); is('nothing typed', dx(CHEST, '', ' '), [0, 0, 0]);
is('same disease three times', dx(CHEST, 'ACS', 'unstable angina', 'NSTEMI'), [25, 0, 2]); is('implausible ahead of plausible', dx(CHEST, 'ACS', 'gout', 'PE'), [25, 3, 2]); is('plausible ahead of implausible', dx(CHEST, 'ACS', 'PE', 'gout'), [25, 3, 5]);
is('a sixth is ignored', scoreDiagnosis(CHEST, ['a', 'b', 'c', 'd', 'e', 'ACS']).picks.length, 5); is('belly, perfect', dx(BELLY, 'appendicitis', 'ovarian torsion', 'mesenteric adenitis', 'ectopic pregnancy'), [25, 9, 5]); is('belly, partly', dx(BELLY, 'Appendicitis', 'stomach flu'), [25, 2, 2]);
is('head, its own "enough"', dx(HEAD, 'subarachnoid haemorrhage', 'meningitis', 'migraine'), [25, 8, 5]); is('chest answer in the head case', dx(HEAD, 'ACS'), [0, 0, 0]);
console.log(bad, 'of', n, 'score checks wrong');
