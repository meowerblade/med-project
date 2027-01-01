// The patient's voice: Claude's on the claude.ai link, otherwise the computer's own.
const KEY = 'gp-voice';
export function makeVoice(select) {
  let tts = null, stopNow = () => {}, turn = 0;
  let pick = 'buttery'; try { pick = localStorage.getItem(KEY) || pick; } catch { /* not remembered */ }
  const local = window.speechSynthesis;
  const fill = names => { select.replaceChildren(...names.map(([v, t]) => new Option(t, v))); select.value = names.some(n => n[0] === pick) ? pick : names[0][0]; select.hidden = false; };
  const own = () => { if (local) fill([['own', 'Voice: on'], ['off', 'Voice: off']]); else select.hidden = true; };
  own();
  window.claude?.use?.('tts').then(t => { if (!t) return; tts = t; fill([['buttery', 'Voice 1'], ['rounded', 'Voice 2'], ['glassy', 'Voice 3'], ['airy', 'Voice 4'], ['off', 'Voice off']]); }).catch(() => {});
  select.onchange = () => { pick = select.value; try { localStorage.setItem(KEY, pick); } catch { /* not remembered */ } if (pick === 'off') v.stop(); };

  function speakOwn(text, start) {
    return new Promise((ok, no) => {
      const u = new SpeechSynthesisUtterance(text), all = local.getVoices().filter(x => /^en/i.test(x.lang));
      const woman = v.who === 'f', names = woman ? /\b(aria|jenny|zira|ava|emma|michelle|ana|samantha|susan|allison|female)\b/i : /\b(guy|andrew|brian|christopher|eric|roger|david|mark|alex|fred|daniel|male)\b/i;
      u.voice = all.find(x => names.test(x.name) && /us/i.test(x.lang)) || all.find(x => /us/i.test(x.lang)) || all[0] || null;
      u.lang = 'en-US'; u.pitch = woman ? 1.1 : 0.9; u.onstart = start; u.onend = ok; u.onerror = e => no(e); stopNow = () => local.cancel(); local.cancel(); local.speak(u);
    });
  }
  const v = {
    who: 'm', // 'f' for a woman's voice, where the computer has one
    get on() { return !select.hidden && select.value !== 'off'; },
    stop() { turn++; try { stopNow(); } catch { /* nothing was playing */ } },
    // Calls start when sound begins and end when it is over, or at once if there is no sound.
    async say(text, start, end) {
      v.stop(); const mine = turn; let begun = false;
      const go = () => { if (mine === turn && !begun) { begun = true; start(); } };
      if (!v.on) return end();
      const late = setTimeout(go, 4000); // never leave him frozen waiting for sound
      try {
        if (tts) { const off = tts.onState(s => { if (s.state === 'speaking') go(); }); stopNow = () => tts.stop(); try { await tts.speak(text, { voice: select.value, rate: 0.95, language: 'en' }); } finally { if (typeof off === 'function') off(); } }
        else await speakOwn(text, go);
      } catch (e) { console.warn('No voice for this answer', e?.code || e?.error || e?.message); if (e?.code === 'not_granted') { tts = null; select.hidden = true; } }
      clearTimeout(late); if (mine === turn) end();
    },
  };
  return v;
}
