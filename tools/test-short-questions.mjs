import * as K from '../js/cases/chest-pain.js';import {makeInterview} from '../js/interview.js';
const iv=makeInterview(K);for(const q of `hey
how are you mr brooks
so tell me whats wrong
tell me about your pain
chest pain?
since when?
how long?
where?
how bad?
any radiation
what were you doing at that time
is it on and off
does it come with walking
do you have to stop
does it get better with rest
what about at night
did you take any medicine for it
any associated symptoms
do you feel tired
sob?
any past history
chronic diseases?
any diseases
dm or htn
are you a smoker
do you smoke or drink
any drugs
any surgical history
family history
is anyone in the family sick
do you take any drugs
are you allergic to anything
what do you work
how many children do you have
are you scared
okay
i see
can you speak louder
are you ok
what is your problem
what do you complain of
what hurts
does your arm hurt
did you see a doctor before
have you done any tests
is the pain severe
does it burn
is it like a knife
when does it come
what time of the day
did you vomit
any fever
how is your appetite
do you have sugar
are you in pain
is your heart ok`.split('\n')){const r=iv.ask(q);console.log((r.topics.join(',')||'-').padEnd(16),q,'=>',r.say.slice(0,70))}
