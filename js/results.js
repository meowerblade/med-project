// The two screens after the consultation: the ranked differential diagnosis, then the score and what to learn from it.
import { DIAGNOSES, recognize, nameOf } from './diagnoses.js';
import { MAX, IMPORTANCE, scoreInfo, scoreDiagnosis, answerTo } from './score.js';

const el = (tag, text, cls) => { const e = document.createElement(tag); if (text) e.textContent = text; if (cls) e.className = cls; return e; };
const add = (parent, ...kids) => { parent.append(...kids); return parent; };
const mark = (sign, text, cls) => add(el('li', '', cls), el('b', sign), text);
const fold = (title, ...kids) => add(el('details'), el('summary', title), ...kids);

// `picks` is five typed diagnoses, kept in the visit's state so going back loses nothing.
export function diagnosisForm(iv, picks, { back, submit }) {
  const m = el('main'), form = el('form', '', 'dx'), names = el('datalist'), go = el('button', 'Submit and see your score'), again = el('button', 'Go back and keep asking', 'alt'), notes = [];
  names.id = 'dxnames'; for (const d of DIAGNOSES) { const o = el('option'); o.value = d.name; names.append(o); }
  const check = () => {
    const ids = picks.map(recognize);
    notes.forEach((n, i) => {
      const id = ids[i], twice = id && ids.indexOf(id) < i;
      n.textContent = !picks[i].trim() ? '' : !id ? 'Not recognized. Pick one from the list or try another name.' : twice ? 'You already have this one.' : nameOf(id).toLowerCase() === picks[i].trim().toLowerCase() ? '' : `Understood as: ${nameOf(id)}`;
      n.className = picks[i].trim() && (!id || twice) ? 'warn' : '';
    });
    go.disabled = !picks.some(p => p.trim());
  };
  for (let i = 0; i < 5; i++) {
    const row = el('label'), box = el('input'), note = el('small');
    box.value = picks[i]; box.setAttribute('list', 'dxnames'); box.autocomplete = 'off'; box.maxLength = 100; box.placeholder = i ? 'Optional' : 'Your main diagnosis';
    box.oninput = () => { picks[i] = box.value; check(); }; notes.push(note);
    form.append(add(row, el('span', i ? `${i + 1}.` : '1. Most likely'), box, note));
  }
  again.type = 'button'; again.onclick = back; form.onsubmit = e => { e.preventDefault(); if (!go.disabled) submit(); };
  form.append(names, add(el('div', '', 'row'), again, go));
  add(m, el('h1', 'Your differential diagnosis'), el('p', 'Name up to five possible diagnoses, the most likely first. Use any common name. You cannot ask more questions after you submit.'), form);
  const known = iv.rec.form.map(s => [s.title, iv.state.notes.filter(n => n.place.startsWith(`${s.id}.`))]).filter(([, n]) => n.length);
  const list = el('dl'); for (const [title, n] of known) list.append(el('dt', title), ...n.map(x => el('dd', `${{ '-': 'No: ', '?': 'Uncertain: ' }[x.sign] || ''}${[x.label, x.details.join('; ')].filter(Boolean).join(': ')}`)));
  m.append(fold('Look back at your History Log', known.length ? list : el('p', 'You have not collected any information yet.')));
  check(); return m;
}

const VERDICT = {
  correct: ['✓', 'The right diagnosis, in first place.'], late: ['✓', 'The right diagnosis, but it should be first.'], reasonable: ['✓', 'A reasonable alternative.'],
  unrelated: ['✗', 'Does not fit this history.'], unknown: ['–', 'Not recognized, so it earned nothing.'], repeat: ['–', 'Counted once already.'],
};

export function results(kase, iv, picks, again) {
  const s = iv.state, { dx, lesson } = kase, info = scoreInfo(kase, s.notes), d = scoreDiagnosis(kase, picks), m = el('main');
  const levels = Object.keys(IMPORTANCE), got = info.list.filter(i => i.got), missed = info.list.filter(i => !i.got).sort((a, b) => levels.indexOf(a.level) - levels.indexOf(b.level)), pts = i => `${i.points.toFixed(1)} points`;
  const one = n => +n.toFixed(1), bar = (name, n, max) => { const b = el('progress'); b.max = max; b.value = n; b.setAttribute('aria-label', name); return add(el('div', '', 'bar'), el('span', name), b, el('strong', `${one(n)}/${one(max)}`)); };
  const n = s.log.length, min = Math.floor(s.seconds / 60);

  add(m, el('h1', `Overall score: ${info.points + d.points}/100`), bar('Clinical Information Extraction', info.points, MAX.info), bar('Differential Diagnosis', d.points, MAX.dx),
    el('p', `${n} question${n === 1 ? '' : 's'} or statement${n === 1 ? '' : 's'} in ${min < 1 ? 'under a minute' : `${min} minute${min === 1 ? '' : 's'}`}. Draft case: the medicine is waiting for a doctor's approval.`));

  // ---------- the diagnosis ----------
  const support = el('ul'); for (const i of info.list.filter(i => dx.support.includes(i.id))) support.append(mark(i.got ? '✓' : '✗', i.label + (i.got ? '' : ' (you did not find this)'), i.got ? 'got' : 'no'));
  add(m, el('h2', `The diagnosis: ${nameOf(dx.correct)}`), el('p', dx.why), el('h3', 'What supports it'), support);
  if (lesson) add(m, el('h3', lesson.title), el('p', lesson.text));

  const mine = el('ul'); for (const p of d.picks) { const [sign, text] = VERDICT[p.kind]; mine.append(add(mark(sign, `${p.name}: ${text}`, { correct: 'got', late: 'got', reasonable: 'got', unrelated: 'key' }[p.kind] || 'no'), ...(p.alt ? [el('small', p.alt[3])] : []))); }
  add(m, el('h2', 'Your differential'), mine, el('p', `Main diagnosis ${d.first}/${MAX.first} · Alternatives ${d.alternatives}/${MAX.others} · Ranking ${d.order}/${MAX.order}`));
  if (!d.first) m.append(el('p', 'Ranking points are only given when the main diagnosis is right.')); else if (d.picks.length < 3) m.append(el('p', 'List at least two alternatives, in order, to earn all the ranking points.'));
  const others = el('dl', '', 'versus'); for (const [id, credit, , less, tell] of dx.others) if (credit >= 0.8 || d.picks.some(p => p.id === id)) add(others, el('dt', nameOf(id)), el('dd', less), add(el('dd'), el('em', 'What tells them apart: '), tell));
  add(m, el('h2', 'Why the alternatives are less likely'), others);

  // ---------- the information ----------
  add(m, el('h2', 'Your history, section by section'), el('p', 'Each section is worth what it matters in this case.'), ...info.sections.map(s => bar(s.title, s.points, s.max)));
  if (info.unused.length) m.append(el('p', `Not scored in this case: ${info.unused.map(s => s.title).join(', ')}.`));
  const teach = el('ul'); for (const i of missed.filter(i => i.level !== 'low')) teach.append(add(mark('✗', `${i.label} (${pts(i)})`, 'key'), el('small', `${IMPORTANCE[i.level].name} · ${i.section}`), el('small', `You could have asked: “${i.question}”`), el('small', `The patient would have said: “${answerTo(kase, i.question)}”`), el('small', `Why it matters: ${i.why}`)));
  add(m, el('h2', 'Important information you missed'), teach.childElementCount ? teach : el('p', 'Nothing. You found every important point.'));
  const minor = el('ul'); for (const i of missed.filter(i => i.level === 'low')) minor.append(add(mark('–', `${i.label} (${pts(i)})`, 'no'), el('small', `${i.section}. You could have asked: “${i.question}”`)));
  if (minor.childElementCount) m.append(fold(`Low-priority points you missed (${minor.childElementCount})`, minor));
  const found = el('div', '', 'cols'); for (const s of info.sections) { const mine = got.filter(i => i.section === s.title), u = el('ul'); for (const i of mine) u.append(mark('✓', `${i.label} (${pts(i)})`, 'got')); if (mine.length) found.append(add(el('section'), el('h3', s.title), u)); }
  add(m, el('h2', 'Information you obtained'), got.length ? found : el('p', 'You did not obtain any of the scored information.'));

  // ---------- feedback without points ----------
  if (s.jargon.length) { const u = el('ul'); for (const [w, plain] of s.jargon) u.append(el('li', `"${w}": say "${plain}" instead`)); add(m, el('h2', 'Words the patient did not understand'), u); }
  const cols = el('div', '', 'cols');
  for (const part of kase.marks) {
    const items = part.items.filter(i => i.manner); if (!items.length) continue;
    const u = el('ul'); for (const i of items) { const yes = s.covered.includes(i.id); u.append(add(mark(yes ? '✓' : '–', `${yes ? '' : 'Not done: '}${i.label}`, yes ? 'got' : 'no'), ...(!yes && i.why ? [el('small', i.why)] : []))); }
    cols.append(add(el('section'), el('h3', part.title), u));
  }
  if (cols.childElementCount) add(m, el('h2', 'Manner'), el('p', 'Good practice, but not part of the score.'), cols);
  if (s.missed.length) {
    const u = el('ul'), b = el('button', 'Copy these questions', 'alt'); for (const q of s.missed) u.append(el('li', q));
    b.onclick = async () => { try { await navigator.clipboard.writeText(s.missed.join('\n')); b.textContent = 'Copied'; } catch { b.textContent = 'Select the list and copy it'; } };
    add(m, el('h2', 'Questions the patient could not follow'), el('p', 'These are gaps in the game, not in your history. Send them to Claude and the patient will learn them.'), u, add(el('div', '', 'row'), b));
  }
  if (n) { const dl = el('dl'); for (const [q, a] of s.log) dl.append(el('dt', q), el('dd', a)); m.append(fold('Read the conversation', dl)); }
  if (lesson?.sources) { const src = el('p', 'Sources: '); lesson.sources.forEach(([name, url], i) => { const a = el('a', name); a.href = url; a.target = '_blank'; a.rel = 'noopener'; src.append(i ? ', ' : '', a); }); add(m, el('h2', 'Medical basis'), add(src, '.')); }
  const b = el('button', 'Start again'); b.onclick = again; m.append(add(el('div', '', 'row'), b));
  return m;
}
