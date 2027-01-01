// Diagnoses the player can submit, across specialties, and other names for them. The list is the same for every case,
// so it gives nothing away. One line each: id | name shown | other names, separated by ;
const LIST = `
acs|Acute coronary syndrome|acs;coronary syndrome
unstable-angina|Unstable angina|ua;crescendo angina;new onset angina;rest angina;preinfarction angina;worsening angina
nstemi|Heart attack without ST elevation (NSTEMI)|nstemi;non stemi;non st elevation mi;non st elevation myocardial infarction;non st segment elevation myocardial infarction
mi|Heart attack (myocardial infarction)|heart attack;myocardial infarction;mi;ami;myocardial infarct;cardiac infarction;coronary thrombosis
stemi|Heart attack with ST elevation (STEMI)|stemi;st elevation mi;st elevation myocardial infarction;st segment elevation myocardial infarction
stable-angina|Stable angina|angina;angina pectoris;exertional angina;chronic coronary syndrome;coronary artery disease;cad;ischemic heart disease;ischaemic heart disease;ihd;coronary heart disease
vasospastic-angina|Vasospastic (Prinzmetal) angina|vasospastic angina;prinzmetal angina;prinzmetals angina;variant angina;coronary spasm;coronary vasospasm;cocaine induced chest pain
aortic-dissection|Aortic dissection|dissection;dissecting aneurysm;dissecting aortic aneurysm;thoracic aortic dissection;aortic tear
aortic-stenosis|Aortic stenosis|as;aortic valve stenosis
aaa|Abdominal aortic aneurysm|aaa;ruptured aaa;ruptured aortic aneurysm;triple a
pe|Pulmonary embolism|pe;pulmonary embolus;lung clot;blood clot in the lung;clot in the lung;pulmonary thromboembolism
dvt|Deep vein thrombosis|dvt;deep venous thrombosis;blood clot in the leg;leg clot
pericarditis|Pericarditis|inflammation of the pericardium
tamponade|Cardiac tamponade|tamponade;pericardial tamponade
myocarditis|Myocarditis|
endocarditis|Infective endocarditis|endocarditis;bacterial endocarditis
heart-failure|Heart failure|chf;congestive heart failure;cardiac failure;hf;left ventricular failure;lvf;pulmonary edema;pulmonary oedema
hcm|Hypertrophic cardiomyopathy|hcm;hocm;hypertrophic obstructive cardiomyopathy
af|Atrial fibrillation|af;afib;a fib
arrhythmia|Arrhythmia|svt;supraventricular tachycardia;palpitations;tachycardia
hypertensive-crisis|Hypertensive emergency|hypertensive crisis;malignant hypertension
pad|Peripheral artery disease|pad;pvd;peripheral vascular disease;claudication;intermittent claudication
pneumonia|Pneumonia|cap;community acquired pneumonia;chest infection;lower respiratory tract infection;lrti
pneumothorax|Pneumothorax|collapsed lung;tension pneumothorax;punctured lung
pleurisy|Pleurisy|pleuritis;pleural effusion
asthma|Asthma|asthma attack;asthma exacerbation
copd|COPD|chronic obstructive pulmonary disease;emphysema;chronic bronchitis;copd exacerbation
bronchitis|Acute bronchitis|bronchitis
tb|Tuberculosis|tb;pulmonary tuberculosis;pulmonary tb
lung-cancer|Lung cancer|bronchial carcinoma;lung carcinoma
covid|COVID-19|covid;covid 19;coronavirus
flu|Influenza|flu
urti|Common cold|cold;urti;upper respiratory tract infection;viral uri
gerd|Acid reflux (GERD)|gerd;gord;reflux;acid reflux;heartburn;gastroesophageal reflux;gastroesophageal reflux disease;gastro oesophageal reflux disease;esophagitis;oesophagitis;reflux esophagitis;indigestion;dyspepsia
esophageal-spasm|Esophageal spasm|esophageal spasm;oesophageal spasm;diffuse esophageal spasm;esophageal dysmotility
esophageal-rupture|Esophageal rupture (Boerhaave)|boerhaave;boerhaave syndrome;esophageal perforation;oesophageal rupture;esophageal rupture
pud|Peptic ulcer disease|pud;peptic ulcer;stomach ulcer;gastric ulcer;duodenal ulcer;ulcer
perforated-ulcer|Perforated ulcer|perforated peptic ulcer;perforation;perforated viscus
gastritis|Gastritis|
biliary-colic|Biliary colic (gallstones)|biliary colic;gallstones;cholelithiasis;gallbladder disease
cholecystitis|Cholecystitis|gallbladder inflammation;acute cholecystitis
cholangitis|Cholangitis|ascending cholangitis
pancreatitis|Pancreatitis|
hepatitis|Hepatitis|viral hepatitis
appendicitis|Appendicitis|acute appendicitis;inflamed appendix;ruptured appendix;perforated appendix
mesenteric-adenitis|Mesenteric adenitis|mesenteric lymphadenitis
diverticulitis|Diverticulitis|
gastroenteritis|Gastroenteritis|stomach flu;food poisoning;stomach bug
bowel-obstruction|Bowel obstruction|intestinal obstruction;small bowel obstruction;sbo;large bowel obstruction
crohns|Crohn's disease|crohn;crohns;crohn disease;terminal ileitis
uc|Ulcerative colitis|uc;ibd;inflammatory bowel disease;colitis
ibs|Irritable bowel syndrome|ibs;irritable bowel
celiac|Celiac disease|celiac;coeliac;coeliac disease
colon-cancer|Colorectal cancer|colon cancer;bowel cancer;rectal cancer
mesenteric-ischemia|Mesenteric ischemia|mesenteric ischaemia;bowel ischemia;ischemic bowel
constipation|Constipation|
hernia|Hernia|inguinal hernia;strangulated hernia;hiatal hernia;hiatus hernia
kidney-stone|Kidney stone|kidney stones;renal colic;ureteric colic;renal stone;nephrolithiasis;ureteric stone;urolithiasis
uti|Urinary tract infection|uti;cystitis;bladder infection;urine infection
pyelonephritis|Pyelonephritis|kidney infection
aki|Acute kidney injury|aki;kidney failure;renal failure;acute renal failure
bph|Enlarged prostate|bph;benign prostatic hyperplasia;prostatic hyperplasia
testicular-torsion|Testicular torsion|torsion of the testicle
ectopic|Ectopic pregnancy|ectopic;tubal pregnancy
ovarian-torsion|Ovarian torsion|torsion of the ovary;adnexal torsion
ovarian-cyst|Ovarian cyst|ruptured ovarian cyst;cyst rupture
pid|Pelvic inflammatory disease|pid;salpingitis
endometriosis|Endometriosis|
miscarriage|Miscarriage|spontaneous abortion;threatened miscarriage
preeclampsia|Pre-eclampsia|preeclampsia;pre eclampsia;eclampsia
mittelschmerz|Ovulation pain|mittelschmerz
stroke|Stroke|cva;cerebrovascular accident;ischemic stroke;ischaemic stroke;brain attack
tia|Transient ischemic attack|tia;mini stroke;transient ischaemic attack
sah|Subarachnoid hemorrhage|sah;subarachnoid;subarachnoid haemorrhage;brain aneurysm;ruptured aneurysm;ruptured cerebral aneurysm;ruptured berry aneurysm
subdural|Subdural hematoma|subdural;subdural haematoma;sdh;subdural hemorrhage;subdural bleed
ich|Bleeding in the brain|intracerebral hemorrhage;intracranial hemorrhage;brain bleed;hemorrhagic stroke;haemorrhagic stroke
meningitis|Meningitis|bacterial meningitis;viral meningitis
encephalitis|Encephalitis|
migraine|Migraine|migraines;migraine headache
tension-headache|Tension headache|tension type headache;stress headache
cluster-headache|Cluster headache|
brain-tumor|Brain tumor|brain tumour;brain cancer;space occupying lesion;intracranial mass;raised intracranial pressure
temporal-arteritis|Giant cell arteritis|temporal arteritis;gca
cvst|Cerebral venous sinus thrombosis|cvst;cerebral venous thrombosis;sinus thrombosis
glaucoma|Acute glaucoma|glaucoma;angle closure glaucoma;acute angle closure
sinusitis|Sinusitis|sinus infection
epilepsy|Seizure or epilepsy|seizure;epilepsy
ms|Multiple sclerosis|ms
parkinsons|Parkinson's disease|parkinsons;parkinson;parkinson disease
dementia|Dementia|alzheimers;alzheimer disease;alzheimers disease
vertigo|Benign positional vertigo|bppv;vertigo;benign paroxysmal positional vertigo;labyrinthitis
msk-chest-pain|Chest wall pain|musculoskeletal;musculoskeletal pain;musculoskeletal chest pain;msk;msk pain;costochondritis;muscle strain;pulled muscle;chest wall strain;rib fracture;broken rib
back-strain|Back strain|low back pain;mechanical back pain;lumbar strain
disc|Herniated disc|slipped disc;sciatica;disc prolapse;herniated disk
cauda-equina|Cauda equina syndrome|cauda equina
osteoarthritis|Osteoarthritis|arthritis;oa;degenerative joint disease
ra|Rheumatoid arthritis|ra;rheumatoid
gout|Gout|gouty arthritis;pseudogout
septic-arthritis|Septic arthritis|joint infection
fracture|Fracture|broken bone
t2dm|Type 2 diabetes|diabetes;diabetes mellitus;t2dm;type 2 diabetes mellitus;hyperglycemia;hyperglycaemia
t1dm|Type 1 diabetes|t1dm;type 1 diabetes mellitus
dka|Diabetic ketoacidosis|dka;ketoacidosis
hypoglycemia|Low blood sugar|hypoglycemia;hypoglycaemia
hyperthyroidism|Hyperthyroidism|overactive thyroid;graves;graves disease;thyrotoxicosis
hypothyroidism|Hypothyroidism|underactive thyroid;hashimoto;hashimotos;hashimoto thyroiditis
addisons|Adrenal insufficiency|addisons;addison disease;addisons disease;adrenal crisis
anemia|Anemia|anaemia;iron deficiency;iron deficiency anemia
leukemia|Leukemia|leukaemia;blood cancer
lymphoma|Lymphoma|hodgkin lymphoma;hodgkins
sepsis|Sepsis|septicemia;septic shock;blood poisoning
mono|Infectious mononucleosis|mono;glandular fever;ebv
strep|Tonsillitis|strep throat;pharyngitis;sore throat;tonsilitis
malaria|Malaria|
hiv|HIV infection|hiv;aids
shingles|Shingles|herpes zoster;zoster
cellulitis|Cellulitis|skin infection
eczema|Eczema|dermatitis;atopic dermatitis
anaphylaxis|Allergic reaction|anaphylaxis;allergy
panic|Panic attack or anxiety|panic attack;panic disorder;panic;anxiety;anxiety disorder;generalized anxiety disorder;anxiety attack
depression|Depression|major depression;major depressive disorder;mdd
cfs|Chronic fatigue syndrome|cfs;me cfs
`;
export const DIAGNOSES = LIST.trim().split('\n').map(l => { const [id, name, also] = l.split('|'); return { id, name, also: also ? also.split(';') : [] }; });
export const nameOf = id => DIAGNOSES.find(d => d.id === id)?.name || id;

const FILLER = /\b(acute|a|an|the|likely|probable|possible|suspected|most|maybe|query|rule out|ro)\b/g;
const flat = s => s.toLowerCase().replace(/\(.*?\)/g, ' ').replace(/['’]s\b/g, 's').replace(/['’]/g, '').replace(/[^a-z0-9]+/g, ' ').trim();
const plain = s => flat(s).replace(FILLER, ' ').replace(/\s+/g, ' ').trim() || flat(s);
const NAMES = DIAGNOSES.flatMap(d => [d.name, ...(d.name.match(/\((.*?)\)/) || []).slice(1), ...d.also].map(n => [plain(n), d.id]));
function apart(a, b) { // how many letters differ
  let row = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) { const next = [i]; for (let j = 1; j <= b.length; j++) next[j] = Math.min(next[j - 1] + 1, row[j] + 1, row[j - 1] + (a[i - 1] !== b[j - 1])); row = next; }
  return row[b.length];
}
// The diagnosis a player means, in any common wording or with a slip in the spelling. null if it is not one we know.
export function recognize(text) {
  const t = plain(text || ''); if (!t) return null;
  const same = NAMES.find(([n]) => n === t); if (same) return same[1];
  const close = NAMES.filter(([n]) => n.length > 5).map(([n, id]) => ({ id, d: apart(t, n), max: n.length > 9 ? 2 : 1 })).filter(c => c.d <= c.max).sort((a, b) => a.d - b.d);
  if (close.length && !close.some(c => c.d === close[0].d && c.id !== close[0].id)) return close[0].id;
  const within = NAMES.filter(([n]) => n.length > 2 && ` ${t} `.includes(` ${n} `)).sort((a, b) => b[0].length - a[0].length)[0]; // "inferior STEMI"
  return within ? within[1] : null;
}
