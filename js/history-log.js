// The History Log on screen: the record kept by record.js, laid out like a clinic's electronic record.
const $ = id => document.getElementById(id);
const el = (tag, text, cls) => { const e = document.createElement(tag); if (text) e.textContent = text; if (cls) e.className = cls; return e; };
const SIGN = { '+': ['+ Positive', 'pos'], '-': ['− Negative', 'neg'], '?': ['? Uncertain', 'unsure'] };
export const TONE = { Complete: 'full', 'Partially explored': 'part', 'Not explored': 'none' };

export function makeLog(interview) {
  const box = $('log'), btn = $('history'), body = $('logbody'), nav = $('lognav'), parts = new Map();
  const log = { get open() { return !box.hidden; } };
  log.show = on => { box.hidden = !on; btn.setAttribute('aria-expanded', on); };

  log.build = () => { body.replaceChildren(); nav.replaceChildren(); parts.clear(); for (const s of interview().rec.form) section(s); }; // for another patient
  const section = s => {
    const d = el('details'), head = el('summary'), state = el('span', '', 'state'), dl = el('dl'), chip = el('button', s.short);
    head.append(el('span', s.title), state); d.append(head, dl); d.open = s.id === 'pc'; body.append(d);
    chip.type = 'button'; chip.title = s.title; nav.append(chip);
    chip.onclick = () => { d.open = true; body.scrollTop = d.offsetTop - body.offsetTop; };
    const part = { d, state, dl, chip, mine: false }; parts.set(s.id, part);
    head.addEventListener('click', () => { part.mine = true; }); // opened or closed by hand: leave it that way
  };

  const entry = (n, turn) => {
    const e = el('div', '', `entry${n.turn === turn ? ' new' : ''}`), [word, cls] = SIGN[n.sign] || [];
    if (word) e.append(el('span', word, `sign ${cls}`));
    e.append(el('span', n.details.length ? `${n.label}: ${n.details.join('; ')}` : n.label));
    return e;
  };
  log.update = () => {
    const { rec, state: { notes, log: said } } = interview(), turn = said.length, all = rec.progress(notes);
    for (const s of rec.form) {
      const p = parts.get(s.id), now = all.find(a => a.id === s.id), full = now.status === 'Complete';
      p.state.textContent = now.status; p.state.className = `state ${TONE[now.status]}`; p.chip.className = TONE[now.status]; p.chip.setAttribute('aria-label', `${s.title}: ${now.status}`);
      p.dl.replaceChildren(...s.fields.flatMap(f => {
        const mine = notes.filter(n => n.place === f.place), dd = el('dd');
        if (mine.length) dd.append(...mine.map(n => entry(n, turn))); else dd.append(el('span', full && !rec.has(f.place) ? 'Nothing recorded in this case' : 'Not yet explored', 'empty'));
        return [el('dt', f.name), dd];
      }));
      if (!p.mine && turn && notes.some(n => n.turn === turn && n.place.startsWith(`${s.id}.`))) p.d.open = true;
    }
  };
  log.reset = () => { for (const [id, p] of parts) { p.mine = false; p.d.open = id === 'pc'; } body.scrollTop = 0; log.update(); };

  box.onmousedown = e => e.preventDefault(); // the cursor stays in the question box
  box.addEventListener('keydown', e => e.stopPropagation()); // keys used here must not move the doctor
  btn.onmousedown = e => e.preventDefault();
  btn.onclick = () => log.show(!log.open);
  $('logclose').onclick = () => log.show(false);
  log.build(); log.update();
  return log;
}
