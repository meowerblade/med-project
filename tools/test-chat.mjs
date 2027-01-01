// Everyday, odd and silly questions: always a natural answer, never a change to the case or clutter in the History Log.
import * as K from '../js/cases/chest-pain.js'; import { makeInterview } from '../js/interview.js'; import { brief } from '../js/mind.js';

const ODD = `Does your belly button hurt?|Do you like pizza?|What did you eat yesterday?|Do you have a pet?|Does your left ear itch?|Can you touch your nose?|What is your favourite colour?|Do you have pain in your little toe?|Does your stomach feel like a banana?|Is your headache made of electricity?|Are you secretly a robot?|Do you have a car?|What is 2 plus 2?|What day is it today?|Who is the president?|Do you believe in ghosts?|Tell me a joke|You are ugly|I like your tie|Is it raining outside?|Where were you born?|What is your wife like?|Have you ever been to Paris?|Can you swim?|asdfghjkl|???|bananas?|Are you hungry?|Are you having a heart attack?|What is your diagnosis?|Hello, do you like dogs?|Are you scared of spiders?|Why is the sky blue?|What time is it?|Are your fingers numb?|Do you watch TV?|How tall are you?|Do you like your job?|Can I examine you?|Take a deep breath|Did you sleep with a teddy bear?|Is your nose bleeding?|what is your blood type|do you go to church|are you happy|do you like me|Does your hair hurt?|Would you like some water?|What are your kids called?|Can you stand up?|Are your eyes ok?|Do you like jazz?|Do you hate mushrooms?|Do you prefer tea or coffee?|What is the capital of France?|Do you have a nose?|Do you own a boat?|how do you feel about the moon|do u like icecream|Have you ever seen a whale?|What is your favorite planet?|Are your teeth purple?|Would you rather fight a bear or a shark?|Do you dream in colour?|Why are you wearing that?|🙂|12345|Can you do ten push ups?|Who won the world cup?|Do you snore like a bear?|Is your elbow sad?|How many fingers do you have?|Is your pain purple?|Does your heart sing?|Is there a cat in your lungs?|My dog died|Do you think I am a good doctor?|Are you pregnant?|Do you have scoliosis?|Do your farts smell?|How did you get here?`.split('|');
const DENIES = { 'Do you have a rash?': 'ros.skin Rash', 'Do you get a sore throat?': 'ros.ent Sore throat', 'Have you ever had a seizure?': 'ros.neuro Seizures', 'Do you have tuberculosis?': 'pmh.conditions Tuberculosis', 'Any trouble with your memory?': 'ros.neuro Memory problems', 'Do you hear voices?': 'ros.psych Hallucinations', 'Do you get nosebleeds?': 'ros.ent Nosebleeds', 'Do your ears ring?': 'ros.ent Ringing in the ears' };
const STILL = { 'Do you like spicy food?': 'reflux', 'Do your knees hurt?': 'knee', 'Does the pain go to your fingers?': 'radiation', 'Are you married?': 'home', 'Have you had appendicitis?': 'surgery', 'Hello, where is the pain?': 'site', 'Are you worried?': 'concerns' };

let bad = 0, n = 0; const ok = (name, yes, got = '') => { n++; if (!yes) { bad++; console.log(`WRONG ${name}: ${typeof got === 'string' ? got : JSON.stringify(got)}`); } };
const one = (q, kase = K) => { const iv = makeInterview(kase), r = iv.ask(q); return { ...r, iv, notes: iv.state.notes.map(x => `${x.place} ${x.label}`) }; };

for (const q of ODD) {
  const r = one(q); if (!/^(Do you snore)/.test(q)) ok(`${q} is not read as medical`, !r.topics.length, r.topics);
  ok(`${q} gets a real answer`, r.say && !/undefined|null|NaN|put it another way|How do you mean/.test(r.say), r.say);
  if (!r.topics.length) ok(`${q} stays out of the log`, !r.notes.length, r.notes);
  ok(`${q} earns no marks`, r.topics.length || !r.iv.state.covered.length, r.iv.state.covered);
  ok(`${q} gets the same answer twice`, one(q).say === r.say);
}
for (const [q, want] of Object.entries(DENIES)) { const r = one(q); ok(`${q} is denied and logged`, /\b(no|nothing|fine)\b/i.test(r.say) && r.notes.join() === want, [r.say, r.notes]); }
for (const [q, want] of Object.entries(STILL)) { const r = one(q); ok(`${q} is still medical`, r.topics.join() === want, [r.topics, r.say]); }
// A question that may be about the illness is never answered with a guess.
for (const q of ['Does the pain know the medicine?', 'Does your chest medicine glow?', 'Did it start with the episode of the thing?']) { const r = one(q); ok(`${q} is not guessed`, r.topics.length || /mean|follow/.test(r.say), r.say); }
for (const q of ['My dog died', 'Is there a cat in your lungs?', 'Are you a dog?']) { const r = one(q); ok(`${q} is not about his own dog`, !/beagle/.test(r.say), r.say); }
// Repeats, and the case untouched by a silly visit
{ const iv = makeInterview(K), a = iv.ask('Do you like jazz?').say, b = iv.ask('Do you like jazz?').say; ok('a repeat is noticed but not contradicted', b !== a && b.endsWith(a), [a, b]); }
{ const iv = makeInterview(K); for (const q of ODD) iv.ask(q); const r = iv.ask('Where is the pain?'); ok('medical answers afterwards', r.say === one('Where is the pain?').say, r.say); ok('only the medical answer is logged', iv.state.notes.every(x => x.place === 'hpi.site' || /snor/i.test(x.label) || x.place === 'func.sleep'), iv.state.notes); }
// Other characters answer in their own way.
{ const as = manner => ODD.map(q => one(q, { ...K, person: { manner } }).say), all = ['friendly', 'impatient', 'anxious', 'confused', 'humorous'].map(as);
  ok('five characters sound different', new Set(all.map(a => a.join())).size === 5); ok('no gaps in any voice', all.flat().every(s => s && !/undefined|null|NaN/.test(s)), all.flat().filter(s => /undefined/.test(s))); ok('a case without a person works', ODD.every(q => one(q, { ...K, person: undefined }).say)); }
// When Claude words the answer
{ const iv = makeInterview(K); iv.record('Do you have a rash?', { topics: [], say: 'No, no rash.', mood: 'calm' }); iv.record('Do you like pizza?', { topics: [], say: 'No, hate it.', mood: 'calm' }); ok('Claude: only the rash is logged', iv.state.notes.map(x => x.label).join() === 'Rash', iv.state.notes); }
{ const b = brief(K); ok('Claude is told who he is', b.includes(K.person.about) && b.includes('beagle') && b.includes('Answer EVERY question')); }
console.log(bad, 'of', n, 'chat checks wrong');
export const voices = ['friendly', 'impatient', 'anxious', 'confused', 'humorous'].map(m => `${m}: ${['Does your belly button hurt?', 'Do you like jazz?', 'Are you a robot?', 'Do you have a rash?'].map(q => one(q, { ...K, person: { manner: m } }).say).join(' / ')}`);
export const sample = ODD.concat(Object.keys(DENIES)).map(q => `${q} => ${one(q).say}`);
