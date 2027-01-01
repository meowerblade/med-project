// Everything that is not in the case: everyday, odd and silly questions, answered like a person would.
// It never adds a symptom, an illness or a diagnosis: it only says no to things the case does not mention, and if a
// question may be about the illness it asks what the doctor means instead of guessing.
//
// The case describes the person in `person` (all optional):
//   manner   friendly, impatient, anxious, confused or humorous    about    who he is, in a few words, for Claude
//   life     [pattern, answer] rows: his tastes, family, home. The first match wins, before any medical topic.
//   body     his, her: someone else speaks for the patient, such as a parent. Left out: my
//   late     true: the case's topics come before small talk about body parts
//   own      body parts that the case has an answer for            unknown  what he says to general knowledge questions
const MANNER = {
  friendly: { no: ['', '', ' Why do you ask?'], taste: ['', '', ' How about you?'], odd: [" That's a new one.", ' You do ask some questions, doctor.'], again: ['Same as before, doctor. ', 'Like I said. '] },
  impatient: { no: [' Next question.', '', ' Can we get on with it?'], chat: [' What does that have to do with anything?', '', " Is this going somewhere?"], odd: [' Are you serious?', " I don't have all day, doctor."], again: ['I already told you. '] },
  anxious: { no: [' Why, is that a bad sign?', ' Should I be checking that?', ''], chat: [' Does that matter?', " Sorry, I'm a bit nervous.", ''], odd: [' Is that something people get?', " You're worrying me now."], again: ['You asked me that already. Is something wrong? '] },
  confused: { open: ['Hm? Oh. ', '', 'Sorry, me? '], no: [' Is that what you asked?', ''], chat: ['', ' Is that what you meant?'], odd: [" I'm a bit lost.", " I don't follow."], again: ['Did you ask me that before? '] },
  humorous: { no: [' Give it time, though.', '', " I'd have noticed."], chat: [' Put that in your notes.', '', ' You can quote me on that.'], odd: [" I've been called worse, though.", ' You should see me on Mondays.'], again: ['Is this a memory test? '] },
};

const FEEL = /\b(hurt\w*|pains?|painful|ach(e|es|ing|y)|sore|itch\w*|tingl\w*|numb\w*|swell\w*|swollen|burn\w*|stiff\w*|bleed\w*|bruis\w*|tender|problems?|trouble|wrong|ok|okay|fine|all right|alright|feel\w*|normal|broken|cold|hot)\b/;
const PARTS = /\b((?:(?:left|right|little|big|index|middle|upper|lower|front|back) )*(?:belly ?button|navel|ears?|earlobes?|nose|nostrils?|toes?|toenails?|fingers?|fingernails?|nails?|thumbs?|elbows?|wrists?|hands?|palms?|foot|feet|heels?|hips?|knees?|thighs?|shins?|eyes?|eyelids?|eyebrows?|eyelashes|hair|scalp|tongue|tooth|teeth|gums?|lips?|mouth|chin|cheeks?|forehead|throat|armpits?|bottom|butt|bum|buttocks?|ribs?|skin|beard))\b/;
const MANY = /(s|feet|teeth|eyelashes)$/;

// What he denies if asked, with the line it earns in the History Log. Word it as it would follow "No, no ...".
const DENY = [
  [/\b(rash|rashes|hives|eczema|spots on)\b/, 'rash', 'ros.skin', 'Rash'], [/\bitch\w*/, 'itching', 'ros.skin', 'Itching'], [/hair loss|losing (your )?hair/, 'hair loss', 'ros.skin', 'Hair loss'], [/yellow (skin|eyes)|jaundice/, 'yellow skin or eyes', 'ros.skin', 'Jaundice'],
  [/sore throat/, 'sore throat', 'ros.ent', 'Sore throat'], [/hearing|\bdeaf\b/, 'trouble with my hearing', 'ros.ent', 'Hearing problems'], [/ringing|ears? ring|tinnitus/, 'ringing in my ears', 'ros.ent', 'Ringing in the ears'], [/(runny|blocked|stuffy) nose|sinus|hay fever/, 'nose trouble', 'ros.ent', 'Nasal symptoms'], [/nose ?bleeds?/, 'nosebleeds', 'ros.ent', 'Nosebleeds'],
  [/seizures?|convulsions?|epilep\w*|\bfits\b/, 'seizures', 'ros.neuro', 'Seizures'], [/tremors?|shak(y|ing) hands|hands shak\w*/, 'shaking', 'ros.neuro', 'Tremor'], [/memory|forgetful|dementia/, 'trouble with my memory', 'ros.neuro', 'Memory problems'],
  [/\bthirst\w*/, 'unusual thirst', 'ros.endo', 'Unusual thirst'], [/(heat|cold) intolerance|feel (hot|cold) all/, 'trouble with heat or cold', 'ros.endo', 'Heat or cold intolerance'],
  [/muscle (pain|ache|weakness|cramp)s?|sore muscles/, 'muscle trouble', 'ros.msk', 'Muscle symptoms'], [/stiff neck|neck stiff\w*/, 'stiff neck', 'ros.msk', 'Neck stiffness'],
  [/\blumps?\b|swollen glands|lymph/, 'lumps', 'ros.haem', 'Lumps'], [/an(a)?emi[ac]/, 'anemia', 'ros.haem', 'Anemia'],
  [/hear(ing)? voices|hallucinat\w*|see things/, 'voices or anything like that', 'ros.psych', 'Hallucinations'], [/suicid\w*|(hurt|harm|kill)(ing)? yourself|end(ing)? your life|self harm/, 'thoughts like that', 'ros.psych', 'Thoughts of self-harm'],
  [/h(a)?emorrhoids?|\bpiles\b/, 'piles', 'ros.gi', 'Hemorrhoids'], [/hernias?/, 'hernia', 'ros.gi', 'Hernia'], [/blood in (your )?(urine|pee)/, 'blood when I go', 'ros.gu', 'Blood in urine'],
  [/tuberculosis|\btb\b/, 'tuberculosis', 'pmh.conditions', 'Tuberculosis'], [/malaria/, 'malaria', 'pmh.conditions', 'Malaria'], [/\bhiv\b|\baids\b/, 'HIV', 'pmh.conditions', 'HIV'], [/hepatitis/, 'hepatitis', 'pmh.conditions', 'Hepatitis'], [/\bgout\b/, 'gout', 'pmh.conditions', 'Gout'], [/migraines?/, 'migraines', 'pmh.conditions', 'Migraine'], [/pneumonia/, 'pneumonia', 'pmh.infections', 'Pneumonia'], [/\bhiccups?/, 'hiccups'], [/sneez\w*/, 'sneezing'], [/nightmares?|bad dreams?/, 'nightmares'],
];

// May be about the illness, so he must not guess.
const CLINICAL = /\b(chest|pains?|discomfort|pressure|tight\w*|symptoms?|medic\w*|drugs?|pills?|tablets?|dose|heart\w*|breath\w*|blood|episodes?|attacks?|it|this|that|they|these|condition|disease|illness|sick|diagnos\w*|treat\w*|hospital|doctors?|surg\w*|test|tests|scan|x ray|hurts?|stop|worse|better|severe|sweat\w*|exert\w*)\b/;
const NOT_SILLY = /knife|weight|elephant|band|burn|stab|squeez|pressure|fist|rock|brick|stone|heav|tight|cramp|needle|ache|heart|pull|muscle|shock|ton\b|someone|something|sharp|dull|before|usual|tear|rip|drum|flutter|thump|faint|pass/;

const ASK = /^(what|when|where|who|why|how|which|whose|do|does|did|are|is|am|was|were|have|has|had|can|could|would|will|should|shall|any|tell|describe|show)\b/;
const hash = s => { let h = 7; for (const c of s) h = (h * 31 + c.charCodeAt(0)) >>> 0; return (h ^ (h >>> 13)) >>> 0; };
const pick = (a, s) => a[hash(s) % a.length];
const cap = s => s[0].toUpperCase() + s.slice(1);
// "your dog very much" -> "my dog"
const thing = s => { const w = s.replace(/\b(very much|a lot|at all|today|then|too|though|please|doctor|or not|really|right now|sometimes)\b/g, ' ').replace(/\byour\b/g, 'my').replace(/\bme\b/g, 'you').replace(/^to (?!go|be|do)/, 'to ').replace(/\s+/g, ' ').trim(); return w && w.split(' ').length <= 5 ? w : ''; };

// For everyone, unless `life` has something better. 1: answers before the medical topics do.
const ANYONE = [
  [/are you (having|about to have) a|what (is|do you think is) (the|your) diagnosis|^what (disease|illness|condition) do you have|are you (going to die|dying)|do you know what you have/, ["That's what I came to ask you, doctor.", 'I was hoping you could tell me.'], 1],
  [/are you (secretly |really |actually |maybe |even )*(a |an )?(human|real|person|alive)\b/, ['Yes, as far as I know.', 'I was this morning.'], 1, 'odd'],
  [/are you (secretly |really |actually |maybe |just )*(a |an |the )?(robot|alien|ghost|computer|ai|vampire|zombie|machine|bot|spy|actor|program|chatbot|cat|dog|wizard|superhero)\b/, ["No! I'm a human being, as far as I know.", 'No, just a regular person.'], 1, 'odd'],
  [/^(please )?((can|could|will|would) you )?(please )?(just )?(jump|run|dance|squat|do (a|some|ten) |touch (your|the) (toes|floor|ceiling)|stand on|climb|sing|cartwheel)/, ["I'd rather stay in the chair, if it's all the same to you.", "Let's not, doctor."], 1, 'odd'],
  [/(speak|talk) (up|louder|slower|more slowly)|say that again|repeat that/, ['Sure, sorry. Is this better?'], 1],
  [/^(please )?((can|could|will|would) you )?(please )?(just )?(touch|stand|sit|smile|wave|nod|blink|close|open|lift|raise|move|turn|look|lean|stick|squeeze|roll|take off|take a (deep )?breath|take a seat|relax|clap|wink|wiggle|cough|hold|follow|count)\b(?!.*\b(hurt|pain|worse|better|when|how|if|what)\b)/, ['Sure. Like this?', 'All right, doctor.', 'Okay, there you go.'], 1],
  [/(can|may|could) i (examine|listen to|have a look|look at|check|touch|press|feel|take your)|i (would like|am going|want|need) to (examine|listen to|check|look at|take your)/, ['Go ahead, doctor.', 'Sure, whatever you need.'], 1],
  [/who is (the |your )?(president|king|queen|prime minister|governor)/, ["I try not to talk politics at the doctor's."], 1, 'chat'],
  [/(scared|afraid|frightened|terrified) of (spiders?|snakes?|heights?|the dark|ghosts?|dogs?|needles?|flying|clowns?|mice|water)/, ["Can't say I love them, but I manage.", "No, that doesn't bother me."], 1, 'chat'],
  [/\b(joke|make me laugh|something funny)\b/, ["I only know bad ones, and they're long."], 0, 'chat'],
  [/\b(stupid|ugly|idiot|fat|dumb|you (smell|stink)|hate you|shut up|boring|liar|loser|moron|bastard|fuck\w*|shit\w*|bitch\w*|asshole)\b/, ["That's not very nice, doctor.", 'Excuse me?', "I didn't come here for that."], 0],
  [/\b(love|like) you\b|marry me|go out with me|are you single|(handsome|beautiful|cute|attractive|pretty)\b/, ["That's kind of you, but let's stick to why I'm here."], 0],
  [/^i (really )?(like|love) your|you look (good|great|nice|well|lovely)|nice (tie|shirt|hair|shoes|to see)/, ["Thank you, that's kind of you."], 0],
  [/do you (like|trust|know) me\b|am i (a )?(good|nice|bad|doing)/, ["You seem all right so far, doctor."], 0],
  [/what time is it|what is the time|got the time/, [() => `About ${new Date().toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' })}, I think.`], 1],
  [/what (day|date) is (it|today)|what is (the date|today|the day)|today s date/, [() => `It's ${new Date().toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' })}.`], 1],
  [/what (year|month) is (it|this)/, [() => `${new Date().toLocaleDateString('en-US', { month: 'long', year: 'numeric' })}.`], 1],
  [/do you know (where|why) you are|where are (we|you)( right)?( now)?$/, ["At the clinic, talking to you."], 1],
  [/\b(weather|raining|snowing|sunny|cold outside|hot outside)\b/, ["It was all right when I came in.", "I didn't notice much, to be honest."], 1, 'chat'],
  [/are you (feeling )?(hungry|thirsty)/, ['Not really, no.'], 0, 'chat'], [/are you (feeling )?(happy|bored|sleepy|angry|cold|hot|comfortable|nervous|drunk|busy|lonely|sad)$/, ["I'm all right, thanks."], 0, 'chat'],
  [/are you (listening|there|awake|paying attention)|can you (hear|see|understand) me/, ["Yes, I'm listening."], 0], [/are you (sure|certain|serious|lying|telling the truth)|is that true/, ["Yes, doctor, I'm sure."], 0],
  [/ghosts?|aliens?|ufos?|santa|astrology|horoscope|bigfoot|magic/, ["I've never seen any proof of that."], 0, 'chat'], [/believe in god|religio\w*|church|mosque|temple|pray|faith/, ["I keep that to myself, mostly."], 0],
  [/^(is|are|does|do|can) (your|the) (pain|heart|chest|stomach|belly|headache|discomfort|lungs?|liver|brain) (an? )?(purple|green|pink|yellow|sing\w*|danc\w*|talk\w*|glow\w*|magic\w*|electric\w*|fly|haunted|angry|sad|happy|bark\w*|meow\w*|famous|invisible)$/, ["No, I wouldn't describe it that way.", "I'm not quite sure what you mean by that."], 1, 'odd'],
  [/(is|are) there (an? |any )?(cats?|dogs?|birds?|monkeys?|frogs?|fish|spiders?|elephants?|aliens?|robots?|bananas?|little m[ae]n|people|ghosts?) in(side)? (your|you)/, ['I hope not.', 'Not that I know of.'], 1, 'odd'],
  [/\b(my|our) .{0,20}\b(died|passed away|is dead)\b/, ["Oh. I'm sorry to hear that."], 1],
  [/(think i am|am i) an? .{0,10}(doctor|physician)/, ['You seem all right so far, doctor.'], 1],
  [/(like|love|hate|enjoy) (hospitals|doctors|needles)/, ['Nobody does, do they?'], 1],
  [/how many (fingers|toes) do you/, ['Ten, last time I counted.'], 1, 'odd'], [/how many (eyes|ears|hands|feet|arms|legs|noses?|heads?) do you/, ['The usual number, doctor.'], 1, 'odd'],
  [/meaning of life/, ["If you find out, let me know."], 0, 'chat'], [/vaccin\w*|immuni[sz]\w*|\bjabs?\b|flu shot|booster/, ["I'd have to check. I don't keep track of my shots."], 0], [/blood (type|group)/, ["I couldn't tell you. I never learned it."], 0],
  [/your (phone|email|number|password|address|salary|income|social security)|how much (do you (earn|make)|money)/, ["I'd rather give that to the front desk."], 0], [/who do you (vote|support)|politic\w*|election/, ["I'd rather not get into that here."], 0, 'chat'],
];

export function makeChat(kase, tidy) {
  const me = kase.person || {}, my = me.body || 'my', ways = MANNER[me.manner] || { };
  // One answer per question, so asking again gives the same one.
  const line = (t, options, kind) => { const o = pick(options, t); return pick(ways.open || [''], `${t}o`) + (typeof o === 'function' ? o() : o) + (kind ? pick(ways[kind] || (kind === 'taste' && ways.chat) || [''], `${t}k`) : ''); };
  const from = (rows, t) => { const r = rows.find(r => r[0].test(t)); return r && { say: line(t, r[1], r[3]), mood: r[3] ? 'warm' : 'calm' }; };

  // Plainly about something outside the case: answered before the medical topics get a chance to misread it.
  function first(t, raw) {
    const own = (me.life || []).find(([re]) => re.test(t)); if (own) return { say: [].concat(own[1])[0], mood: 'warm' };
    const sum = /(?:what(?:'?s| is)|how much is|calculate)\s+(\d{1,4})\s*(\+|-|x|\*|plus|minus|times)\s*(\d{1,4})/i.exec(raw);
    if (sum) { const a = +sum[1], b = +sum[3], big = a > 20 || b > 20; return { say: line(t, [big ? "I'd need a calculator for that." : `${/\+|plus/i.test(sum[2]) ? a + b : /-|minus/i.test(sum[2]) ? a - b : a * b}.`]), mood: 'warm' }; }
    const like = /\b(?:made (?:out )?of|(?:feel|feels|taste|tastes|smell|smells|look|looks|sound|sounds) like) (?:an? )?(.+)/.exec(t);
    if (like && ASK.test(t) && !/^(what|how)\b/.test(t) && !NOT_SILLY.test(like[1])) return { say: line(t, ["No, I wouldn't describe it that way.", "I'm not quite sure what you mean by that.", "That's not how I'd put it, no."], 'odd'), mood: 'calm' };
    const any = from(ANYONE.filter(r => r[2]), t); if (any) return any;
    const part = PARTS.exec(t)?.[1];
    if (part && FEEL.test(t.replace(part, '')) && !me.own?.test(part) && !/\b(the (pain|pressure|discomfort|feeling)|it|go|goes|going|spread\w*|radiat\w*|travel\w*|move|moves|point|show|put|chest|arms?|jaw|back pain|legs?|ankles?|calf|calves|stomach|swallow\w*)\b/.test(t) && !(part === 'throat' && /burn/.test(t)) && !(part === 'skin')) {
      const many = MANY.test(part), sore = part === 'throat';
      return { say: line(t, [`No, ${my} ${part} ${many ? 'are' : 'is'} fine.`, `No, nothing wrong with ${my} ${part}.`, `${cap(my)} ${part}? No, no trouble there.`], 'no'), mood: 'calm', part: true, note: sore ? ['ros.ent', 'Sore throat'] : null };
    }
    return null;
  }

  // Nothing in the case matched. `lost` marks a question that may have been a real one.
  function rest(t, raw) {
    const is = (options, kind, more) => ({ say: line(t, options, kind), mood: kind === 'chat' ? 'warm' : 'calm', ...more }), q = raw.includes('?') || ASK.test(t); let m;
    if (!/[a-z0-9]/.test(t) || t.split(' ').every(w => /[bcdfghjklmnpqrstvwxz]{5}/.test(w))) return is(["Sorry, I didn't catch that.", 'Sorry, could you say that again?']);
    const known = from(ANYONE, t); if (known) return known;
    const no = q && DENY.find(r => r[0].test(t)); if (no) return is([`No, no ${no[1]}.`], 'no', { note: no[2] ? [no[2], no[3]] : null });
    if (!q) return t.split(' ').length <= 2 && !/^(ok\w*|i see|right|good\w*|great|fine|sure|hm+|mm+|yes|yeah|no|alright|all right|perfect|well|interesting|really|i know|got it|of course|very good|nice|understood|excellent|exactly|lol|haha\w*)\b/.test(t) ? is([`“${cap(t)}”? What about it?`]) : is(['Okay, doctor.', 'Right, doctor.', 'All right.']);
    if ((m = /\b(?:do|does|have|has) (?:you|your \w+) (?:have|got) (?:an? |any )?(.+)/.exec(t)) && PARTS.test(m[1])) return is(['Yes, last time I checked.'], 'odd');
    if (CLINICAL.test(t)) return is(["I'm not sure I follow. Could you put it another way?", 'How do you mean, doctor?'], '', { lost: true });
    if ((m = /\b(?:do|did) you (?:really |actually |even |also )?(like|love|enjoy|hate|dislike) (.+)/.exec(t))) {
      const x = thing(m[2]) || 'that', taste = hash(x.replace(/s$/, '')) % 3; // the same taste every time
      return is([(/hate|dislike/.test(m[1]) ? [`No, I like ${x}.`, `I wouldn't say that. I can take ${x} or leave it.`, `I'm not keen on ${x}, no.`] : [`Yes, I like ${x}.`, `I don't mind ${x}.`, `Not really. I'm not keen on ${x}.`])[taste]], 'taste');
    }
    if ((m = /\b(?:prefer|rather) (.+?) or (.+)/.exec(t) || /^(?:what about )?(\w+) or (\w+)$/.exec(t))) return is([`${cap(thing(pick([m[1], m[2]], t)) || 'the first one')}, I suppose.`], 'chat');
    if ((m = /favou?rite (.+)/.exec(t))) return is([`I don't think I have a favorite ${thing(m[1].replace(/ (is|do|of|to)\b.*/, '')) || 'one'}.`, `Favorite ${thing(m[1].replace(/ (is|do|of|to)\b.*/, '')) || 'one'}? I'd have to think about that.`], 'chat');
    if (/\b(would you like|do you want|can i (get|offer|give) you|fancy an?)\b/.test(t)) return is(["No thanks, I'm all right."]);
    if (/\b(have|did) you (ever|once)\b|\bhave you (been|seen|read|tried|met)\b/.test(t)) return is(['No, I never have.', "Not that I can remember."], 'taste');
    if (/\b(can you|do you know how|are you (good|able))\b/.test(t)) return is(['A little, but not well.', "I've never really tried."], 'taste');
    if (/\b(do you (have|own)|have you got)\b/.test(t)) return is(["No, I don't.", 'No, not me.'], 'taste');
    if (/\b(do you (think|believe|agree|feel)|what do you think|your opinion)\b/.test(t)) return is(["I've never given it much thought.", "I don't have a strong opinion on that."], 'chat');
    if (/^(what|who) (is|was|are|were) (?!.*\byour?\b)|^who (won|made|invented|discovered)|capital of|^how (far|tall|big|old|deep|many) (?!.*\byou)|^why (is|are|do|does) (?!.*\byou)/.test(t)) return is([].concat(me.unknown || ["I couldn't tell you that one."]), 'chat');
    if (/^(who|what|which|where|when|whose)\b/.test(t)) return is(['Nothing comes to mind, to be honest.', "I'd have to think about that one."], 'chat');
    if (/^why\b/.test(t)) return is(["I couldn't tell you why."], 'chat');
    if (/^how (many|much|often|long)\b/.test(t)) return is(["I've never counted."], 'chat');
    if (/^(how|tell|describe|show)\b/.test(t)) return is(["There's not much to tell, really."], 'chat');
    if (t.split(' ').length <= 2 && !ASK.test(t)) return is([`“${cap(t)}”? What about it?`]);
    return is(['No, not really.', "No, I don't think so."], 'chat');
  }

  // A reply that Claude worded: what the question asked about, if he plainly said no.
  const denied = (question, say) => { const r = /^(no|nope|not|never)\b/.test(tidy(say)) && DENY.find(r => r[2] && r[0].test(tidy(question))); return r ? [r[2], r[3]] : null; };
  return { first, rest, denied, again: t => pick(ways.again || ['As I said. '], t) };
}
