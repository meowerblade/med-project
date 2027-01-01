// Turns one short case into a full case file, in exactly the form of chest-pain.js. So the conversation, the History Log,
// the score and the results treat every patient alike.
//
// One short case
//   id, name, age, sex ('m'/'f'), job, home (marital status), reason (shown on the start screen: never the diagnosis)
//   teller   someone else answers: { name, rel: 'father', alone: true if the patient is not there }          knows   hard words this patient does know
//   scene    what the doctor sees at the start, if the patient is not simply sitting across the desk
//   main     ids in library.js of the symptom he came with          life    { from, hobby, food, pet, lives }
//   t        { topic id: [answer, ...log entries] }. A topic left out gets the library's answer, mostly "No, no ...".
//            An entry is "+Label: detail". + has it, - denies it, ? unsure, nothing plain information.
//            The label may be left out ("+: on the stairs"). "@family.cardio" puts it elsewhere in the log.
//   score    { essential, supporting, negative }, each { topic id: [points, why, 'diagnoses it tells apart'] }
//   dx, accept, why, other    other: 'id credit likelihood: what does not fit here'; the rest comes from DIFF in library.js
//   lesson, check (what a doctor should still confirm), src (links)
import { tidy } from '../interview.js';
import { jargon } from './chest-pain.js';
import { vitalsOf } from './vitals.js';
import { LIB, DIFF, MANNERS } from './library.js';

const DULL = new Set('a an and are as at be but by for from had has have he her him his i in is it its me my no not of on or she so that the their them then there they this to up was we were when with would you your just like all about yes do does did any been if can too very'.split(' '));
const keys = s => [...new Set(tidy(s).split(' ').filter(w => w.length > 1 && !DULL.has(w)))];
const hash = s => { let h = 7; for (const c of s) h = (h * 31 + c.charCodeAt(0)) >>> 0; return h; };
const NONPAIN = [['character', 'What it is like'], ['onset', 'Onset'], ['timing', 'Timing'], ['worse', 'Brought on or made worse by'], ['better', 'Relieving factors'], ['associated', 'Associated symptoms'], ['severity', 'Severity']];
// A question about the patient, put to a parent or witness.
const third = (q, he) => { const [s, o, p] = he ? ['he', 'him', 'his'] : ['she', 'her', 'her']; return q.replace(/\bDo you\b/g, `Does ${s}`).replace(/\bdo you\b/g, `does ${s}`).replace(/\bHave you\b/g, `Has ${s}`).replace(/\bhave you\b/g, `has ${s}`).replace(/\b(A|a)re you\b/g, (_, a) => `${a === 'A' ? 'I' : 'i'}s ${s}`).replace(/\bwere you\b/g, `was ${s}`).replace(/\byou are\b/g, `${s} is`).replace(/\byour\b/g, p).replace(/\b(wake|to) you\b/g, `$1 ${o}`).replace(/\byou\b/g, s); };

// "+Left arm: sometimes@place|pattern" and the words that prove he said it.
function entry(text, topic, say) {
  const m = /^([+\-?]?)([^:@|]*)(?:: ?([^@|]*))?(?:@([\w. ]+))?(?:\|(.*))?$/.exec(text), [, sign, name, detail = '', place, pattern] = m, L = LIB[topic];
  const label = name.trim() || (sign === '-' ? L.neg : L.pos); if (!label) throw new Error(`No label for "${text}" in ${topic}`);
  const said = new Set(keys(say)), mine = keys(`${label} ${detail}`).filter(w => said.has(w)), need = mine.length ? mine : [...said], share = mine.length ? 0.5 : 0.4;
  const proof = pattern ? new RegExp(pattern) : { test: a => { const w = new Set(a.split(' ')); return need.filter(k => w.has(k)).length >= need.length * share; } };
  return [topic, place || (sign === '-' && L.negAt) || L.at || 'hpi.other', sign, label, detail.trim(), proof, { q: sign === '-' }];
}

export function makeCase(c) {
  const he = c.sex === 'm', they = !!c.teller, [title, ...rest] = c.name.split(' '), full = rest.join(' '), last = rest.at(-1), first = rest[0];
  const main = [].concat(c.main || []), now = new Date(), h = hash(c.name), birth = new Date(now.getFullYear() - c.age, now.getMonth(), now.getDate() - 20 - h % 320); // his birthday is never in the next weeks, so the age stays right
  const day = birth.toLocaleDateString('en-US', { month: 'long', day: 'numeric' }), year = birth.getFullYear(), S = he ? 'He' : 'She', P = he ? 'His' : 'Her';
  const own = { ...c.t };
  own.name ||= [they ? `I'm ${c.teller.name}. ${S}'s my ${c.teller.of || (he ? 'son' : 'daughter')}, ${full}.` : `${full}.`];
  own.dob ||= [they ? `${S}'s ${c.age}. ${P} birthday is ${day}, ${year}.` : `${day}, ${year}. I'm ${c.age}.`];
  own.job ||= [they ? `${S}'s ${/^[aeiou]/i.test(c.job) ? 'an' : 'a'} ${c.job.toLowerCase()}.` : `${c.job}.`, `${c.job}`];
  own.pregnant ||= [he ? (they ? 'No, doctor.' : 'No, doctor. That would surprise everybody.') : c.age < 13 ? "No, she hasn't started her periods." : c.age > 54 ? 'No, I went through menopause years ago.' : "No, I'm not pregnant. My periods are regular."];
  if (they) { own.howru ||= [`I'm worried about ${he ? 'him' : 'her'}, doctor.`]; own.concerns ||= ["I don't know what this is, and that scares me."]; own.expect ||= [`I want to know what is wrong with ${he ? 'him' : 'her'}.`]; }
  own.home ||= [c.life?.lives || `I'm ${c.home.toLowerCase()}.`, c.home || 'Family'];
  for (const id of Object.keys(own)) if (!LIB[id]) throw new Error(`${c.id}: no topic called ${id}`);
  const lib = LIB;

  // ---------- topics ----------
  const painful = main.find(id => ['chestpain', 'bellypain', 'tearing', 'headache', 'joints'].includes(id));
  const kind = k => Object.keys(lib).filter(id => lib[id].kind === k), it = kind('it'), rows = [], topics = [];
  for (const [id, L] of Object.entries(lib)) {
    if (id === 'pain' && painful && !own.pain) continue;
    const ask = id === painful && !own.pain ? [...L.ask, ...lib.pain.ask] : L.ask;
    const from = own[id] ? id : L.copy ? (own[L.copy] ? L.copy : null) : main.includes(id) ? null : (L.fall || []).find(f => f[0] === '+' ? own[f.slice(1)]?.[1]?.[0] === '+' : own[f])?.replace('+', '');
    let say, no;
    if (from) { say = own[from][0]; for (const e of own[from].slice(1)) rows.push(Object.assign(entry(e, from, [].concat(say).join(' ')), { 0: id })); }
    else if (main.includes(id)) { say = "Yes, that's why I came in."; if (they) say = `Yes, that's why I brought ${he ? 'him' : 'her'} in.`; rows.push([id, L.at, '+', L.pos, '', { test: () => true }, {}]); }
    else if (L.copy) { const o = lib[L.copy]; say = (they && o.they) || o.say || `No, no ${o.no}.`; }
    else {
      no = (they && L.they && L.no) ? L.they : L.no;
      say = L.say ? (they && L.they) || L.say : no ? `No, no ${no}.` : null; if (they && L.say && L.they) no = undefined;
      if (L.say && !L.no) no = undefined;
      if (say && L.neg && !L.quiet) rows.push([id, L.negAt || L.at, '-', L.neg, '', { test: () => true }, { extra: true }]);
    }
    if (say == null) { if (['talk', 'it'].includes(L.kind)) throw new Error(`${c.id}: ${id} needs an answer`); say = "I couldn't tell you, doctor."; }
    // Which topics give way: a named symptom, illness or habit beats "when did it start?", and that beats the main symptom itself.
    const isMain = main.includes(id), beats = new Set(L.beats || []), gives = L.kind === 'sym' && !isMain ? main.filter(m => !beats.has(m)) : [];
    if (['it', 'past', 'soc', 'fam'].includes(L.kind) && !isMain) for (const m of main) beats.add(m);
    if (['sym', 'past', 'soc', 'fam'].includes(L.kind) && !isMain) for (const g of it) if (!lib[g].beats?.includes(id)) beats.add(g);
    if (L.kind === 'fam') for (const k of ['sym', 'past', 'soc']) for (const x of kind(k)) beats.add(x);
    if (isMain) for (const b of it) beats.delete(b);
    beats.delete(id);
    topics.push({ id, ask, say, covers: L.covers || [], ...(L.not && { not: L.not }), ...(no && { no }), ...(L.after && { after: L.after }), group: L.group || (L.kind === 'it' ? 'it' : undefined), beats: [...beats], ...(gives.length && { gives }), ...(L.solo && { solo: true }), ...(L.soft && { soft: true }), ...(L.mood && { mood: L.mood }), ...(L.gesture && painful === 'chestpain' && !they && { gesture: 'chest' }) });
  }
  // The proof of a library denial is his "no", so it only counts when he says it.
  for (const r of rows) if (r[2] === '-' && r[6].extra) { const t = topics.find(t => t.id === r[0]), need = keys(`${[].concat(t.say).join(' ')}`); r[5] = { test: a => /\b(no|not|never|nothing|nobody|none|healthy)\b/.test(a) || need.some(k => a.split(' ').includes(k)) }; }

  // ---------- the score ----------
  const name = e => { const m = /^([+\-?]?)([^:@|]*)(?:: ?([^@|]*))?/.exec(e[1]); return [m[1], m[2].trim() || (m[1] === '-' ? LIB[e[0]].neg : LIB[e[0]].pos), (m[3] || '').trim()]; };
  const rubric = {}, labelOf = id => (own[id] ? own[id].slice(1).map(x => name([id, x])) : main.includes(id) ? [['+', LIB[id].pos, '']] : [['-', LIB[id].neg, '']]);
  for (const [group, list] of Object.entries(c.score)) {
    rubric[group] = {};
    for (const [id, [points, why, versus = '', question]] of Object.entries(list)) {
      const facts = labelOf(id), q = question || LIB[id].q;
      rubric[group][id] = [points, they ? third(q, he) : q, [...new Set(facts.map(f => f[1]))], versus.split(' ').filter(Boolean), facts.map(([s, l, d]) => `${s === '-' ? 'No: ' : ''}${l}${d ? `, ${d}` : ''}`).join('; '), why];
    }
  }
  const others = c.other.map(o => { const [, id, credit, likely, tail] = /^(\S+) ([\d.]+) (\d): (.+)$/.exec(o); if (!DIFF[id]) throw new Error(`${c.id}: no DIFF for ${id}`); return [id, +credit, +likely, `${DIFF[id][0]} ${tail}`, DIFF[id][1]]; });

  // ---------- the person ----------
  const L = c.life || {}, life = [[/hobb(y|ies)|free time|spare time|for fun|^(?!.*(drink|alcohol|beer)).*\bdo .{0,15}weekends?\b/, L.hobby], [/favou?rite (food|meal|dish|thing to eat)/, L.food], [/^(?!.*\b(my|in(side)? your|died|are you|scared|afraid|allerg\w*)\b).*\b(pets?|dogs?|cats?(?! scan)|puppy|kitten)\b/, L.pet || 'No pets, no.'],
    ...(own.grewup ? [] : [[/where (were|was) you (born|raised)|where (are|do) you (come )?from|(grow|grew) up|home ?town/, L.from]]), [/how did you (get|come) here|did you (walk|drive) here|who (came|is) (here )?with you|(come|here) alone/, L.came || 'I got a ride.']].filter(x => x[1]);
  const parts = Object.keys(own).concat(main).map(id => LIB[id]?.part).filter(Boolean), list = `${first} ${last} ${they ? c.teller.name : ''}`.toLowerCase().split(/\s+/).filter(Boolean);
  const who = they ? c.teller.name.split(' ') : null, kid = they && c.age < 16 && `${first} is here with ${c.teller.rel}.`; // a child simply came with a parent: no need for the parent's name
  return {
    id: c.id,
    sheet: { name: c.name, short: kid ? first : they ? `${c.teller.title || 'Mr.'} ${who.at(-1)}` : `${title} ${last}`, age: c.age, sex: c.age < 16 ? (he ? 'boy' : 'girl') : he ? 'man' : 'woman', reason: c.reason, called: list, ...(c.scene && { scene: c.scene }), ...(they && !c.teller.alone && { scene: kid || `${first} is sitting across from you, with ${who.join(' ')} standing beside ${he ? 'him' : 'her'}.` }), voice: they ? c.teller.sex || 'm' : c.sex,
      personal: [['Full name', full], ['Age', `${c.age}`], ['Sex', he ? 'Male' : 'Female'], ['Occupation', c.job], ...(c.age > 15 ? [['Marital status', c.home]] : []), ...(they ? [['Speaking with', kid ? c.teller.rel[0].toUpperCase() + c.teller.rel.slice(1) : `${c.teller.name}, ${c.teller.rel}`]] : [])],
      vitals: vitalsOf(c.id),
      task: `${kid ? `${kid} ` : they ? `You are speaking with ${c.teller.name}, ${c.teller.rel}. ` : ''}Take a full history. There is no time limit. Submit your differential diagnosis whenever you are ready.` },
    person: { manner: c.manner || 'friendly', about: c.about || 'An ordinary person who answers in short everyday sentences.', life, unknown: L.unknown ? [L.unknown] : undefined, body: they ? (he ? 'his' : 'her') : 'my', late: true, ...(parts.length && { own: new RegExp(`\\b(${parts.join('|')})\\b`) }) },
    jargon: Object.fromEntries(Object.entries(jargon).filter(([w]) => !(c.knows || []).includes(w))),
    topics, record: rows, marks: MANNERS, rubric, ...(!own.site && { hpi: NONPAIN }),
    ...(they && { informant: `${c.teller.name}, ${c.teller.rel}` }),
    dx: { correct: c.dx, accept: c.accept || [], enough: 3, why: c.why, support: [...Object.keys(c.score.essential), ...(c.support || [])], others },
    lesson: { title: 'What this history adds up to', text: c.lesson + (c.check ? ` Still to be confirmed by a doctor: ${c.check}` : ''), sources: (c.src || []).map(u => [/merck/i.test(u) ? 'Merck Manual' : /NBK/.test(u) ? 'StatPearls (NCBI)' : /pmc/.test(u) ? 'Article on PubMed Central' : /cleveland/.test(u) ? 'Cleveland Clinic' : /medline/.test(u) ? 'MedlinePlus' : /aafp/.test(u) ? 'American Family Physician' : 'Source', u]) },
  };
}
