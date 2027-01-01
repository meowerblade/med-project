// The clinical score: 60 points for information, 40 for the differential diagnosis. Only the case file decides what
// counts; neither the patient's wording nor Claude gives points.
//
// A case needs
//   marks    the lines of the mark sheet: id, label, why. Those with manner: true are feedback without points.
//   rubric   { essential, supporting, negative }, each { finding id: [points, question, proof, versus, label, why] }
//            What to score is decided by the illness, not by a list of history headings. Leave out whatever does not help
//            to reach this diagnosis or to rule out another one: it then earns nothing and costs nothing.
//            points      how much it helps in this case. They are scaled to add up to 60.
//            question    a question that brings it out
//            proof       History Log entries, any one of which shows that he said it. Pay for each entry in one place only.
//            versus      the diagnoses it helps to tell apart from the right one; each needs a line in dx.others
//            label, why  may be left out when a mark has the same id
//   dx       correct   the diagnosis            accept   ids that are just as right
//            why, support (mark ids)            enough   how many good alternatives earn full points (3)
//            others    [id, credit 0 to 1, likelihood (1 is most likely), why it is less likely, what tells them apart]
import { makeInterview } from './interview.js';
import { recognize, nameOf } from './diagnoses.js';

export const MAX = { info: 60, first: 25, others: 10, order: 5, dx: 40 };

export const GROUPS = { essential: 'Essential diagnostic clues', supporting: 'Supporting information', negative: 'Relevant negative findings' };

// What was found out. It reads the History Log, which holds only what the patient really said, each thing once.
export function scoreInfo(kase, notes) {
  const marks = kase.marks.flatMap(m => m.items), said = new Set(notes.filter(n => !n.unclear).map(n => n.label));
  const list = Object.keys(GROUPS).flatMap(group => Object.entries(kase.rubric[group] || {}).map(([id, [weight, question, proof, versus = [], label, why]]) => {
    const mark = marks.find(m => m.id === id);
    return { id, group, weight, question, versus, label: label || mark?.label, why: why || mark?.why, got: proof.some(p => said.has(p)) };
  }));
  const total = list.reduce((n, i) => n + i.weight, 0), sum = l => l.reduce((n, i) => n + i.points, 0);
  for (const i of list) i.points = i.weight / total * MAX.info;
  const groups = Object.entries(GROUPS).map(([id, title]) => { const mine = list.filter(i => i.group === id); return { id, title, points: sum(mine.filter(i => i.got)), max: sum(mine) }; }).filter(g => g.max);
  return { list, groups, points: Math.round(sum(list.filter(i => i.got))) };
}

// What the patient says to a question, from the case itself, so the feedback cannot drift away from the game.
export const answerTo = (kase, question) => makeInterview(kase).ask(question).say;

export function scoreDiagnosis(kase, typed) {
  const { correct, accept = [], others = [], enough = 3 } = kase.dx, right = new Set([correct, ...accept]), seen = new Set();
  const picks = typed.map(t => t.trim()).filter(Boolean).slice(0, 5).map((text, i) => {
    const id = recognize(text), key = right.has(id) ? correct : id, alt = others.find(o => o[0] === id);
    const kind = !id ? 'unknown' : seen.has(key) ? 'repeat' : right.has(id) ? (i ? 'late' : 'correct') : alt ? 'reasonable' : 'unrelated';
    if (id) seen.add(key);
    return { text, id, name: id ? nameOf(id) : text, kind, credit: kind === 'late' ? 1 : kind === 'reasonable' ? alt[1] : 0, likely: kind === 'late' ? 0 : alt?.[2] ?? 9, alt };
  });
  const first = picks[0]?.kind === 'correct' ? MAX.first : 0;
  const alternatives = Math.round(Math.min(1, picks.reduce((n, p) => n + p.credit, 0) / enough) * MAX.others);
  // Ranking: 2 for putting the right one first, 3 for the order of the rest. It counts pairs that are the right way round.
  const rest = picks.slice(1).filter(p => p.kind !== 'repeat'); let pairs = 0, good = 0;
  rest.forEach((a, i) => rest.slice(i + 1).forEach(b => { pairs++; if (a.credit && a.likely <= b.likely) good++; }));
  const order = first ? 2 + Math.round(pairs ? good / pairs * 3 : 0) : 0;
  return { picks, first, alternatives, order, points: first + alternatives + order };
}
