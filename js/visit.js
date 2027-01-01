// The visit on screen: patient sheet, typed conversation, and the way to the score at the end.
import { makeInterview } from './interview.js';
import { makeMind } from './mind.js';
import { makeLog } from './history-log.js';
import { diagnosisForm, results } from './results.js';
import { makeVoice } from './voice.js';

const $ = id => document.getElementById(id);
const el = (tag, text, cls) => { const e = document.createElement(tag); if (text) e.textContent = text; if (cls) e.className = cls; return e; };

// choose opens the list of patients again. v.load(another case) turns everything over to that patient.
export function makeVisit(kase, ctl, canvas, patient, choose) {
  let { sheet } = kase, mind = makeMind(kase);
  let iv = makeInterview(kase), talking = false, done = false, pending = 0, shown = -1, answer = '';

  const fill = (table, rows) => table.replaceChildren(...rows.map(([k, v]) => { const r = el('tr'); r.append(el('td', k), el('td', v)); return r; }));
  const front = () => { // the start screen
    $('pname').textContent = `${sheet.name}, ${sheet.age}`;
    $('preason').textContent = `Reason for visit: ${sheet.reason.toLowerCase()}.`;
    $('ptask').textContent = sheet.task;
    fill($('vitals'), sheet.vitals.length > 1 ? sheet.vitals : sheet.personal.slice(1));
  };
  front();

  // ---------- Personal Info and Vitals: one panel, filled from the case. It never touches the conversation. ----------
  const record = makeLog(() => iv); // the History Log stays open while the conversation goes on
  const card = $('card'), tabs = [[$('info'), 'personal'], [$('signs'), 'vitals']];
  let open = null; // the button whose panel is showing
  const show = b => {
    open = b; card.hidden = !b;
    for (const [t, rows] of tabs) { t.setAttribute('aria-expanded', t === b); if (t === b) { $('cardname').textContent = t.textContent; fill($('cardrows'), sheet[rows]); card.scrollTop = 0; } }
  };
  for (const [b, rows] of tabs) {
    b.hidden = !sheet[rows]?.length;
    b.onmousedown = e => e.preventDefault(); // the cursor stays in the question box
    b.onclick = () => show(open === b ? null : b);
  }
  // A click outside closes it. On the room that is all it does, so the doctor does not leave the conversation.
  addEventListener('pointerdown', e => {
    if (!open || card.contains(e.target) || tabs.some(([b]) => b.contains(e.target))) return;
    show(null);
    if (e.target === canvas) { e.stopPropagation(); canvas.addEventListener('mousedown', m => m.preventDefault(), { once: true }); }
  }, true);
  addEventListener('keydown', e => { if ((open || record.open) && e.key === 'Escape') { e.stopPropagation(); e.preventDefault(); if (open) show(null); else record.show(false); } }, true);

  // How much of the screen the buttons and the chat take up, so the panels fit in between.
  const measure = () => document.documentElement.style.setProperty('--chat', `${$('chat').hidden ? 0 : Math.round(innerHeight - $('chat').getBoundingClientRect().top)}px`);
  const below = () => { if (!$('visit').hidden) document.documentElement.style.setProperty('--top', `${Math.round($('visit').getBoundingClientRect().bottom + 10)}px`); };
  new ResizeObserver(measure).observe($('chat')); new ResizeObserver(below).observe($('visit')); addEventListener('resize', measure);

  const voice = makeVoice($('voice')); voice.who = sheet.voice;
  const v = { get talking() { return talking; }, arriving: false, again: () => v.talk() }; // arriving: he is not in his chair yet
  v.begin = () => { $('visit').hidden = false; if (!iv.state.log.length) $('you').textContent = sheet.scene || `${sheet.short} is sitting across from you.`; };
  v.talk = () => {
    if (!ctl.on || done || v.arriving) return;
    talking = true; ctl.release(); document.body.classList.add('talk'); $('chat').hidden = false; $('talk').hidden = true; $('q').focus();
  };
  v.walk = () => { talking = false; document.body.classList.remove('talk'); $('chat').hidden = true; $('talk').hidden = false; $('q').blur(); };
  // Typing must not walk the doctor around the room.
  $('q').addEventListener('keydown', e => { e.stopPropagation(); if (e.key === 'Escape') { v.walk(); canvas.focus(); } });
  canvas.addEventListener('pointerdown', () => { if (talking) v.walk(); }, true);
  addEventListener('keydown', e => { if (e.code === 'KeyT' && !e.repeat && !e.ctrlKey && !e.metaKey && !talking && ctl.on) { e.preventDefault(); v.talk(); } });
  $('talk').onclick = v.talk;
  // On a tablet, keep the box above the on-screen keyboard.
  const vv = window.visualViewport, lift = () => { $('chat').style.bottom = `${20 + Math.max(0, innerHeight - vv.height - vv.offsetTop)}px`; measure(); };
  vv?.addEventListener('resize', lift); vv?.addEventListener('scroll', lift);

  $('ask').onsubmit = e => {
    e.preventDefault();
    const text = $('q').value.trim(); if (!text || iv.state.submitted) return;
    if (pending) return; // he is still thinking; the words stay in the box
    $('q').value = ''; reply(text);
  };
  async function reply(text) {
    record.update(); // in case he was cut short
    const mine = pending = Date.now(), now = iv, p = patient();
    $('you').textContent = `You: ${text}`; answer = ''; $('said').textContent = '…'; voice.stop(); if (p) { p.voiced = false; p.at = p.saying.length; p.thinking = true; }
    await mind.settle(2500);
    const hint = setTimeout(() => { if (pending === mine && !mind.asked) $('said').textContent = 'If you are asked to let this page use Claude, allow it. That is how the patient understands you.'; }, 4000);
    const smart = mind.on ? await mind.answer(text, now.state.log) : null; clearTimeout(hint);
    if (pending !== mine) return; // submitted or started again meanwhile
    pending = 0; if (p) p.thinking = false;
    const a = smart ? now.record(text, smart) : now.ask(text);
    if (done) { answer = ''; $('said').textContent = a.say; record.update(); return; } // he answered while the diagnosis form was open
    if (!voice.on) { answer = a.say; // the log waits until he has finished, in v.update
      shown = -1; p?.say(a.say, a); return; }
    $('said').textContent = a.say; record.update(); // read along while he speaks
    voice.say(a.say, () => { if (p) { p.say(a.say, a); p.voiced = true; } }, () => { if (!p) return; if (p.saying !== a.say) p.say(a.say, a); else p.at = a.say.length; p.voiced = false; });
  }
  v.update = dt => {
    if (!done && ctl.on) iv.state.seconds += dt;
    const p = patient(); if (!p || !answer) return;
    let n = p.heard; while (n < answer.length && answer[n] !== ' ') n++; // whole words
    if (n !== shown) { shown = n; $('said').textContent = answer.slice(0, n); if (n >= answer.length) record.update(); }
  };

  // ---------- the end: only ever by the player's own choice. Form, confirmation, then the score. ----------
  const box = $('sheet'), page = m => { box.replaceChildren(m); box.hidden = false; box.scrollTop = 0; box.tabIndex = -1; box.focus(); };
  function finish() {
    const s = iv.state, was = { talking: talking || v.arriving, log: record.open }; if (done) return;
    done = true; show(null); record.show(false); voice.stop(); if (patient()) { patient().voiced = false; patient().at = 1e9; } v.walk(); ctl.release(); ctl.on = false; $('visit').hidden = true;
    const close = () => { box.hidden = true; box.replaceChildren(); done = false; ctl.on = true; $('visit').hidden = false; };
    const back = () => { close(); if (was.log) record.show(true); if (was.talking) v.talk(); else canvas.focus(); }; // everything as it was
    const score = () => page(results(kase, iv, s.picks, () => { v.load(kase); close(); v.again(); }, choose && (() => { close(); $('visit').hidden = true; ctl.on = false; choose(); })));
    // From here the visit is locked: an answer still on its way is dropped, and the only way on is a new visit.
    const submit = () => { if (s.submitted) return; s.submitted = true; pending = 0; if (patient()) patient().thinking = false; score(); };
    s.picks ||= ['', '', '', '', ''];
    if (s.submitted) score(); else page(diagnosisForm(iv, s.picks, { back, submit }));
  }
  $('finish').onclick = finish;

  // A fresh visit, with this patient or another one.
  v.load = k => {
    if (k !== kase) { kase = k; sheet = k.sheet; mind = makeMind(k); voice.who = sheet.voice; for (const [b, rows] of tabs) b.hidden = !sheet[rows]?.length; front(); }
    iv = makeInterview(kase); record.build(); record.reset(); voice.stop(); pending = 0; answer = ''; shown = -1; $('q').value = $('said').textContent = ''; $('you').textContent = sheet.scene || `${sheet.short} is sitting across from you.`;
  };
  v.save = () => ({ id: kase.id, state: iv.state, talking, done, draft: $('q').value });
  v.restore = d => {
    if (!d?.state) return;
    iv = makeInterview(kase, d.state); record.update(); $('q').value = d.draft || '';
    const last = d.state.log.at(-1); if (last) { $('you').textContent = `You: ${last[0]}`; $('said').textContent = last[1]; }
    queueMicrotask(() => { if (d.done) finish(); else if (d.talking) v.talk(); });
  };
  return v;
}
