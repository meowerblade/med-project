// The vital signs of every patient, as measured at the start of the visit. They are not in the cardiology collection:
// they were written to fit the illness and what the patient says, and a doctor should check them.
//
//   blood pressure, heart rate (and rhythm), breaths a minute, temperature in °F, oxygen in %, pain now out of 10, BMI
const V = {
  // coronary disease and heart failure
  ellis: ['118/68', '52, irregular', 16, 97.9, 97, 0, 21],
  whitaker: ['176/104', '118, regular', 32, 98.1, 86, 0, 29],
  navarro: ['142/86', '72, regular', 14, 98.2, 98, 0, 28],
  hendricks: ['148/88', '82, regular', 16, 98.4, 97, 0, 29],
  kowalski: ['128/80', '76, regular', 15, 98.3, 97, 0, 23],
  bancroft: ['146/84', '70, regular', 15, 98.0, 97, 0, 25],
  sandoval: ['144/86', '74, regular', 15, 98.3, 98, 0, 31],
  pruitt: ['126/78', '72, regular', 14, 98.4, 99, 0, 24],
  dawson: ['152/94', '104, regular', 24, 98.6, 95, 10, 31],
  ortega: ['108/70', '102, regular', 24, 98.0, 93, 0, 27],
  // blood pressure
  gaines: ['160/98', '78, regular', 14, 98.4, 98, 0, 32],
  freeman: ['224/132', '92, regular', 18, 98.8, 96, 10, 30],
  lindqvist: ['190/100', '76, regular', 16, 98.1, 96, 0, 22],
  castillo: ['112/74', '96, regular', 22, 98.2, 91, 0, 24],
  // rheumatic fever and endocarditis
  doyle: ['98/60', '128, regular', 24, 102.0, 98, 8, 16],
  bishop: ['100/62', '92, regular', 18, 98.4, 99, 0, 16],
  mercer: ['124/62', '94, regular', 18, 100.2, 97, 3, 20],
  riley: ['104/62', '122, regular', 26, 103.1, 92, 4, 20],
  // around the heart, and the heart muscle
  bennett: ['124/78', '98, regular', 24, 100.4, 98, 3, 23],
  osborne: ['106/78', '104, regular', 25, 98.2, 94, 2, 27],
  grayson: ['84/66', '128, regular', 34, 98.4, 91, 4, 25],
  hollis: ['104/72', '92, regular', 18, 98.0, 97, 2, 25],
  varga: ['118/70', '86, irregular', 18, 98.1, 96, 0, 26],
  whitfield: ['102/68', '116, irregular', 25, 99.0, 94, 4, 22],
  beaumont: ['108/74', '98, irregular', 23, 98.2, 94, 0, 30],
  carter: ['118/70', '62, regular', 14, 98.4, 99, 0, 22],
  ashford: ['102/66', '88, irregular', 21, 97.8, 94, 0, 25],
  // valves
  okafor: ['108/72', '104, irregular', 21, 98.4, 94, 0, 24],
  harlan: ['126/74', '88, irregular', 17, 98.2, 96, 0, 25],
  pemberton: ['86/58', '124, regular', 36, 97.6, 84, 0, 22],
  sinclair: ['108/66', '78, irregular', 14, 98.5, 99, 0, 18.5],
  thorne: ['112/84', '72, regular', 16, 98.0, 96, 0, 23],
  lawson: ['158/48', '88, regular', 17, 98.3, 97, 0, 21],
  moreau: ['106/70', '84, regular', 17, 97.9, 96, 2, 24],
  vance: ['118/72', '76, irregular', 18, 98.0, 94, 1, 28],
  fletcher: ['110/70', '76, regular', 15, 98.5, 98, 0, 23],
  delgado: ['116/70', '82, regular', 17, 98.3, 97, 0, 26],
  // rhythm
  morgan: ['108/66', '110, regular', 17, 98.5, 99, 0, 21],
  reyes: ['118/74', '76, regular', 14, 98.4, 99, 0, 23],
  hoffman: ['122/72', '60, regular', 13, 98.3, 99, 0, 23],
  stanton: ['108/70', '150, regular', 21, 98.1, 95, 1, 26],
  kaplan: ['146/84', '126, irregular', 18, 98.0, 96, 0, 25],
  mcallister: ['112/68', '74, regular', 16, 98.2, 96, 0, 27],
  yamada: ['116/72', '74, with a skipped beat now and then', 14, 98.4, 99, 0, 22],
  whitlock: ['122/66', '44, regular', 15, 97.7, 97, 0, 24],
  goldberg: ['126/70', '48, irregular', 15, 97.9, 97, 0, 23],
  foster: ['112/66', '46, regular', 16, 98.1, 96, 0, 27],
  tran: ['116/70', '54, regular', 12, 98.2, 99, 0, 22],
  romero: ['128/78', '62, with a missed beat now and then', 14, 98.3, 98, 0, 27],
  simmons: ['118/64', '46, irregular', 16, 98.0, 97, 0, 22],
  vaughn: ['162/60', '36, regular', 17, 97.6, 95, 0, 21],
  // the aorta, shock and sudden death
  brandt: ['168/96', '82, regular', 18, 98.2, 95, 3, 28],
  nichols: ['152/88', '78, regular', 16, 98.1, 94, 4, 21],
  hayes: ['192/108', '112, regular', 28, 98.4, 95, 10, 30],
  kendrick: ['76/52', '124, regular, weak', 32, 96.2, 87, 'Cannot answer', 30],
};
const DEAD = { lockwood: 'when the ambulance arrived' };

const NAMES = ['Blood pressure (BP)', 'Heart rate (HR)', 'Respiratory rate (RR)', 'Temperature', 'Oxygen saturation (SpO2)', 'Pain score', 'BMI'];
export function vitalsOf(id) {
  if (DEAD[id]) return [['Taken', DEAD[id]], ...NAMES.slice(0, 5).map((n, i) => [n, ['Could not be measured', 'No pulse', '0, not breathing', '97.9 °F (36.6 °C)', 'Could not be measured'][i]]), ['Pain score', 'Unresponsive'], ['BMI', '29']];
  const v = V[id]; if (!v) throw new Error(`No vital signs for ${id}`);
  const [bp, hr, rr, f, o2, pain, bmi] = v;
  return NAMES.map((n, i) => [n, [`${bp} mmHg`, hr, `${rr}`, `${f.toFixed(1)} °F (${((f - 32) / 1.8).toFixed(1)} °C)`, `${o2}% on room air`, typeof pain === 'number' ? `${pain}/10 right now` : pain, `${bmi}`][i]]);
}
