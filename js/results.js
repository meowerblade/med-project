// The ranked differential diagnosis with its confirmation, then the score and what to learn from it.
import { DIAGNOSES, recognize, nameOf } from './diagnoses.js';
import { MAX, IMPORTANCE, scoreInfo, scoreDiagnosis, answerTo } from './score.js';

const el = (tag, text, cls) => { const e = document.createElement(tag); if (text) e.textContent = text; if (cls) e.className = cls; return e; };
const add = (parent, ...kids) => { parent.append(...kids); return parent; };
const mark = (sign, text, cls) => add(el('li', '', cls), el('b', sign), text);
const fold = (title, ...kids) => add(el('details'), el('summary', title), ...kids);

// `picks` is five typed diagnoses, kept in the visit's state so going back loses nothing. Nothing here may hint at the answer.
export function diagnosisForm(iv, picks, { back, submit }) {
  const m = el('main'), form = el('form', '', 'dx'), names = el('datalist'), go = el('button', 'Review and submit'), again = el('button', 'Return to consultation', 'alt'), rows = [];
  names.id = 'dxnames'; for (const d of DIAGNOSES) { const o = el('option'); o.value = d.name; names.append(o); }
  const typed = i => picks[i].trim(), problem = i => { const ids = picks.map(recognize); return !typed(i) ? '' : !ids[i] ? 'unknown' : ids.indexOf(ids[i]) < i ? 'repeat' : ''; };
  const check = () => {
    rows.forEach(({ box, note, up, down, out }, i) => {
      const id = recognize(picks[i]), p = problem(i); if (box.value !== picks[i]) box.value = picks[i];
      note.textContent = p === 'unknown' ? 'Not recognized. Pick one from the list or try another name.' : p === 'repeat' ? 'You already have this one.' : !id || nameOf(id).toLowerCase() === typed(i).toLowerCase() ? '' : `Understood as: ${nameOf(id)}`;
      note.className = p ? 'warn' : ''; up.disabled = !i || !typed(i); down.disabled = !typed(i) || !picks[i + 1]?.trim(); out.disabled = !picks[i];
    });
    go.disabled = !picks.some(p => p.trim());
  };
  const tool = (sign, name, act) => { const b = el('button', sign, 'alt'); b.type = 'button'; b.title = name; b.setAttribute('aria-label', name); b.onclick = act; return b; };
  const swap = (i, j, which) => { [picks[i], picks[j]] = [picks[j], picks[i]]; check(); const r = rows[j]; (r[which].disabled ? r.box : r[which]).focus(); };
  for (let i = 0; i < 5; i++) {
    const box = el('input'), note = el('small'), n = i + 1;
    box.id = `dx${n}`; box.setAttribute('list', 'dxnames'); box.autocomplete = 'off'; box.maxLength = 100; box.placeholder = i ? 'Optional' : 'Your main diagnosis';
    box.oninput = () => { picks[i] = box.value; check(); };
    const up = tool('↑', `Move number ${n} up`, () => swap(i, i - 1, 'up')), down = tool('↓', `Move number ${n} down`, () => swap(i, i + 1, 'down')), out = tool('✕', `Remove number ${n}`, () => { picks.splice(i, 1); picks.push(''); check(); box.focus(); });
    const label = el('label', i ? `${n}.` : '1. Most likely'); label.htmlFor = box.id;
    rows.push({ box, note, up, down, out }); form.append(add(el('div', '', 'pick'), label, box, add(el('div', '', 'tools'), up, down, out), note));
  }
  const ask = confirmation(picks, problem, back, submit);
  again.type = 'button'; again.onclick = back; form.onsubmit = e => { e.preventDefault(); if (!go.disabled) ask.open(); };
  form.append(names, add(el('div', '', 'row'), again, go));
  add(m, el('h1', 'Your differential diagnosis'), el('p', 'Name up to five possible diagnoses, from most to least likely. One is enough. Use any common name, and the arrows to change the order. Nothing is final yet: you can still go back and ask more.'), form);
  const known = iv.rec.form.map(s => [s.title, iv.state.notes.filter(n => n.place.startsWith(`${s.id}.`))]).filter(([, n]) => n.length);
  const list = el('dl'); for (const [title, n] of known) list.append(el('dt', title), ...n.map(x => el('dd', `${{ '-': 'No: ', '?': 'Uncertain: ' }[x.sign] || ''}${[x.label, x.details.join('; ')].filter(Boolean).join(': ')}`)));
  m.append(fold('Look back at your History Log', known.length ? list : el('p', 'You have not collected any information yet.')), ask.box);
  check(); return m;
}

// The last step before the end. Escape closes it and leaves the player on the form.
function confirmation(picks, problem, back, submit) {
  const box = el('dialog'), list = el('ol'), warn = el('p', '', 'warn'), stay = el('button', 'Return to consultation', 'alt'), yes = el('button', 'Confirm and submit'), what = el('ul'), h = el('h2', 'End the consultation?');
  for (const x of ['End the consultation', 'Lock the conversation with the patient', 'Score the information you collected, out of 60', 'Score your differential diagnosis, out of 40', 'Reveal the actual diagnosis', 'Show your final performance report']) what.append(el('li', x));
  h.id = 'endname'; box.setAttribute('aria-labelledby', h.id);
  stay.type = yes.type = 'button'; stay.onclick = () => { box.close(); back(); }; yes.onclick = () => { yes.disabled = true; box.close(); submit(); };
  add(box, h, el('p', 'Your diagnoses, in order:'), list, warn, el('p', 'Submitting cannot be undone. It will:'), what, add(el('div', '', 'row'), stay, yes));
  return { box, open() {
    const used = picks.map((p, i) => [p.trim(), problem(i)]).filter(([p]) => p), bad = used.filter(([, p]) => p).length;
    list.replaceChildren(...used.map(([p, why]) => el('li', `${nameOf(recognize(p)) || p}${{ unknown: ' (not recognized)', repeat: ' (listed twice)' }[why] || ''}`)));
    warn.textContent = bad ? 'Names that are not recognized or listed twice earn no points.' : ''; warn.hidden = !bad;
    yes.disabled = false; box.showModal();
  } };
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

  add(m, el('p', 'Consultation ended'), el('h1', `Overall score: ${info.points + d.points}/100`), bar('Clinical Information Extraction', info.points, MAX.info), bar('Differential Diagnosis', d.points, MAX.dx),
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
