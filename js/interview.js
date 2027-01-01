// Understands typed questions and picks the patient's answer. No AI and no network: every answer comes from the case file.
import { makeRecord } from './record.js';
import { makeChat } from './chat.js';
const SHORT = [[/\bcan't\b/g, 'can not'], [/\bwon't\b/g, 'will not'], [/n't\b/g, ' not'], [/'re\b/g, ' are'], [/'ve\b/g, ' have'], [/'ll\b/g, ' will'], [/'d\b/g, ' would'], [/\bi'm\b/g, 'i am'], [/\b(it|that|what|where|who|how|when|there|he|she)'s\b/g, '$1 is'], [/\blet's\b/g, 'let us'],
  [/\b(dont|didnt|doesnt|havent|hasnt|isnt|wasnt|cant)\b/g, w => w.slice(0, -1).replace(/n$/, '') + ' not'], [/\bim\b/g, 'i am'], [/\b(whats|hows|wheres)\b/g, w => w.slice(0, -1) + ' is'], [/\bur\b/g, 'your'], [/\bu\b/g, 'you'], [/\br\b/g, 'are'], [/\bpls\b/g, 'please'], [/\bhx\b/g, 'history'], [/\bcannot\b/g, 'can not'], [/\bdr\.?\b/g, 'dr']];
export const tidy = s => {
  let t = ` ${s.toLowerCase().replace(/[’‘`]/g, "'")} `;
  for (const [a, b] of SHORT) t = t.replace(a, b);
  return t.replace(/[^a-z0-9 ]+/g, ' ').replace(/\s+/g, ' ').trim();
};

// One slip of the finger away: a letter missing, added, wrong, or two swapped.
function near(a, b) {
  if (Math.abs(a.length - b.length) > 1 || a[0] !== b[0]) return false;
  let i = 0; while (i < a.length && a[i] === b[i]) i++;
  const x = a.slice(i), y = b.slice(i);
  return x.slice(1) === y.slice(1) || x.slice(1) === y || x === y.slice(1) || (x[0] === y[1] && x[1] === y[0] && x.slice(2) === y.slice(2));
}
const WORDS = 'allergies allergic medications medication medicine medical history surgery surgeries smoke smoking cigarettes alcohol drink drinking recreational diabetes cholesterol pressure hypertension breath breathing shortness dizzy dizziness fainted fainting sweating sweaty nausea vomiting vomited palpitations radiate radiates spread spreads anywhere describe started symptoms family father mother parents worse better exercise exertion resting sitting worried concerns concerned heartburn swelling swollen fever cough coughing travel travelled injury occupation married supplements counter prescription severe scale chest pain discomfort duration episode episodes frequent often happened stomach appetite weight stroke kidney children question questions summarize cocaine viagra sexual pillows'.split(' ');
const KNOWN = new Set([...WORDS, ...'where there their here sweat sleep spread smoked weigh pains father farther stare stared stated stairs sitting setting hitting bitten better butter letter breathe breaths medicate waist worst worry stroked scales chess episode feather scare cheat'.split(' ')]);
const spell = t => t.split(' ').map(w => w.length < 5 || KNOWN.has(w) ? w : WORDS.find(k => k.length > 4 && near(w, k)) || w).join(' ');
// "what's you name" means "your name". Only before words that cannot follow "you", so "do you smoke" stays as it is.
const your = t => t.replace(/\b(you are|you|yor|yuor|yoru|youre|yours) (?=((full|first|last) )?(names?|age|date of birth|dob|birth ?da(y|te)|job|occupation|profession|wife|father|dad|mother|mom|parents|family|brothers?|sisters?|symptoms?|medications?|medicines?|appetite|diet|mood)\b)/g, 'your ');

const QUESTION = /\?|^(what|when|where|who|why|how|which|do|does|did|are|is|was|were|have|has|had|can|could|would|will|any|tell|describe|show|and|so)\b/;
const list = a => a.length < 3 ? a.join(' or ') : `${a.slice(0, -1).join(', ')}, or ${a.at(-1)}`;

export function makeInterview(kase, saved) {
  // Plain data, so it can be stored and restored.
  const s = saved || { log: [], times: {}, covered: [], jargon: [], missed: [], last: '', seconds: 0, notes: [] };
  s.notes ||= []; s.asides ||= []; // asides: everyday questions he has answered
  const rec = makeRecord(kase, tidy), hear = (topics, text, say, free) => rec.hear(s.notes, s.log.length, topics.map(k => k.id), spell(tidy(text)), say, free); // the History Log
  const chat = makeChat(kase, tidy), aside = note => { if (note) rec.deny(s.notes, s.log.length, ...note); };
  const cover = t => { for (const id of t.covers || [t.id]) if (!s.covered.includes(id)) s.covered.push(id); };

  // A greeting, with or without his name.
  const HELLO = new RegExp(`^(hi|hello|hey|good (morning|afternoon|evening))\\b( there| again)?( (mr|mister|mrs|missus|ms|miss|sir|ma am|madam|${(kase.sheet?.called || ['dan', 'daniel', 'brooks']).join('|')}))*\\s*`);

  // Which topics a question asks about, in the order they come up in it.
  function match(text) {
    const t = your(spell(tidy(text))); let hits = [];
    for (const k of kase.topics) {
      if (k.after && k.after !== s.last) continue;
      if (k.not?.test(t)) continue;
      const at = Math.min(...k.ask.map(r => { const m = r.exec(t); return m ? m.index : Infinity; }));
      if (at < Infinity) hits.push({ k, at });
    }
    const both = /\b(or|and)\b/.test(t); // "sweating with the chest pain?" is about sweating, "chest pain or sweating?" about both
    const beaten = new Set(hits.flatMap(h => [...(h.k.beats || []), ...(both ? [] : h.k.gives || [])])); hits = hits.filter(h => !beaten.has(h.k.id));
    const solo = hits.find(h => h.k.solo); if (solo) hits = [solo];
    if (hits.some(h => !h.k.soft)) hits = hits.filter(h => !h.k.soft || h.k.id === 'greet');
    return hits.sort((a, b) => a.at - b.at).map(h => h.k);
  }

  // An answer that Claude chose from the case file: same record, same marks.
  function record(text, a) {
    const topics = a.topics.map(id => kase.topics.find(k => k.id === id));
    for (const k of topics) { s.times[k.id] = (s.times[k.id] || 0) + 1; cover(k); }
    s.last = topics.findLast(k => k.group)?.group || s.last;
    const t = tidy(text), hard = Object.keys(kase.jargon).find(w => new RegExp(`\\b${w}\\b`).test(t));
    if (hard && !topics.length && !s.jargon.some(j => j[0] === hard)) s.jargon.push([hard, kase.jargon[hard]]);
    s.log.push([text.trim(), a.say]); hear(topics, text, a.say, true); if (!topics.length) aside(chat.denied(text, a.say));
    return { ...a, gesture: topics.find(k => k.gesture)?.gesture };
  }

  function ask(text) {
    const t = tidy(text), hard = Object.keys(kase.jargon).find(w => new RegExp(`\\b${w}\\b`).test(t));
    let say, mood = 'calm', gesture, topics = [], talk = null;
    if (hard) { say = `Sorry, doctor, what does "${hard}" mean?`; mood = 'uneasy'; if (!s.jargon.some(j => j[0] === hard)) s.jargon.push([hard, kase.jargon[hard]]); }
    else {
      // Everyday and silly questions. A greeting in front of one is answered too.
      const plain = your(t), hello = plain.replace(HELLO, ''), greeted = hello && hello !== plain;
      talk = chat.first(greeted ? hello : plain, text);
      if (talk?.part && kase.person?.late && match(text).length) talk = null; // a topic knows more about his hands than small talk does
      if (!talk) {
        topics = match(text).slice(0, 5); if (topics[0]?.id === 'greet' && (topics.length > 1 || (greeted && QUESTION.test(hello)))) topics.shift();
        if (!topics.length) talk = chat.rest(greeted ? hello : plain, text);
      }
      if (talk) {
        ({ say, mood } = talk); if (talk.lost) s.missed.push(text.trim());
        else if (QUESTION.test(hello) && s.asides.includes(hello)) say = chat.again(hello) + say; else s.asides.push(hello);
        if (greeted) say = `Hello. ${say}`;
      } else {
        const nos = topics.filter(k => k.no), one = nos.length > 1 ? nos : [], parts = [];
        for (const k of topics) {
          const n = s.times[k.id] || 0; s.times[k.id] = n + 1; cover(k);
          if (one.includes(k)) { if (k === one[0]) parts.push(`No ${list(one.map(o => o.no))}.`); continue; }
          const line = Array.isArray(k.say) ? k.say[Math.min(n, k.say.length - 1)] : k.say; if (!parts.includes(line)) parts.push(line);
        }
        say = parts.join(' ');
        mood = topics.find(k => k.mood)?.mood || 'calm'; gesture = topics.find(k => k.gesture)?.gesture;
        s.last = topics.findLast(k => k.group)?.group || s.last;
      }
    }
    s.log.push([text.trim(), say]); hear(topics, text, say, false); aside(talk?.note);
    return { say, mood, gesture, topics: topics.map(k => k.id) };
  }
  function result() {
    const all = kase.marks.flatMap(m => m.items), got = i => s.covered.includes(i.id), keys = all.filter(i => i.key);
    return { got, keys: keys.length, keysGot: keys.filter(got).length, all: all.length, allGot: all.filter(got).length, missedKeys: keys.filter(i => !got(i)) };
  }
  return { state: s, ask, record, match, result, rec };
}
