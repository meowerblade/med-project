// Case 1: Mr. Daniel Brooks, chest discomfort. DRAFT: waiting for a doctor's medical approval.
// Everything the patient can say is in this file. To correct the medicine, edit `say`; to teach him another way
// of being asked something, add to `ask`. Questions arrive in lower case, without punctuation, with "don't" as "do not".
//
// Topic fields
//   ask      patterns that mean this question        say      his answer (a list = first, then when asked again)
//   no       what he denies, so "any fever, cough or chills?" gets one answer: "No fever, cough or chills."
//   covers   lines on the mark sheet it earns (its own id if left out; [] for none)
//   group    subject, so a bare "how much?" can follow on     after    only counts right after that subject
//   beats    topics to ignore when this one matches too
const today = new Date(), AGE = 56, had = today.getMonth() > 2 || (today.getMonth() === 2 && today.getDate() >= 14);
const born = today.getFullYear() - AGE - (had ? 0 : 1);

export const sheet = {
  name: 'Mr. Daniel Brooks', short: 'Mr. Brooks', age: AGE, sex: 'man', reason: 'Chest discomfort',
  // The Personal Info and Vitals panels show these rows as they are. Add a row, such as ['Address', '...'], and it appears.
  personal: [['Full name', 'Daniel Brooks'], ['Age', `${AGE}`], ['Sex', 'Male'], ['Occupation', 'Operations manager at a warehouse'], ['Marital status', 'Married']],
  vitals: [['Blood pressure (BP)', '152/94 mmHg'], ['Heart rate (HR)', '84, regular'], ['Respiratory rate (RR)', '16'], ['Temperature', '98.2 °F (36.8 °C)'], ['Oxygen saturation (SpO2)', '97% on room air'], ['Pain score', 'Not recorded'], ['BMI', '31']],
  task: 'Take a full history. There is no time limit. Finish when you have what you need.',
};

export const jargon = { // said back to the doctor: patients do not know these words
  dyspnea: 'shortness of breath', dyspnoea: 'shortness of breath', orthopnea: 'breathless lying flat', orthopnoea: 'breathless lying flat', pnd: 'waking up breathless', 'paroxysmal nocturnal': 'waking up breathless',
  diaphoresis: 'sweating', diaphoretic: 'sweating', syncope: 'fainting', presyncope: 'nearly fainting', hemoptysis: 'coughing up blood', haemoptysis: 'coughing up blood', melena: 'black stools', emesis: 'vomiting',
  claudication: 'leg pain on walking', edema: 'swelling', oedema: 'swelling', 'myocardial infarction': 'heart attack', angina: 'chest pain from the heart', dyslipidemia: 'high cholesterol', hyperlipidemia: 'high cholesterol',
  dysphagia: 'trouble swallowing', odynophagia: 'pain on swallowing', pyrosis: 'heartburn', pleuritic: 'worse on breathing in', dysuria: 'burning when passing urine', nocturia: 'getting up at night to urinate', polyuria: 'passing a lot of urine',
  polydipsia: 'being very thirsty', retrosternal: 'behind the breastbone', substernal: 'behind the breastbone', exertional: 'brought on by activity', comorbidities: 'other medical conditions', cva: 'stroke', 'deep vein thrombosis': 'blood clot in the leg', dvt: 'blood clot in the leg',
};

export const topics = [
  // ---------- opening and manner ----------
  { id: 'greet', ask: [/^(hi|hello|hey|good (morning|afternoon|evening))\b/, /nice to meet you|pleased to meet you/], say: ['Hello, doctor.', 'Hello.'], covers: [], mood: 'warm', soft: true },
  { id: 'intro', ask: [/\b(i am|my name is|this is|it is) (dr|doctor)\b/, /\bmy name is\b/, /\bi am (the|your|a|one of the) .{0,20}(doctor|physician|gp)\b/, /\bi will be (looking after|seeing|taking care of) you/], say: ['Nice to meet you, doctor.'], mood: 'warm', beats: ['greet'] },
  { id: 'name', ask: [/your (full |first |last )?names?\b/, /what (should|can|may|do) i call you/, /\bare you (mr |mister )?(daniel|brooks)/, /\b(confirm|check|verify) (your )?(name|identity|who)/], say: 'Daniel Brooks. Dan is fine.', covers: ['identity'], mood: 'warm' },
  { id: 'dob', ask: [/date of birth|birth ?da(y|te)|\bdob\b|when were you born/, /how old are you|your age\b|what age are you/], say: `March 14, ${born}. I'm ${AGE}.`, covers: ['identity'] },
  { id: 'howru', ask: [/^are you (ok|okay|all right|alright|fine)$/, /how are you( doing| feeling)?( today)?$/, /how have you been( feeling)?$/], say: "I've been better, to be honest.", covers: [], soft: true },
  { id: 'consent', ask: [/(is that|that) (ok|okay|alright|all right)( with you)?|do you mind if|may i ask|can i ask you (some|a few)|i (would like|am going|want) to ask you (some|a few)/], say: 'Sure, go ahead.', covers: [], soft: true },
  { id: 'open', ask: [/^(what is|tell me) your (problem|complaint|trouble)|complain(ing)? (of|about)|^what hurts|^(chest )?(pain|discomfort)$/, /what (brings|brought|has brought) you/, /how (can|may) i help/, /what can i (do|help)/, /what (seems to be|is) the (problem|matter|trouble|issue)|what.{0,6} been going on|is going on$/, /what is (wrong|going on|bothering you|troubling you)/, /why (are you here|have you come|did you come|you came)/, /(reason for|purpose of) (your|the|this) visit/, /what (made|makes) you come/, /chief complaint|tell me why you/, /what happened$/], group: 'pain', mood: 'uneasy', beats: ['worse', 'onset'],
    say: "I've been getting this discomfort in my chest, on and off. My wife finally made me come in." },
  { id: 'more', ask: [/tell me (more|a (bit|little) more|about) ?(about )?(it|that|this|(the|your|this) (chest|pain|discomfort|symptoms?|problem))?$/, /(tell|describe|walk) me (what|how|through)( has| is)? ?(been )?(happen|going on|it|that)/, /can you (tell me more|elaborate|explain more)/, /in your own words/, /^go on$|^please continue|^please go on/], group: 'pain',
    say: ['Well, the first time I was at work, about three weeks ago, carrying a box up the stairs. I had to stop and sit down. It has kept coming back since.', "That's about how it goes. What else do you want to know?"], covers: ['open', 'onset'] },

  // ---------- the pain ----------
  { id: 'onset', ask: [/^(and )?since how|at that time$|were you doing/, /when did (it|this|that|the|your|all|these|you).{0,40}(start|begin|first|notice)/, /how long (have|has|ago).{0,50}(had|having|been|going|get|this|start|begin|pain)/, /(when|how) (was|is) the first (time|episode)|first (time|episode|noticed?|start|happen)/, /since when|how long ago|how many (days|weeks|months)|when it (started|began)|what were you doing when/, /(start|come|came|began|begin) (on )?(suddenly|gradually|all of a sudden|slowly)|(sudden|gradual)(ly)?\b.{0,20}(sudden|gradual|onset|start)?/, /\bonset\b/], group: 'pain',
    say: 'About three weeks ago. I was carrying a box up the stairs at work. It builds up over a minute or two, it doesn\'t hit me all at once.' },
  { id: 'site', ask: [/^(and )?where( exactly)?$/, /where (is|was|are|do|does|did|exactly|in|about).{0,40}(it|pain|discomfort|feel|hurt|chest|located|ache)?/, /(point|show me|put (your|a) (finger|hand))/, /which (part|side|area)|what part of|location of|(left|right) side|(in|at) the (middle|cent(er|re))/], not: /else|spread|live|work|go to|travel|born/, group: 'pain', gesture: 'chest',
    say: 'Right here, in the middle, behind the breastbone. I can\'t put one finger on it, it\'s more the size of my fist.' },
  { id: 'character', ask: [/does it (burn|stab|squeeze|ache)|like (a )?(knife|weight|burn\w*|stab\w*)/, /what (does|did|do|is|was) (it|the|this|that|your).{0,30}(feel like|like)$/, /what (kind|type|sort) of (a )?(pain|discomfort|feeling|sensation)/, /describe (it|the|this|that|your)/, /how (does|did|would you) (it|the pain|you|this).{0,20}(feel|describe)/, /\b(sharp|dull|burning|stabbing|crushing|squeezing|tight(ness)?|pressure|heavy|heaviness|aching|throbbing|cramping|quality|character)\b/], not: /blood pressure|high pressure|heartburn/, group: 'pain', gesture: 'chest', mood: 'uneasy',
    say: "It's not really a pain. It's a pressure, a tightness, like something heavy is sitting on my chest." },
  { id: 'radiation', ask: [/(arms?|jaw|neck|shoulders?) (hurt|ache|sore)/, /(go|goes|going|move|moves|moving|spread|spreads|spreading|travel|travels|traveling|travelling|radiat\w*|shoot|shoots) (to )?(anywhere|elsewhere|somewhere|any|up|down|into|to (your|the|any|other|another)|from|around)/, /\b(spread|radiat)\w*/, /(feel|have|get|pain|hurt|discomfort).{0,30}(anywhere|somewhere) else|elsewhere/, /(pain|discomfort|feel|hurt|ache|numb\w*|tingl\w*).{0,25}\b(arms?|jaw|neck|shoulders?)\b/, /\b(arm|jaw|neck|shoulder) (pain|discomfort|ache)/], group: 'pain',
    say: 'Sometimes it goes down my left arm, and up into my jaw.' },
  { id: 'back', ask: [/\b(tear|tearing|ripping|rip)\b/, /(to|in|through) (your|the) back\b|back pain|shoulder ?blades?/], no: 'tearing feeling or pain in my back', covers: ['tearing'], group: 'pain', beats: ['character', 'radiation'], say: 'No, nothing tearing, and nothing in my back.' },
  { id: 'severity', ask: [/^is (it|the pain) (very )?(severe|bad|strong|intense)$/, /(scale|out of (10|ten)|(1|one|zero|0) (to|through) (10|ten)|rate (it|the|your|this))/, /how (bad|severe|strong|intense|painful)|severity/], group: 'pain', say: 'Usually a six out of ten.' },
  { id: 'worst', ask: [/\b(worst|worse) (it has|it is|one|episode|ever|pain|time)\b|at its worst|(most|really) severe (one|episode)/], group: 'pain', covers: ['severity', 'rest'], beats: ['severity', 'worse'], mood: 'uneasy',
    say: "Last night was the worst, maybe an eight. I was only watching TV, and it lasted a good 25 minutes." },
  { id: 'duration', ask: [/on and off|off and on|^(and )?(for )?how long$|how many minutes/, /how long (does|do|did|will|would|is|was) (it|each|the|an?|they|this|that|these|every|one)/, /how long.{0,30}(last|episode|go(es)? away|stay)/, /\b(lasts?|lasting) (for )?(how|long|minutes|hours|seconds)/, /duration|(constant|continuous)( or|ly)?|(come|comes) and go(es)?|all the time|there all/], group: 'pain', beats: ['onset', 'better'],
    say: 'It comes and goes. Usually about five minutes, then it eases off once I stop.' },
  { id: 'frequency', ask: [/how (often|frequent\w*|many times|many episodes)/, /every ?day|daily|times (a|per) (day|week)|frequency/, /how many (attacks|times|of these)/], not: /exercis|drink|smok|alcohol|take|tums|ibuprofen|cigar/, group: 'pain', covers: ['pattern'],
    say: 'At first it was maybe twice a week. Now it\'s nearly every day.' },
  { id: 'pattern', ask: [/(getting|got|gotten|become|becoming|been) (any )?(worse|better|more|less)/, /(chang(e|ed|ing)|progress\w*|same) (over|since|at all|as|in|every|each)?/, /(worse|better) (over|since|than|lately|recently|or)/, /less (activity|effort|exertion)|more (easily|often|frequent)/, /over the (last|past) (few |three |3 )?(days|weeks)/, /how has it (been|changed)/], not: /what (makes|make)|anything (makes|that make)|weight|appetite|breath in|lying|tired|energy/, group: 'pain', beats: ['worse', 'better', 'frequency'], covers: ['pattern'],
    say: "It's getting worse. At first it took heavy lifting. Now one flight of stairs, or walking a block, will set it off." },
  { id: 'worse', ask: [/when does (it|the pain|this) (come|happen|start|occur)|what time of|(do|did) you have to stop/, /uphill|up a hill/, /what (makes|make|brings|bring|triggers?|causes?|sets|worsens|aggravates|provokes)/, /(anything|something|activities|things).{0,30}(worse|bring|brings|trigger|triggers|set it off|sets it off|cause|causes|aggravat\w*|worsen\w*|provok\w*)/, /makes? it worse|bring(s)? it on|sets? it off|aggravat\w+|precipitat\w+|provok\w+/, /(with|during|on|when you|after|by) (exercise|exert\w*|activity|physical activity|(you )?walk(ing)?|running|climb(ing)?|stairs|effort|exercising|exert yourself|lift(ing)?|work)/, /stress(ed)? .{0,20}(bring|worse|trigger)|cold (air|weather)/], not: /go away|better|relie|breath/, group: 'pain', covers: ['exertion'], beats: ['frequency'],
    say: "Anything physical. Stairs, lifting, walking fast. Cold air makes it worse too." },
  { id: 'better', ask: [/(better|improve\w*|ease\w*|relieved) (with|by|on|at|after) rest/, /what (makes|make|relieves|helps|eases|do you do).{0,30}(better|away|reliev|help|ease|pain|stop)/, /(anything|something).{0,30}(better|help|helps|relieve\w*|ease|eases|go away|alleviat\w*)/, /makes? it better|reliev\w+|alleviat\w+|go(es)? away|(does|did) (rest|resting|stopping|sitting)|(when|if) you (rest|stop|sit)/, /(tried|take|taken|taking) (anything|something|any).{0,20}(for (it|the|this)|help|pain)/], group: 'pain', beats: ['worse', 'otc', 'meds'], covers: ['relief'],
    say: 'Stopping and sitting down helps. I tried Tums, because I figured it was heartburn, but they did nothing.' },
  { id: 'rest', ask: [/(at|while|when|during|with|even).{0,14}(rest\b|resting|sitting|doing nothing|relaxing|still|asleep|sleeping|sleep|in bed|lying in bed)/, /(wake|wakes|woke|waken|awaken\w*).{0,20}(you|up|from|at night)|(at|during the) night\b/, /without (any )?(activity|exert\w*|exercise|effort|doing)/, /not (doing anything|active|exert\w*|moving)/], not: /breath|better|help|go away|when you (stop|sit)|pillow|urinat|pee|bathroom|how (many|much|well)/, group: 'pain', beats: ['worse', 'better', 'duration', 'frequency'], mood: 'uneasy',
    say: 'Last night, yes. I was just sitting watching TV and it came on by itself. It lasted about 25 minutes and I broke out in a cold sweat. That scared me.', covers: ['rest', 'sweat'] },
  { id: 'lastone', ask: [/(last|latest|most recent) (time|episode|one|attack)|when (was|did).{0,30}(last|latest|most recent)( happen| have| get| feel)?$/, /last night|yesterday|(about|happened) (last|that) night/], not: /doctor|check|physical|eat|meal|viagra|sildenafil|take|took|hospital/, group: 'pain', beats: ['open', 'more', 'rest', 'onset', 'howru', 'duration'], mood: 'uneasy',
    say: 'Last night. I was just sitting watching TV and it came on by itself. It lasted about 25 minutes and I broke out in a cold sweat. That scared me.', covers: ['rest', 'sweat'] },
  { id: 'now', ask: [/^are you (in|having) (any )?pain$|^(is it|does it) (still )?hurt(ing)?$/, /(right now|at the moment|currently|at this moment|\bnow\b).{0,30}$/, /(have|having|feel|feeling|in) (any |the |it |that )?(chest )?(pain|discomfort|it) (now|today|as we speak)/], not: /medic|smok|take|taking|until now|work|live|drink|worse|how long/, group: 'pain', beats: ['howru', 'site', 'severity', 'frequency'],
    say: "No, not right now. I feel all right just sitting here." },
  { id: 'before', ask: [/(ever|before).{0,30}(had|have|felt|happen\w*|experienced?).{0,30}(this|like this|similar|before|chest pain|it before|the past)/, /(happened|had (this|it|chest pain)) before|similar (episodes?|pain|symptoms?|problem)|in the past/], not: /medical|surg|conditions?|your heart|heart (attack|disease|problem)|operat|smok/, group: 'pain', beats: ['onset'],
    say: 'Never, not before these last three weeks.' },

  // ---------- with the pain ----------
  { id: 'anyother', ask: [/(any|other|associated|accompanying|else).{0,20}(symptoms?|complaints?|feelings?)( with| along| when| at| during|$)|other problems?$/, /(notice|feel|felt|get|happens?) (anything|something) else|what else (do you|did you|happens|have you)/, /comes? with it|along with (it|the)/], not: /medical|health problems|heart problems|kidney|family/, group: 'pain', covers: ['breath'],
    say: 'I get short of breath with it. That\'s the main thing.' },
  { id: 'breath', ask: [/short(ness)? of breath|breathless\w*|out of breath|(trouble|difficulty|hard|problems?|difficult) (with |in )?(to )?breath\w*|catch your breath|winded|\bsob\b/, /(breathing|breath) (ok|okay|difficult|problem|fine|normal)|how is your breathing/], group: 'pain', say: 'Yes, I get short of breath when it comes on. It settles when the pressure settles.' },
  { id: 'sweat', ask: [/sweat\w*|clammy/], group: 'pain', say: 'I did last night. A cold sweat, my shirt was damp.' },
  { id: 'nausea', ask: [/nause\w*|sick to your stomach|queasy/, /vomit\w*|throw(ing)? up|threw up/], say: 'I felt a little sick to my stomach last night. I didn\'t throw up.' },
  { id: 'palpitations', ask: [/palpitat\w*|heart (racing|beating|pounding|flutter\w*|skip\w*|race|beat)|racing heart|skip\w* (a )?beats?|irregular (heart)?beat/], no: 'racing or fluttering heartbeat', say: "No, I haven't noticed my heart racing or fluttering." },
  { id: 'faint', ask: [/faint\w*|pass(ed|ing)? out|black(ed|ing)? out|los(t|e|s) (of )?consciousness|collaps\w*/, /diz\w*|light ?headed\w*|vertigo/], no: 'fainting or dizziness', say: "No, I haven't fainted or felt dizzy." },
  { id: 'pleuritic', ask: [/(breath\w*|inhal\w*) (in|deep\w*)|deep breath|when you (breathe|cough|inhale)|taking a breath|worse.{0,12}(breathing|coughing|breath)|(breathing|coughing).{0,12}(worse|hurt)/], no: 'change when I breathe in', beats: ['breath', 'cough', 'worse', 'pattern', 'better'], say: "No, breathing in deep doesn't change it." },
  { id: 'positional', ask: [/(position|positions|posture|lean\w*|lying (down|flat|on)|lie (down|flat)|bend\w*|mov(e|ing) (your|around|certain|a certain)|chang\w+ position)/], not: /breath|pillow|heartburn/, no: 'change with position', beats: ['worse', 'better', 'pattern', 'rest'], say: "No, it's the same whether I sit, lie down or lean forward." },
  { id: 'tender', ask: [/(press\w*|push\w*|touch\w*|tender\w*|sore\w*)( on| to| over| it| when| there| your|$)/], not: /pressure/, no: 'soreness when I press on it', beats: ['worse', 'site'], say: "No, it doesn't hurt when I press on it." },
  { id: 'injury', ask: [/injur\w*|trauma|hit your|\bfall(en)?\b|\bfell\b|accident|pull\w* a muscle|strain\w*|hurt yourself|blow to/], no: 'injury', say: 'No, no injury.' },
  { id: 'reflux', ask: [/heart ?burn|reflux|indigestion|\bgerd\b|acid|sour taste|after (eating|a meal|meals|food|spicy|you eat)|(related|relation|anything) to (food|eating|meals)|burp\w*|belch\w*|swallow\w*/], group: 'pain', beats: ['character', 'worse'], say: 'I get heartburn now and then after spicy food, but that\'s a burn in my throat. This is different. And no trouble swallowing.' },

  // ---------- heart failure, lungs, clots, infection ----------
  { id: 'orthopnea', ask: [/how many pillows|pillows?|breath\w* .{0,20}(lying|lie|flat|bed|sleep)|(lying|lie) (down |flat ).{0,25}breath/, /wak\w+ .{0,20}(breath|gasping|short of|air)/, /sleep flat/], no: 'trouble breathing lying flat', beats: ['breath', 'positional', 'rest', 'pleuritic', 'sleep'], say: 'No, one pillow, and I don\'t wake up short of breath.' },
  { id: 'swelling', ask: [/swell\w*|swollen/, /(calf|calves|leg|legs|ankles?) .{0,12}(pain|tender|red|sore|hurt)|pain in (your|the|either|one) (calf|calves|leg|legs)/], no: 'leg swelling or calf pain', beats: ['tender'], say: 'No swelling, and no pain in my calves.' },
  { id: 'clotrisk', ask: [/(long|recent) (flight|travel|trip|car|drive|journey)|travel\w*|\bflown\b|flights?\b|been on a (plane|flight)/, /bed ?rest|immobili\w*|(recent|recently).{0,14}(surgery|operation|hospital)/], not: /\bstairs\b|(does|pain|it) .{0,8}travel|flight of/, no: 'long trips or recent surgery', beats: ['surgery', 'radiation'], say: 'No long trips, no recent surgery, nothing like that.' },
  { id: 'cough', ask: [/\bcough\w*|phlegm|sputum|mucus/, /(cough\w*|spit\w*) .{0,8}blood/, /wheez\w*/], no: 'cough', say: 'No cough, and no blood.' },
  { id: 'fever', ask: [/fever\w*|temperature|chills|night sweats/, /recent (illness|infection|cold|flu|virus)|been (sick|ill) (recently|lately)|\bflu\b|\bcovid\b|had a cold/], no: 'fever or recent infection', beats: ['sweat'], say: 'No fever, no chills. I haven\'t been sick lately.' },
  { id: 'legwalk', ask: [/(legs?|calf|calves) .{0,25}(walk|walking|exercise)|cramp\w*/], no: 'leg pain when I walk', beats: ['swelling', 'worse', 'character'], say: "No, my legs are fine when I walk. It's my chest that stops me." },

  // ---------- general review ----------
  { id: 'fatigue', ask: [/tired\w*|fatigue\w*|energy|exhaust\w*|worn out/], say: "I've been more tired than usual these last couple of weeks.", covers: ['general'] },
  { id: 'weight', ask: [/weight|appetite|eating (ok|okay|well|normally|less)/], say: 'My appetite is fine. My weight is about 215, and it hasn\'t changed lately.', covers: ['general'] },
  { id: 'gi', ask: [/stool|bowel|\bpoop\b|black .{0,8}(stool|poop)|tarry|blood in your|diarrh\w*|constipat\w*|(belly|stomach|abdom\w*|tummy) (pain|ache|problem|issue)|bleed\w*|ulcers?\b|bruis\w*/], no: 'stomach ulcers, bleeding or black stools', say: 'No, never had an ulcer or any bleeding, and my stools are normal.', covers: ['bleeding'] },
  { id: 'urine', ask: [/urin\w*|\bpee(ing)?\b|water ?works|bathroom at night|prostate/], no: 'trouble passing urine', say: 'No, no trouble there.', covers: ['general'] },
  { id: 'neuro', ask: [/headaches?|vision|eyesight|(weak|numb)(ness)?\b|speech|tingling/], no: 'headaches, weakness or vision problems', say: 'No headaches, no weakness, and my vision is fine.', covers: ['general'] },
  { id: 'mood', ask: [/depress\w*|anxi\w*|your mood|panic|feeling (down|low)|mental health/], no: 'depression or panic attacks', say: 'No, I\'ve never had panic attacks or depression. I\'m a bit worried about this, that\'s all.', covers: ['general'] },
  { id: 'sleep', ask: [/(how|are) .{0,12}(sleep|sleeping)|sleep (well|ok|okay|apnea|problems?)|snor\w*|sleeping (ok|okay|well)/], beats: ['rest'], say: 'I sleep all right, about six hours. My wife says I snore.', covers: ['general'] },

  // ---------- past history ----------
  { id: 'seen', ask: [/(see|seen|saw|visit\w*|been to|talk\w* to|spoke\w* to) (a|any|another|your|the) (other )?(doctor|physician)|other doctors?/], not: /what does|family/, covers: [], say: 'No, you\'re the first one I\'ve talked to about this.' },
  { id: 'pmh', ask: [/^(any )?(chronic |other )?(diseases?|illness(es)?)$/, /(medical|health) (conditions?|problems?|issues?|history|illness\w*)|past (medical )?history|(any|other|chronic|long ?term|existing) (conditions?|illness\w*|diseases?|diagnos\w*)|diagnosed with/, /(been|being) treated for|see (a|your) doctor for|how is your (general )?health|(otherwise|generally) healthy/], not: /family|parents?|father|mother|brother|run/, group: 'pmh', covers: ['bp'],
    say: 'High blood pressure, for about eight years. I think that\'s the main one.' },
  { id: 'bp', ask: [/\bhtn\b|high bp|your bp/, /blood pressure|hypertensi\w*/], not: /family|father|mother|take|medic|pill|tablet/, group: 'bp', beats: ['character'], say: 'Yes, high blood pressure, for about eight years. I don\'t check it at home.' },
  { id: 'cholesterol', ask: [/cholesterol|lipids?|statins?/], not: /family/, group: 'chol', say: 'They told me it was high two years ago and wanted me on a statin. I never started it.' },
  { id: 'diabetes', ask: [/(have|got) sugar|\bdm\b/, /diabet\w*|blood sugar|sugar (level|problem)|high sugar/], not: /family|father|mother|parents?|brother/, say: 'Not diabetes. They called it borderline at my last blood test, about two years ago.' },
  { id: 'heart', ask: [/is your heart (ok|okay|fine|healthy)|(done|had) any (tests?|scans?)|any (tests|investigations) (done|before)/, /heart (attack|disease|problems?|trouble|condition|failure|murmur|issues?)|(cardiac|cardiovascular) (history|problems?|disease|issues?|conditions?)|\bstents?\b|(seen|see) a (cardiologist|heart)|(problems?|trouble|wrong|issues?) with your heart/, /\b(ekg|ecg|stress test|echo\w*|angiogram|catheter\w*|heart tests?)\b/], not: /family|father|mother|dad|mom|parents?|brother|sibling|relatives?|run|worried|think|afraid/, no: 'heart problems before', say: 'No, never any heart trouble before, and no heart tests that I remember.' },
  { id: 'stroke', ask: [/\bstrokes?\b|\btia\b|mini stroke/], not: /family|father|mother|parents?|relatives?/, no: 'stroke', covers: ['vascular'], say: 'No, never had a stroke.' },
  { id: 'clots', ask: [/(blood )?clots?\b|pulmonary embol\w*|clotting/], not: /family|father|mother/, no: 'blood clots', covers: ['clotrisk'], say: 'No, never had a blood clot.' },
  { id: 'organs', ask: [/kidney\w*|liver|asthma|\bcopd\b|lung (disease|problems?|condition)|emphysema|thyroid|cancer/], not: /family|father|mother|parents?/, no: 'kidney, lung, liver or thyroid problems, or cancer', covers: ['vascular'], say: 'No, nothing like that.' },
  { id: 'surgery', ask: [/surger\w*|surgical|operat(ion|ions|ed)\b|procedures?|under the knife/, /hospital(ized|ised|ization|s)?\b|admitted|\ber\b visit/], not: /recent|need|go to|send|going to/, say: 'Just my appendix, when I was 19. Never been in the hospital besides that.' },

  // ---------- medicines ----------
  { id: 'meds', ask: [/(medication|medicine|med|drug|pill|tablet|prescription)s?\b.{0,30}/, /(what|anything) (do|are) you (take|taking)|do you take anything|are you on anything|on any (treatment|regular)/], not: /recreational|street|illicit|illegal|allerg|abuse|over the counter|miss|skip|forget|every day|regularly|viagra|erect|sexual|blood thinner|your wife/, group: 'meds',
    say: 'Lisinopril, 20 milligrams, for my blood pressure.' },
  { id: 'adherence', ask: [/(miss|skip|forget|remember|run out|stopped).{0,30}(dose|doses|pill|pills|medic\w*|tablets?|it|them|take|taking)?/, /(take|taking) (it|them|your .{0,25}|the .{0,20}) ?(every ?day|regularly|as prescribed|daily|consistently|properly)|how often do you take|are you taking (it|your)|complian\w*|adheren\w*/], not: /missed work|skip\w* (a )?beat|viagra|stop\w* when/, group: 'meds', beats: ['meds', 'frequency', 'bp'], say: 'Honestly, I miss it two or three days a week.' },
  { id: 'otc', ask: [/over the counter|\botc\b|supplements?|vitamins?|herbal\w*|painkillers?|pain (killers?|relievers?|meds?|pills?)|ibuprofen|advil|motrin|aleve|naproxen|nsaids?|tylenol|aspirin|remedies|without a prescription/, /(any|take) (other|else).{0,14}(medic\w*|pills?|tablets?|drugs?|taking|take)|anything else (that )?you (take|are taking|use)|other (medic\w*|pills?)/], not: /allerg/, group: 'otc', beats: ['meds', 'better', 'anyelse'],
    say: 'Ibuprofen for my knee, most days. And Tums lately. No vitamins, no aspirin.' },
  { id: 'edmeds', ask: [/viagra|sildenafil|cialis|tadalafil|levitra|erect\w*|\bed\b (med|pill|drug)\w*|sexual\w*|\bsex\b|sex life|libido|in the bedroom|impoten\w*|intimacy/, /as needed|occasional\w* (medic\w*|pill|take|use)|(take|use|taking) .{0,20}(occasionally|once in a while|now and then|sometimes)/], group: 'ed', beats: ['meds', 'otc', 'frequency', 'smoking'],
    say: "Well... I do take Viagra now and then. I should have said. The last one was the night before last." },
  { id: 'edwhen', after: 'ed', ask: [/when|how (long ago|often|many|much)|last (time|one|dose|take|took)|what dose/], beats: ['onset', 'lastone', 'frequency', 'duration'], covers: ['edmeds'], say: 'The night before last, a 50 milligram pill. I use it maybe twice a month.' },
  { id: 'allergy', ask: [/allerg\w*|(bad )?reactions? to/], not: /what (happened|happens|kind of reaction)/, group: 'allergy', beats: ['meds', 'otc'], say: 'Penicillin. I got a rash from it as a kid.' },
  { id: 'allergyhow', after: 'allergy', ask: [/what (happened|happens|kind|type|sort|was)|how (bad|severe|did)|reaction|rash|breath|swell/], beats: ['open', 'severity', 'breath', 'swelling', 'character', 'allergy'], covers: ['allergy'], say: 'Just an itchy rash. No swelling and no trouble breathing.' },

  // ---------- family ----------
  { id: 'family', ask: [/family (history|members?)?|run(s)? in (your|the) family|relatives?|parents|hereditary|genetic/], not: /(do you have|have|your) (a )?family$|live with/, group: 'family', beats: ['pmh', 'heart', 'diabetes', 'bp', 'cholesterol', 'stroke', 'clots', 'organs'], mood: 'uneasy',
    say: 'My dad died of a heart attack at 52. My mom is 80 and has diabetes.' },
  { id: 'father', ask: [/\b(father|dad)\b/], not: /worr/, group: 'family', beats: ['family', 'heart', 'pmh', 'diabetes', 'bp', 'dob'], covers: ['family'], mood: 'uneasy', say: 'He died of a heart attack. He was 52.' },
  { id: 'dadage', after: 'family', ask: [/how old (was|were)|what age|at what age|when did (he|your)|(what|how) did (he|your)/], beats: ['dob', 'onset', 'father'], covers: ['family'], mood: 'uneasy', say: 'He was 52. It was a heart attack, it was very sudden.' },
  { id: 'mother', ask: [/\b(mother|mom|mum)\b/], group: 'family', beats: ['family', 'heart', 'pmh', 'diabetes'], covers: ['family'], say: 'She\'s 80. She has diabetes, but no heart trouble.' },
  { id: 'siblings', ask: [/\b(brothers?|sisters?|siblings?)\b/], group: 'family', beats: ['family', 'heart', 'pmh'], covers: ['family'], say: 'One older brother, 59. He has high blood pressure, nothing with his heart.' },

  // ---------- social ----------
  { id: 'smoking', ask: [/smok\w*|cigar\w*|tobacco|nicotine|vap(e|ing)|\bpacks?\b/], group: 'smoking', say: "Yeah. About a pack a day, since I was 20." },
  { id: 'smokefollow', after: 'smoking', not: /drink|alcohol|coffee|exercis|sleep/, ask: [/^(and )?(how (much|many|long|often)|since when|for how long|when did you start|what age)/, /per day|a day/], beats: ['onset', 'frequency', 'duration', 'dob', 'smoking'], covers: ['smoking'], say: 'A pack a day, since I was 20. So 36 years.' },
  { id: 'quit', ask: [/(quit\w*|stop|give up|cut down|cutting down) ?(smoking|cigarettes)?$/, /(tried|try|want|like|ready|thought|thinking|considered|willing|interested).{0,20}(quit|quitting|stop smoking|stopping smoking|giving up|give up)/], not: /what|does it|pain|have to stop/, group: 'smoking', beats: ['smoking'], say: 'I quit for three months once. I know I should, and I\'d try again.' },
  { id: 'alcohol', ask: [/alcohol\w*|\bdrink(s|ing|er)?\b|beers?|wine|liquor|booze/], group: 'alcohol', say: 'A few beers on the weekend, four or five in all.' },
  { id: 'alcfollow', after: 'alcohol', ask: [/^(and )?how (much|many|often)|per (week|day)|a (week|day)|ever felt|cut down/], beats: ['frequency', 'quit'], covers: ['alcohol'], say: 'Four or five beers over a weekend. Nothing during the week.' },
  { id: 'drugs', ask: [/(recreational|street|illicit|illegal|other|party) (drugs?|substances?)|cocaine|marijuana|cannabis|\bweed\b|amphetamine\w*|\bmeth\b|heroin|substance|use (any )?drugs|do (any )?drugs|drug use|stimulants?/], no: 'cocaine or other drugs', beats: ['meds', 'otc'], say: 'No, never. No cocaine, nothing like that.' },
  { id: 'job', ask: [/(do you|you do) .{0,10}for (a )?(living|work)|your (job|work|occupation|profession)|occupation|where do you work|do you work|are you (working|employed|retired)|what (work|job)/], say: "I'm the operations manager at a warehouse. Mostly a desk, but I end up lifting when we're short of people." },
  { id: 'home', ask: [/live (with|alone|at)|who (is|lives|do you live)|where do you live|(home|living) (situation|life|arrangements?)|married|(your|a) (wife|spouse|partner)|children|\bkids\b|support at home|at home/], not: /viagra|check|your wife (take|have|has)/, beats: ['family', 'site'], say: 'I live with my wife, Karen. We have two grown kids.' },
  { id: 'exercise', ask: [/(do you|you|how (much|often)|regular\w*|any) .{0,14}(exercise|physical activity|active|work out|gym|sports?)\b/, /physically active|exercise (regularly|at all|routine|habits?)/], not: /pain|worse|bring|come|happen|discomfort/, beats: ['worse', 'frequency', 'job'], covers: ['lifestyle'], say: 'Not really. I used to walk in the evenings, but I stopped because of this.' },
  { id: 'diet', ask: [/\bdiet\b|what (do|kind of food do) you (usually |normally )?eat|(your|usual) (food|meals|eating)|eating habits|salt\b|fast food|coffee|caffeine/], beats: ['weight', 'reflux', 'alcohol'], covers: ['lifestyle'], say: 'A lot of takeout, if I\'m honest. And three or four coffees a day.' },
  { id: 'stress', ask: [/stress\w*|pressure at work|under (a lot of )?pressure|\btense\b/], not: /stress test|bring|worse|trigger/, beats: ['character', 'job', 'mood', 'worse'], covers: ['lifestyle'], say: 'Work has been busy, we\'ve been short of staff since the fall.' },

  // ---------- his side of it ----------
  { id: 'ideas', ask: [/what do you think (is|it|this|might|may|could|has|the)|(your|any) (idea|ideas|thoughts?|theory)|(do you have|have you) .{0,14}(idea|thought).{0,20}(caus\w*|what|going)|what .{0,14}you think .{0,20}(caus\w*|going on|happening)/], beats: ['worse', 'open'], say: 'I was hoping it was heartburn, or a pulled muscle.' },
  { id: 'concerns', ask: [/worr(y|ied|ies|ying)|concern\w*|afraid|scar(ed|es)|(on|back of) your mind|fear\w*/], not: /do not (worry|be)|no need to|i am (worried|concerned)|understand|must be|must have|sounds/, beats: ['father', 'heart', 'anyelse', 'open', 'ideas'], mood: 'uneasy', say: 'My dad died of a heart attack at 52. I\'m 56. I think about that.' },
  { id: 'expect', ask: [/(hoping|hope|expect\w*|want|like) .{0,24}(from (this|today|me|the)|today|me to do|i (can|could) do|for you|get out)|your expectations/], beats: ['open', 'quit'], say: 'I just want to know what it is, and get back to normal.' },
  { id: 'impact', ask: [/(affect\w*|impact\w*|interfer\w*|limit\w*|stop\w* you from|get\w* in the way).{0,40}(life|day|daily|work|activit\w*|you|doing|sleep|with)?/, /how (are you|have you been) (coping|managing)|(able|manage) to (do|work|walk)|what can you not do|how far can you walk|(day to day|daily) (life|activit\w*)/], beats: ['job', 'worse', 'pattern', 'better', 'rest', 'exercise', 'frequency', 'smoking', 'adherence'], covers: ['impact', 'pattern'], say: "I take the elevator now, and I've stopped my evening walks. A block or one flight of stairs is about my limit." },
  { id: 'anyelse', ask: [/(anything|something) (else|more|i have missed|i missed|we have not|we did not|you (would like|want) to)( you)?.{0,40}/, /(any|other) (other )?(questions?|concerns?)|(questions?) for me|did i miss/], not: /better|worse|symptom|with it|along|take|taking|notice/, group: 'tease', beats: ['open', 'concerns', 'more', 'adherence'], covers: ['close'],
    say: ['There is one thing. Karen told me to mention last night.', 'No, I think that\'s everything. Thank you, doctor.'], mood: 'uneasy' },
  { id: 'nightmore', after: 'tease', ask: [/^(and )?(what (happened|about)|tell me|what was|how so|go on|why|please|how long|when|what is it)/], beats: ['open', 'more', 'onset', 'duration', 'lastone', 'better'], covers: ['rest', 'sweat'], mood: 'uneasy',
    say: 'I was just sitting watching TV and the pressure came on by itself. It lasted about 25 minutes, and I broke out in a cold sweat. That scared me.' },

  // ---------- what a good doctor says, not asks ----------
  { id: 'empathy', ask: [/(i am|so) (so |very |really )?sorry|sorry (to hear|for your|about)|(must|sounds|can) (be|have been|like).{0,20}(hard|difficult|scary|frightening|worrying|tough|frighten\w*|stressful|awful|upsetting)|that sounds|i (can )?understand|i can (see|imagine)|(you are|you did).{0,24}right (thing )?(to|by) (come|coming)|glad you came|i can see why|take your time|we will (figure|take care|get)/], say: ['Thank you, doctor. I appreciate that.', 'Thanks.'], mood: 'warm', beats: ['concerns', 'impact', 'open', 'sweat', 'father', 'family', 'mother', 'worse', 'now'] },
  { id: 'summary', ask: [/(let me|i will|i would like to|i want to|can i|just to|to) (just )?(summari[sz]e|recap|go over|make sure i|check i|repeat (that )?back|review what)|so (you have|you are|you said|you told|you were|the|your|to).{30,}|did i (get|understand) (that|everything|it|you)|in summary|is that (right|correct)|have i got (that|this) right/], say: ['Yes, that\'s right.', 'Yes, that\'s right.'], solo: true },
  { id: 'emergency', ask: [/(call|calling) (an ambulance|911|ems)|ambulance|(go|going|send|sending|get|transfer\w*|need|want) .{0,20}(to )?(the )?(emergency|\ber\b|\bed\b|hospital)/], say: ['The hospital? Now? All right, doctor. If you think that\'s safest. Can I call Karen?'], mood: 'uneasy', covers: [], beats: ['surgery', 'empathy', 'edmeds'], solo: true },
  { id: 'bye', ask: [/^(thank you|thanks)|goodbye|\bbye\b|that is (all|everything)/], say: ['Thank you, doctor.'], covers: [], mood: 'warm', soft: true },
];

// ---------- the mark sheet ----------
// key: true marks what must not be missed in this case. why: shown when a key point was missed.
export const marks = [
  { title: 'Opening', items: [
    { id: 'intro', label: 'Introduced yourself' },
    { id: 'identity', label: 'Confirmed name or date of birth', key: true, why: 'Confirming identity comes before anything clinical.' },
    { id: 'open', label: 'Began with an open question', key: true, why: 'Let him tell it in his own words before the closed questions.' },
  ] },
  { title: 'The chest discomfort', items: [
    { id: 'onset', label: 'Onset: three weeks ago, on the stairs, builds over a minute or two', key: true, why: 'New symptoms within weeks are a warning by themselves. A sudden, maximal onset would point to aortic dissection instead.' },
    { id: 'site', label: 'Site: central, behind the breastbone, fist-sized', key: true, why: 'A diffuse area behind the breastbone suggests ischemia more than a spot he can point to.' },
    { id: 'character', label: 'Character: pressure, not really a pain', key: true, why: 'Patients often deny "pain". Pressure, squeezing, heaviness and tightness are the words that suggest ischemia.' },
    { id: 'radiation', label: 'Radiation: left arm and jaw', key: true, why: 'Spread to the arm and jaw supports a cardiac cause.' },
    { id: 'severity', label: 'Severity: usually 6 out of 10, 8 last night' },
    { id: 'duration', label: 'Duration: usually about five minutes', key: true, why: 'Minutes fits angina. Seconds, or constant for days, makes it less likely.' },
    { id: 'exertion', label: 'Brought on by stairs, lifting and cold air', key: true, why: 'Exertion is the trigger that best separates angina from other causes.' },
    { id: 'relief', label: 'Relieved by rest, not by antacids', key: true, why: 'Relief with rest fits angina. Relief with an antacid or nitroglycerin does not prove or exclude a cardiac cause.' },
    { id: 'pattern', label: 'Getting worse: now nearly daily, after one block or one flight', key: true, why: 'New angina that limits ordinary activity counts as unstable, even without pain at rest.' },
    { id: 'rest', label: 'Pain at rest last night for 25 minutes', key: true, why: 'This is the turning point of the case. Prolonged pain at rest is unstable angina until proven otherwise. He only says so if you ask about rest, his last episode, his worst episode, or if there is anything else.' },
    { id: 'now', label: 'No pain at this moment', key: true, why: 'Pain now changes how fast you must act.' },
    { id: 'before', label: 'Never had it before' },
  ] },
  { title: 'Other symptoms', items: [
    { id: 'breath', label: 'Short of breath with it', key: true, why: 'A common companion of ischemia, and also of pulmonary embolism.' },
    { id: 'sweat', label: 'Cold sweat last night', key: true, why: 'Sweating with chest discomfort raises concern for an acute coronary syndrome.' },
    { id: 'nausea', label: 'Mild nausea last night' },
    { id: 'faint', label: 'No fainting or dizziness', key: true, why: 'Fainting with chest pain suggests arrhythmia, dissection, embolism or aortic stenosis.' },
    { id: 'palpitations', label: 'No palpitations' },
    { id: 'orthopnea', label: 'No breathlessness lying flat or at night' },
    { id: 'swelling', label: 'No leg swelling or calf pain' },
    { id: 'legwalk', label: 'No leg pain on walking' },
    { id: 'general', label: 'General review, such as tiredness, weight, sleep or mood' },
  ] },
  { title: 'Ruling out other causes', items: [
    { id: 'tearing', label: 'No tearing pain or pain in the back (aortic dissection)', key: true, why: 'Dissection is the diagnosis you must not miss before anyone gives blood thinners.' },
    { id: 'pleuritic', label: 'Not worse on breathing in (embolism, pericarditis, pleurisy)', key: true, why: 'Pain on breathing in makes ischemia less likely and points to the lungs or pericardium.' },
    { id: 'clotrisk', label: 'No travel, surgery or past clots (embolism)' },
    { id: 'positional', label: 'Not changed by position (pericarditis)' },
    { id: 'reflux', label: 'Occasional heartburn, but this feels different' },
    { id: 'tender', label: 'Not sore to press (chest wall)' },
    { id: 'injury', label: 'No injury' },
    { id: 'cough', label: 'No cough or blood' },
    { id: 'fever', label: 'No fever or recent infection' },
  ] },
  { title: 'Past history and medicines', items: [
    { id: 'bp', label: 'High blood pressure for eight years', key: true, why: 'A major risk factor for coronary disease and for dissection.' },
    { id: 'cholesterol', label: 'High cholesterol, statin never started', key: true, why: 'He only mentions it if you ask by name.' },
    { id: 'diabetes', label: 'Borderline blood sugar', key: true, why: 'Diabetes raises coronary risk and can hide typical symptoms.' },
    { id: 'heart', label: 'No known heart disease', key: true, why: 'Known coronary disease would raise the likelihood straight away.' },
    { id: 'vascular', label: 'No stroke, kidney or lung disease' },
    { id: 'bleeding', label: 'No ulcer or bleeding' },
    { id: 'surgery', label: 'Appendix removed at 19' },
    { id: 'meds', label: 'Lisinopril 20 mg', key: true, why: 'Every history needs a medicines list.' },
    { id: 'adherence', label: 'Misses it two or three days a week' },
    { id: 'otc', label: 'Ibuprofen most days, over the counter', key: true, why: 'NSAIDs raise blood pressure and cardiovascular risk, and patients rarely list them unless asked.' },
    { id: 'edmeds', label: 'Viagra, last taken the night before last', key: true, why: 'Nitrates can drop the blood pressure dangerously within 24 hours of sildenafil (Viagra), or 48 hours of tadalafil. Always ask when the last one was.' },
    { id: 'allergy', label: 'Penicillin, a rash as a child', key: true, why: 'Allergies are asked in every history, with what the reaction was.' },
  ] },
  { title: 'Family and social', items: [
    { id: 'family', label: 'Father died of a heart attack at 52', key: true, why: 'A father or brother affected before 55, or a mother or sister before 65, counts as premature disease.' },
    { id: 'smoking', label: 'Smokes a pack a day since 20 (36 pack-years)', key: true, why: 'One of the strongest risk factors you can change.' },
    { id: 'quit', label: 'Willing to try quitting' },
    { id: 'drugs', label: 'No cocaine or other drugs', key: true, why: 'Cocaine can cause coronary spasm and infarction, and changes treatment.' },
    { id: 'alcohol', label: 'Four or five beers a week' },
    { id: 'job', label: 'Warehouse operations manager' },
    { id: 'home', label: 'Lives with his wife, Karen' },
    { id: 'lifestyle', label: 'Diet, exercise or stress' },
  ] },
  { title: 'His side of it, and closing', items: [
    { id: 'ideas', label: 'His idea: heartburn or a pulled muscle' },
    { id: 'concerns', label: 'His worry: dying like his father', key: true, why: 'Asking what worries him builds trust, and here it also brings out the family history.' },
    { id: 'expect', label: 'What he hopes for from the visit' },
    { id: 'impact', label: 'How it limits his day' },
    { id: 'empathy', label: 'Showed empathy', key: true, why: 'A short line is enough, such as "That must have been frightening."' },
    { id: 'summary', label: 'Summarized back to him' },
    { id: 'close', label: 'Asked if there was anything else', key: true, why: 'Here that question brings out last night\'s episode.' },
  ] },
];

export const lesson = {
  title: 'What this history adds up to',
  text: 'New chest pressure on exertion, worsening over three weeks, now with 25 minutes at rest and a cold sweat, in a smoker with high blood pressure, high cholesterol and a father who died at 52. This is a suspected acute coronary syndrome (unstable angina or a heart attack) even though he feels fine in the chair. In a US office he needs an ECG within 10 minutes and urgent transfer to the emergency department, ideally by ambulance, without waiting for office blood tests.',
  sources: [
    ['2021 AHA/ACC chest pain guideline, pocket guide', 'https://cdn-corpweb.heartflow.com/assets/docs/ACC_AHA_Guidelines_ChestPain_PocketGuide_2021.pdf'],
    ['AAFP summary of the chest pain guideline', 'https://www.aafp.org/afp/2023/0200/practice-guidelines-chest-pain-evaluation'],
    ['2025 ACC/AHA acute coronary syndromes guideline', 'https://www.hendrickhealth.org/documents/content/2025-ACC-AHA-Guideline-for-Management-of-ACS.pdf'],
    ['Merck Manual: unstable angina', 'https://www.merckmanuals.com/professional/cardiovascular-disorders/coronary-artery-disease/unstable-angina'],
    ['Merck Manual: risk factors for atherosclerosis', 'https://www.merckmanuals.com/professional/multimedia/table/risk-factors-for-atherosclerosis'],
  ],
};
