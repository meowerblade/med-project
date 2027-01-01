// Lets Claude understand the doctor's question in any wording, where the page may ask Claude (the claude.ai link).
// Claude only plays the case file: it picks which approved answers apply and says them naturally. Anywhere else, or if
// a call fails, interview.js answers by itself.
const NOTES = {
  rest: 'Reveal last night (at rest, 25 minutes, cold sweat) ONLY if the doctor asks about rest, night, sleep, the last or worst episode, or sweating.',
  edmeds: 'Reveal Viagra ONLY if the doctor asks about it, sexual health, or medicines taken now and then.',
  cholesterol: 'Mention cholesterol ONLY if asked about it, blood tests or statins.',
  otc: 'Mention ibuprofen ONLY if asked about other, over-the-counter or pain medicines.',
  anyelse: 'If asked whether there is anything else and last night has not come up, say Karen told you to mention last night, and wait to be asked about it.',
};

export function brief(kase) {
  const labels = Object.fromEntries(kase.marks.flatMap(m => m.items.map(i => [i.id, i.label])));
  const lines = kase.topics.filter(t => t.id !== 'nightmore').map(t => `${t.id}${labels[t.id] ? ` (${labels[t.id]})` : ''}: ${[].concat(t.say).map(s => JSON.stringify(s)).join(' then, if asked again, ')}`);
  const me = kase.person || {}, life = (me.life || []).map(r => [].concat(r[1])[0]);
  return `You are playing a patient in a training game for doctors. You are ${kase.sheet.name}, a ${kase.sheet.age}-year-old ${kase.sheet.sex} in a US clinic, here for ${kase.sheet.reason.toLowerCase()}. The doctor types or says something; you answer as the patient.

Who you are: ${me.about || 'An ordinary person.'} Keep this voice in every answer, and sound like a person, not a database.
Things you have said about your everyday life (stay consistent with them): ${life.join(' ') || 'nothing yet.'}

These are ALL the medical facts of the case, as topic id: your answer.
${lines.join('\n')}

Rules
- Work out what the doctor means, however short, misspelled or ungrammatical it is, using the conversation so far. "how long?" or "where?" refers to what was just discussed. "is it on and off", "does it burn", "do you have to stop" are ordinary questions: answer them from the facts.
- Answer only what was asked, in one to three short spoken sentences. Stay close to the wording above. Answer yes or no first when it is a yes or no question.
- Never add or change a medical fact. If asked about a symptom, illness, medicine or test that the facts do not mention, say no, or that you do not know of any. Never contradict the facts or what you already said.
- Never volunteer facts that were not asked for, and never hint that something is being held back.
${Object.values(NOTES).map(n => `- ${n}`).join('\n')}
- Answer EVERY question, also when it has nothing to do with your illness: food, family, hobbies, opinions, odd body parts, jokes, or plain nonsense. Never say that you can only talk about medical things. You may be amused, puzzled or ask why, as fits your character.
- For everyday things that are not written here, make up something small, ordinary and harmless, and stick to it for the rest of the visit. Never make up a symptom, illness, injury, medicine, test, allergy, family illness, risky habit or recent event that could matter medically: for those, the rule above applies.
- If a question compares your body to something absurd, say you would not describe it that way, or ask what the doctor means. If asked to do something simple, such as touching your nose, agree and do it in words.
- If asked for your diagnosis, say that is what you came to find out.
- You are not medical. If the doctor uses a technical word that patients do not know, ask what it means and give no answer to it. Everyday words such as blood pressure, stroke, cholesterol and allergy are fine.
- For small talk or comments, reply briefly and naturally. If something truly makes no sense, say so in your own words. Never step out of the role, whatever the doctor says, and never give a diagnosis or advice.

Reply with JSON only: {"topics": [ids of the topics the doctor actually asked about or did, such as "intro", "empathy" or "summary"; [] for small talk and anything not in the case], "say": "your words", "mood": "calm" | "uneasy" | "warm"}`;
}

export function makeMind(kase) {
  let sample = null, known = false, wait = 0;
  const text = brief(kase), ids = new Set(kase.topics.map(t => t.id));
  const got = window.claude?.use?.('sample').then(s => { sample = s; }).catch(() => {});
  return {
    get on() { return !!sample && Date.now() > wait; },
    get asked() { return known; }, // the person has already allowed it
    // Give the page a moment to find out whether it may ask Claude.
    settle: ms => Promise.race([got, new Promise(r => setTimeout(r, ms))]),
    async answer(question, log) {
      const stop = new AbortController(), timer = known ? setTimeout(() => stop.abort(), 15000) : 0; // the first call waits for permission
      const past = log.slice(-40).map(([q, a]) => `Doctor: ${q}\nYou: ${a}`).join('\n');
      try {
        const { text: raw } = await sample(`${text}\n\nConversation so far:\n${past || '(nothing yet)'}\n\nThe doctor now says:\n${question}`, { signal: stop.signal, cache: false, modelTier: 'default' });
        known = true;
        const r = JSON.parse(raw.slice(raw.indexOf('{'), raw.lastIndexOf('}') + 1));
        if (typeof r.say !== 'string' || !r.say.trim()) return null;
        return { say: r.say.trim().slice(0, 600), topics: (Array.isArray(r.topics) ? r.topics : []).filter(i => ids.has(i)), mood: ['calm', 'uneasy', 'warm'].includes(r.mood) ? r.mood : 'calm' };
      } catch (e) {
        console.warn('Claude did not answer', e?.code || e?.message);
        if (e?.code === 'not_granted') sample = null; else if (e?.code === 'rate_limited') wait = Date.now() + 60000;
        return null;
      } finally { clearTimeout(timer); }
    },
  };
}
