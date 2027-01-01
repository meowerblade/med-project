import * as K from '../js/cases/chest-pain.js';import {makeInterview} from '../js/interview.js';
const T=`Hello Mr Brooks, I'm Dr Smith|intro
Can you confirm your name and date of birth please?|name dob
What brings you in today?|open
hi what brings you here|open
So, what's been going on?|open
How can I help you today?|open
Can you tell me more about the pain?|more
Tell me about this discomfort|more
When did it start?|onset
How long have you had this pain?|onset
How long has this been going on|onset
Did it come on suddenly or gradually?|onset
What were you doing when it started?|onset
Where is the pain?|site
Where exactly do you feel it?|site
Can you point to where it hurts?|site
What does it feel like?|character
How would you describe the pain?|character
Is it sharp or dull?|character
Is it a burning pain?|character
Does it feel tight or heavy?|character
Does the pain go anywhere else?|radiation
Does it spread to your arm or jaw?|radiation
Does it radiate?|radiation
do you feel it anywhere else|radiation
Does it move to your back?|back
Is it a tearing pain?|back
On a scale of 1 to 10 how bad is it?|severity
How severe is the pain|severity
How bad does it get at its worst?|worst
How long does it last?|duration
How long does each episode last?|duration
Is it constant or does it come and go?|duration
How often do you get it?|frequency
How many times a day does it happen?|frequency
Has it been getting worse?|pattern
Has it changed over time?|pattern
Is it getting worse or better?|pattern
What makes it worse?|worse
Does anything bring it on?|worse
Does it come on with exercise?|worse
Is it worse when you climb stairs?|worse
What makes it better?|better
Does anything relieve it?|better
Does it go away when you rest?|better
Does rest help?|better
Does it ever happen at rest?|rest
Have you had pain while sitting still?|rest
Do you get it when you are resting?|rest
Does it wake you up at night?|rest
When was the last time you had it?|lastone
When was the last episode?|lastone
Do you have any pain right now?|now
Are you in pain now?|now
Is it hurting at the moment?|now
Have you ever had this before?|before
Has this happened before?|before
Any other symptoms?|anyother
Do you notice anything else with it?|anyother
Any shortness of breath?|breath
Do you get breathless?|breath
Do you sweat with it?|sweat
Any nausea or vomiting?|nausea
Any palpitations?|palpitations
Did you feel dizzy or pass out?|faint
Any fever, cough or leg swelling?|fever cough swelling
Is it worse when you take a deep breath?|pleuritic
Does it hurt when you breathe in?|pleuritic
Does it change with position?|positional
Is it better when you lean forward?|positional
Is it worse lying down?|positional
Does it hurt if I press on your chest?|tender
Is your chest tender to touch?|tender
Did you injure your chest?|injury
Is it related to food?|reflux
Do you have heartburn?|reflux
Do you get short of breath lying flat?|orthopnea
How many pillows do you sleep with?|orthopnea
Do you wake up at night short of breath?|orthopnea
Any recent long flights or surgery?|clotrisk
Have you travelled recently?|clotrisk
Do you have pain in your legs when you walk?|legwalk
Have you been more tired than usual?|fatigue
Any weight loss?|weight
How is your sleep?|sleep
Do you have any medical conditions?|pmh
Any past medical history?|pmh
Do you have high blood pressure?|bp
Do you have diabetes or high cholesterol?|diabetes cholesterol
Have you ever had a heart attack?|heart
Any history of heart disease?|heart
Any history of stroke or blood clots?|stroke clots
Have you had any surgeries?|surgery
Have you ever been hospitalized?|surgery
What medications do you take?|meds
Are you taking any medicines?|meds
Do you take your medication every day?|adherence
Do you ever miss a dose?|adherence
Do you take anything over the counter?|otc
Do you take any other medications?|otc
Do you take Viagra or anything similar?|edmeds
Any problems with erections?|edmeds
Do you take any medicines as needed?|edmeds
Do you have any allergies?|allergy
Are you allergic to any medications?|allergy
What happened when you took it?|allergyhow
Any family history of heart disease?|family
Does anyone in your family have heart problems?|family
How old was he when he died?|dadage
Is your father alive?|father
Did your mother have diabetes?|mother
Do you smoke?|smoking
How many a day?|smokefollow
Have you tried to quit?|quit
Do you drink alcohol?|alcohol
How much?|alcfollow
Do you use any recreational drugs?|drugs
Have you ever used cocaine?|drugs
What do you do for a living?|job
Who do you live with?|home
Are you married?|home
Do you exercise?|exercise
How is your diet?|diet
Are you under a lot of stress?|stress
What do you think is causing this?|ideas
Is there anything you're worried about?|concerns
What concerns you the most?|concerns
What were you hoping I could do for you today?|expect
How does this affect your daily life?|impact
Is there anything else you'd like to tell me?|anyelse
What happened last night?|nightmore
I'm so sorry to hear about your father|empathy
That must have been frightening|empathy
So let me summarize: you have had chest pressure for three weeks, worse on stairs|summary
I think you need to go to the emergency department|emergency
Do you have any alergies?|allergy
do you smoek|smoking
whats ur occupation|job
What's you name?|name
what is yor name|name
what's you're name|name
what is you first name|name
what is you age|dob
what's you job|job
Thank you|bye
Do you like football?|
Do you have any pain in your arms?|radiation
Does stress bring it on?|worse
How far can you walk before it starts?|impact
Do you feel your heart racing?|palpitations
Any chest pain in the past?|before
Does it hurt more after eating?|reflux
Do you have asthma?|organs
Have you lost weight?|weight
Any blood in your stool?|gi
What time did you eat last?|
Good morning, my name is Dr Selim, I'll be looking after you today|intro
Could I have your name please|name
Hi Daniel, what can I do for you?|open
Tell me what's been happening|open
And when did you first notice it?|onset
How many weeks has this been happening?|onset
Did the pain start suddenly?|onset
Could you show me where it hurts|site
Is the pain on the left side or the middle?|site
What sort of pain is it?|character
Would you say it's a squeezing or pressure type of feeling?|character
Does the pain travel to your shoulder or neck?|radiation
Does it go to your back?|back
Rate your pain out of 10|severity
And how long do the episodes last?|duration
How long before it goes away?|duration
How frequently does it happen?|frequency
Are the episodes becoming more frequent?|pattern
Is it happening with less activity than before?|pattern
Do you get it when walking uphill?|worse
Does anything trigger the pain?|worse
Is there anything that helps with the pain?|better
Have you taken anything for it?|better
Does it stop when you sit down?|better
Do you get pain even when you're not doing anything?|rest
Has it ever come on while you were relaxing or sleeping?|rest
Any episodes at night?|rest
Tell me about the most recent episode|lastone
Do you have the pain now?|now
How are you feeling right now?|now
Did you feel sick or vomit?|nausea
Do you feel lightheaded?|faint
Have you noticed any swelling in your ankles?|swelling
Any problems breathing?|breath
Are you able to sleep flat at night?|orthopnea
Does coughing or breathing make it worse?|pleuritic
Any heartburn, acid reflux, or trouble swallowing?|reflux
Have you had a cold recently?|fever
Do you have any other health problems?|pmh
Are you diabetic?|diabetes
Has a doctor ever told you that you have high cholesterol?|cholesterol
Any problems with your heart in the past?|heart
Have you ever seen a cardiologist?|heart
Have you had an ECG before?|heart
Any kidney or liver problems?|organs
Have you ever had an operation?|surgery
Are you on any regular medications?|meds
What dose?|
Do you take your blood pressure pills regularly?|adherence
Do you take aspirin or ibuprofen?|otc
Any herbal supplements or vitamins?|otc
How is your sex life?|edmeds
When did you last take it?|edwhen
Any drug allergies?|allergy
What kind of reaction did you have?|allergyhow
Did anyone in your family die young?|family
Are your parents still alive?|family
What did your father die of?|dadage
Do you have any brothers or sisters?|siblings
Did any of your relatives have a heart attack before 55?|family
Have you ever smoked?|smoking
How long have you been smoking?|smokefollow
Would you like to stop smoking?|quit
How much alcohol do you drink in a week?|alcohol
Do you do any drugs?|drugs
What's your job?|job
Who's at home with you?|home
Do you have a good support system at home?|home
Do you work out?|exercise
What do you usually eat?|diet
Do you have any idea what might be causing this?|ideas
Is anything worrying you in particular?|concerns
What are your expectations from today's visit?|expect
Has this stopped you from doing anything?|impact
Do you have any questions for me?|anyelse
Is there anything I've missed?|anyelse
I understand how worrying this must be|empathy
I can see this is difficult for you|empathy
Just to make sure I understood, you've had chest tightness for three weeks|summary
I'd like to call an ambulance|emergency
Does the pain get worse with stairs or walking?|worse
Any bleeding problems?|gi
Do you bruise easily?|gi
Any trouble urinating?|urine
How's your mood been?|mood
Do you snore?|sleep
Are you under stress at work?|stress
How many cups of coffee do you drink?|diet
Do you get chest pain when you exercise?|worse
What medications does your wife take?|
Do you ever wake up gasping for air?|orthopnea
Has anyone in your family had a stroke or diabetes?|family`.split('\n').map(l=>l.split('|'));
const iv=makeInterview(K);let bad=0;for(const [q,w] of T){const r=iv.ask(q);if(r.topics.join(' ')!==w){bad++;console.log(`${q}\n   want ${w||'-'}  got ${r.topics.join(' ')||'-'}  :: ${r.say.slice(0,90)}`)}}
const ids=new Set(K.marks.flatMap(m=>m.items.map(i=>i.id))),tc=new Set(K.topics.flatMap(t=>t.covers||[t.id]));
console.log(bad,'of',T.length,'wrong; unreachable marks',[...ids].filter(i=>!tc.has(i)),'topics w/o mark',[...tc].filter(i=>!ids.has(i)),'beats typos',K.topics.flatMap(t=>t.beats||[]).filter(b=>!K.topics.some(t=>t.id===b)));
const r=iv.result();console.log(r.keysGot,r.keys,r.allGot,r.all,r.missedKeys.map(x=>x.id));
