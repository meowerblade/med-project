// The visit on screen: patient sheet, typed conversation, and the mark sheet at the end.
import { makeInterview } from './interview.js';
import { makeMind } from './mind.js';
import { makeLog, TONE } from './history-log.js';
import { makeVoice } from './voice.js';

const $ = id => document.getElementById(id);
const el = (tag, text, cls) => { const e = document.createElement(tag); if (text) e.textContent = text; if (cls) e.className = cls; return e; };

export function makeVisit(kase, ctl, canvas, patient) {
  const { sheet } = kase;
  let iv = makeInterview(kase), talking = false, done = false, pending = 0, shown = -1, answer = '';

  $('pname').textContent = `${sheet.name}, ${sheet.age}`;
  $('preason').textContent = `Reason for visit: ${sheet.reason.toLowerCase()}.`;
  $('ptask').textContent = sheet.task;
  const fill = (table, rows) => table.replaceChildren(...rows.map(([k, v]) => { const r = el('tr'); r.append(el('td', k), el('td', v)); return r; }));
  fill($('vitals'), sheet.vitals);

  // ---------- Personal Info and Vitals: one panel, filled from the case. It never touches the conversation. ----------
  const record = makeLog(() => iv); // the History Log stays open while the conversation goes on
  const card = $('card'), tabs = [[$('info'), sheet.personal], [$('signs'), sheet.vitals]];
  let open = null; // the button whose panel is showing
  const show = b => {
    open = b; card.hidden = !b;
    for (const [t, rows] of tabs) { t.setAttribute('aria-expanded', t === b); if (t === b) { $('cardname').textContent = t.textContent; fill($('cardrows'), rows); card.scrollTop = 0; } }
  };
  for (const [b, rows] of tabs) {
    b.hidden = !rows?.length;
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

  // How much of the screen the chat takes up, so the panel can sit above it.
  const measure = () => document.documentElement.style.setProperty('--chat', `${$('chat').hidden ? 0 : Math.round(innerHeight - $('chat').getBoundingClientRect().top)}px`);
  new ResizeObserver(measure).observe($('chat')); addEventListener('resize', measure);

  const mind = makeMind(kase), voice = makeVoice($('voice'));
  const v = { get talking() { return talking; } };
  v.begin = () => { $('visit').hidden = false; if (!iv.state.log.length) $('you').textContent = `${sheet.short} is sitting across from you.`; };
  v.talk = () => {
    if (!ctl.on || done) return;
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
    const text = $('q').value.trim(); if (!text) return;
    if (pending) return; // he is still thinking; the words stay in the box
    $('q').value = ''; reply(text);
  };
  async function reply(text) {
    record.update(); // in case he was cut short
    const mine = pending = Date.now(), now = iv, p = patient();
    $('you').textContent = `You: ${text}`; answer = ''; $('said').textContent = '…'; voice.stop(); if (p) { p.voiced = false; p.at = p.saying.length; p.thinking = true; }
    await mind.settle(2500);
    const hint = setTimeout(() => { if (pending === mine && !mind.asked) $('said').textContent = 'If you are asked to let this page use Claude, allow it. That is how he understands you.'; }, 4000);
    const smart = mind.on ? await mind.answer(text, now.state.log) : null; clearTimeout(hint);
    if (pending !== mine) return; // started again meanwhile
    pending = 0; if (p) p.thinking = false;
    const a = smart ? now.record(text, smart) : now.ask(text);
    if (done) return;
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

  // ---------- the mark sheet ----------
  function finish() {
    done = true; show(null); record.show(false); voice.stop(); if (patient()) { patient().voiced = false; patient().at = 1e9; } v.walk(); ctl.release(); ctl.on = false; $('visit').hidden = true;
    const r = iv.result(), s = iv.state, m = el('main'), box = $('sheet'), min = Math.floor(s.seconds / 60), n = s.log.length;
    m.append(el('h1', `You covered ${r.keysGot} of ${r.keys} key points`));
    m.append(el('p', `${r.allGot} of ${r.all} points in total, with ${n} question${n === 1 ? '' : 's'} or statement${n === 1 ? '' : 's'} in ${min < 1 ? 'under a minute' : `${min} minute${min === 1 ? '' : 's'}`}.`, 'big'));
    m.append(el('p', `Draft case: the medicine is waiting for a doctor's approval.`));
    m.append(el('h2', kase.lesson.title), el('p', kase.lesson.text));
    if (s.jargon.length) {
      m.append(el('h2', 'Words he did not understand')); const u = el('ul');
      for (const [w, plain] of s.jargon) u.append(el('li', `"${w}": say "${plain}" instead`)); m.append(u);
    }
    const cols = el('div', '', 'cols');
    for (const part of kase.marks) {
      const sec = el('section'), u = el('ul'); sec.append(el('h2', `${part.title}: ${part.items.filter(r.got).length} of ${part.items.length}`), u);
      for (const i of part.items) {
        const got = r.got(i), li = el('li', '', got ? 'got' : i.key ? 'key' : 'no');
        li.append(el('b', got ? '✓' : i.key ? '✗' : '–'), `${got ? '' : 'Not asked: '}${i.label}`); if (!got && i.why) li.append(el('small', i.why)); u.append(li);
      }
      cols.append(sec);
    }
    m.append(cols);
    const logged = el('ul'); for (const x of iv.rec.progress(s.notes)) { const li = el('li', `${x.title}: `, 'area'); li.append(el('span', x.status, `state ${TONE[x.status]}`)); logged.append(li); }
    m.append(el('h2', 'How much of the history you explored'), el('p', 'From your History Log. This is about the information you collected, not about reaching the right diagnosis.'), logged);
    if (s.missed.length) {
      const t = s.missed.join('\n'), b = el('button', 'Copy these questions', 'alt'); m.append(el('h2', 'Questions he could not follow'), el('p', 'These are gaps in the game, not in your history. Send them to Claude and he will learn them.'));
      const u = el('ul'); for (const q of s.missed) u.append(el('li', q)); const row = el('div', '', 'row'); row.append(b); m.append(u, row);
      b.onclick = async () => { try { await navigator.clipboard.writeText(t); b.textContent = 'Copied'; } catch { b.textContent = 'Select the list and copy it'; } };
    }
    const talk = el('details'), dl = el('dl'); talk.append(el('summary', 'Read the conversation')); for (const [q, a] of s.log) dl.append(el('dt', q), el('dd', a)); talk.append(dl); if (n) m.append(talk);
    const src = el('p', 'Sources: '); kase.lesson.sources.forEach(([name, url], i) => { const a = el('a', name); a.href = url; a.target = '_blank'; a.rel = 'noopener'; src.append(i ? ', ' : '', a); }); src.append('.'); m.append(el('h2', 'Medical basis'), src);
    const row = el('div', '', 'row'), again = el('button', 'Start again'), back = el('button', 'Go back and keep asking', 'alt'); row.append(back, again); m.append(row);
    const close = () => { box.hidden = true; box.replaceChildren(); done = false; ctl.on = true; $('visit').hidden = false; v.talk(); };
    back.onclick = close;
    again.onclick = () => { pending = 0; if (patient()) patient().thinking = false; iv = makeInterview(kase); record.reset(); answer = ''; $('said').textContent = ''; $('you').textContent = `${sheet.short} is sitting across from you.`; close(); };
    box.replaceChildren(m); box.hidden = false; box.scrollTop = 0; box.tabIndex = -1; box.focus();
  }
  $('finish').onclick = finish;

  v.save = () => ({ state: iv.state, talking, done, draft: $('q').value });
  v.restore = d => {
    if (!d?.state) return;
    iv = makeInterview(kase, d.state); record.update(); $('q').value = d.draft || '';
    const last = d.state.log.at(-1); if (last) { $('you').textContent = `You: ${last[0]}`; $('said').textContent = last[1]; }
    queueMicrotask(() => { if (d.done) finish(); else if (d.talking) v.talk(); });
  };
  return v;
}
