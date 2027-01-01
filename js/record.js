// The clinical history record: what the doctor has learned so far, and nothing else.
// A case lists its findings in `record`. A finding is written down only when its topic was asked about AND the proof is
// in the words the patient really said, so the record cannot run ahead of the conversation.
//
// One row of `record`: [topics, places, sign, label, detail, proof, options]
//   topics   ids that can bring it out        places   'section.field', one or more; see FORM below
//   sign     '+' has it, '-' denies it, '?' uncertain, '' plain information
//   label    the entry. Rows with the same place and label are one entry, and their details add up.
//   detail   extra words for that entry, or ''
//   proof    pattern his reply must match, in lower case without punctuation, with "don't" as "do not"
//   options  q: the doctor's question may hold the proof, for a bare "No, nothing like that."
//            extra: worth writing down, but not needed for a complete section
export const SOCRATES = [['site', 'Site'], ['onset', 'Onset'], ['character', 'Character'], ['radiation', 'Radiation'], ['associated', 'Associated symptoms'], ['timing', 'Timing'], ['worse', 'Exacerbating factors'], ['better', 'Relieving factors'], ['severity', 'Severity']];

const FORM = [
  ['pc', 'PC', 'Presenting Complaint', [['reason', 'Main reason for consultation'], ['symptoms', 'Main symptoms'], ['duration', 'Duration of the complaint'], ['views', 'Ideas, concerns and expectations']]],
  // A case whose main symptom is not a pain gives its own list of characteristics in `hpi`.
  ['hpi', 'HPI', 'History of Presenting Illness', kase => [...(kase.hpi || SOCRATES), ['other', 'Other presenting symptoms'], ['progression', 'Progression'], ['previous', 'Previous episodes'], ['events', 'Events surrounding onset'], ['tried', 'Treatments already attempted'], ['response', 'Response to treatment']]],
  ['assoc', 'Assoc', 'Associated Symptoms', [['pos', 'Positive symptoms'], ['neg', 'Negative symptoms'], ['const', 'Constitutional symptoms'], ['other', 'Other related symptoms']]],
  ['pmh', 'PMH', 'Past Medical History', [['conditions', 'Previous conditions'], ['chronic', 'Chronic illnesses'], ['admissions', 'Hospital admissions'], ['similar', 'Previous similar episodes'], ['infections', 'Significant infections'], ['childhood', 'Childhood illnesses']]],
  ['psh', 'PSH', 'Past Surgical History', [['ops', 'Operations'], ['dates', 'Dates'], ['reasons', 'Reasons for surgery'], ['complications', 'Surgical complications'], ['anaesthesia', 'Anaesthesia complications']]],
  ['drugs', 'DH', 'Drug History', [['current', 'Current medications'], ['dose', 'Doses and frequency'], ['stopped', 'Stopped or never started'], ['otc', 'Over the counter'], ['supplements', 'Supplements and herbal remedies'], ['previous', 'Previous treatments for this complaint']]],
  ['allergy', 'Allergies', 'Allergies', [['medicine', 'Medication allergies'], ['food', 'Food allergies'], ['other', 'Other allergies'], ['reaction', 'Reaction']]],
  ['family', 'FH', 'Family History', [['illness', 'Illnesses in the family'], ['hereditary', 'Hereditary conditions'], ['cardio', 'Cardiovascular disease'], ['diabetes', 'Diabetes'], ['cancer', 'Cancer'], ['neuro', 'Neurological or genetic conditions'], ['deaths', 'Age and cause of death']]],
  ['social', 'SH', 'Social History', [['smoking', 'Smoking'], ['alcohol', 'Alcohol'], ['drugs', 'Recreational drugs'], ['job', 'Occupation and exposures'], ['living', 'Living conditions'], ['with', 'Lives with'], ['family', 'Marital status and children'], ['exercise', 'Exercise and activity'], ['diet', 'Diet and nutrition'], ['travel', 'Recent travel'], ['other', 'Social circumstances']]],
  ['func', 'Function', 'Personal and Functional History', [['sleep', 'Sleep'], ['appetite', 'Appetite'], ['bowel', 'Bowel habits'], ['urine', 'Urinary habits'], ['adl', 'Activities of daily living'], ['mobility', 'Mobility'], ['limits', 'Functional limitations'], ['impact', 'Impact on daily life']]],
  ['ros', 'ROS', 'Systemic Review', [['cardio', 'Cardiovascular'], ['resp', 'Respiratory'], ['gi', 'Gastrointestinal'], ['gu', 'Genitourinary'], ['neuro', 'Neurological'], ['msk', 'Musculoskeletal'], ['endo', 'Endocrine'], ['skin', 'Dermatological'], ['haem', 'Haematological'], ['psych', 'Psychiatric'], ['ent', 'ENT and eyes']]],
  ['obs', 'O&G', 'Obstetric and Gynaecological History', [['menstrual', 'Menstrual history'], ['lmp', 'Last menstrual period'], ['pregnancy', 'Pregnancy history'], ['parity', 'Pregnancies and deliveries'], ['contraception', 'Contraception'], ['menopause', 'Menopause'], ['conditions', 'Gynaecological conditions']]],
  ['vaccines', 'Vaccines', 'Immunization History', [['status', 'Vaccination status'], ['missing', 'Missing vaccinations'], ['recent', 'Recent vaccinations']]],
];
export const SECTIONS = FORM.map(([id, , title]) => ({ id, title }));
const ONLY_IF_USED = ['obs', 'vaccines']; // shown only when the case has something to say there

const words = s => s.split(' ');

export function makeRecord(kase, tidy) {
  const rows = (kase.record || []).map(([from, places, sign, label, detail, proof, o = {}]) => ({ from: words(from), places: words(places), sign, label, detail, proof, ...o }));
  const used = new Set(rows.flatMap(r => r.places)), needed = {};
  for (const r of rows) if (!r.extra) for (const p of r.places) (needed[p] ||= new Set()).add(r.label);
  const form = FORM.map(([id, short, title, f]) => ({ id, short, title, fields: (typeof f === 'function' ? f(kase) : f).map(([k, name]) => ({ place: `${id}.${k}`, name })) }))
    .filter(s => !ONLY_IF_USED.includes(s.id) || s.fields.some(f => used.has(f.place)));

  // Adds to an entry that is already there instead of writing it twice.
  function put(notes, turn, place, sign, label, detail, unclear) {
    let n = notes.find(n => n.place === place && n.label === label);
    if (!n) notes.push(n = { place, sign, label, details: [], turn }); else if (n.sign !== sign) { n.sign = sign; n.turn = turn; }
    if (detail && !n.details.includes(detail)) { n.details.push(detail); n.turn = turn; }
    if (unclear) n.unclear = unclear;
  }

  // Something the case does not mention, asked about by name and denied.
  const deny = (notes, turn, place, label) => put(notes, turn, place, '-', label, '');

  // Writes down what one reply revealed. `free`: he answered in words that are not in the case file.
  function hear(notes, turn, topics, question, say, free) {
    const q = tidy(question), a = tidy(say);
    for (const id of topics) {
      const mine = rows.filter(r => r.from.includes(id)), told = mine.filter(r => r.proof.test(a) || (r.q && r.proof.test(q)));
      if (told.length) { // a clear answer replaces an unclear one
        for (let i = notes.length; i--;) if (notes[i].unclear === id) notes.splice(i, 1);
        for (const r of told) for (const p of r.places) put(notes, turn, p, r.sign, r.label, r.detail);
      } else if (free && mine.length && !mine.some(r => notes.some(n => n.label === r.label && r.places.includes(n.place)))) {
        put(notes, turn, mine[0].places[0], '?', `“${say}”`, '', id); // his own words, for the doctor to clear up
      }
    }
  }

  // How much of each section has been explored. This says nothing about the diagnosis.
  function progress(notes) {
    const got = (p, label) => notes.some(n => n.place === p && n.label === label);
    return form.map(s => {
      const areas = s.fields.flatMap(f => [...needed[f.place] || []].map(l => [f.place, l])), done = areas.filter(a => got(...a)).length;
      const any = notes.some(n => s.fields.some(f => f.place === n.place));
      return { id: s.id, title: s.title, done, all: areas.length, status: areas.length && done === areas.length ? 'Complete' : any ? 'Partially explored' : 'Not explored' };
    });
  }
  return { form, rows, hear, deny, progress, has: p => used.has(p) };
}
