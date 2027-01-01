// What every patient looks like. The age comes from the case, so a face always matches it. Nobody shares a base person.
//
//   base      the person in models/people/ whose head it is        body    another person's clothes and hands
//   legs      below the belt, somebody else's trousers          belt     how high above the floor that is, in metres
//   height    1 is as made (a man of 1.80 m, a woman of 1.73 m)    skin    '#hex'; left out: as made
//   hair      ['#hex', how much of it is coloured, share of the strands that changed: below 1 is greying]
//   beard     true: he has one, and it greys with the hair     hat    true: what is on his head is not hair     fair   true: hair so blond that it must be pointed out     bald   true: the top of his head is skin
//   hem       how high above the floor a long top ends, in metres
//   shade     how much to lighten a forehead that was made for a helmet
//   long      true: her hair hangs below the ears     clean    0 to 1: how much of the dirt on the base person's face is washed off
//   cover     how far from the middle his shirt reaches, in metres, if its colour could pass for skin
//   shape     -1 to 1: wide jaw long fat thin gaunt nose beak lips chin cheek brow ears
//   top, trousers   ['#hex', how much]                             old     overrides how aged the face is (0 to 1)
//   signs     what the illness does to him that anybody could see, 0 to 1:
//             pale ashen blue (lips, fingertips) malar (cheeks) flush sweat rings (under the eyes) mottled vein (neck) belly legs puffy
//   spots, lumps    marks and swellings in one place               sign    the same in words, for a doctor to check
//   act       how he sits and moves: lean stoop breaths (a minute) effort drowsy pulse (neck and head) chorea restless grimace mood hold ('chest')
//   bare      no shirt: how high above the floor the neck of body reaches, where his own begins
//   device    a pacemaker under the skin: [across, height, 0, size]
//   table     true: he sits on the exam table, ready to be examined
//   with      who came along and speaks for the patient            alone: that person is the one in the chair
const GREY = '#a9a6a1', WHITE = '#dedbd5', STEEL = '#8b8a89', SALT = '#77706a';
// The pad of a fingertip and the nail on its other side, measured from the last joint of finger n (1 is the index finger).
const finger = (side, n, out, down) => B => { const b = B(`${side}_Finger${n}2`); return b.clone().set(b.x + (side === 'L' ? out : -out), b.y + down, b.z + 0.0042); };
const tip = (side, n) => finger(side, n, -0.003, -0.017), nail = (side, n) => finger(side, n, 0.0062, -0.0145);
export const LOOKS = {
  brooks: { base: 'Business_Male_07', bald: true },

  // ---------- coronary disease and heart failure ----------
  ellis: { base: 'Business_Female_02', long: true, height: 0.95, hair: [WHITE, 0.9], shape: { thin: 0.7, gaunt: 0.4, long: 0.3 }, top: ['#6f7d8c', 0.7], hem: 0.84, signs: { pale: 0.25 }, act: { stoop: 0.7, drowsy: 0.18 } },
  whitaker: { base: 'Male_Adult_03', hair: [WHITE, 0.8], shape: { fat: 0.35, jaw: 0.2 }, top: ['#4a5560', 0.55], hem: 0.81, signs: { pale: 0.5, ashen: 0.3, blue: 0.6, sweat: 1, legs: 0.5, vein: 0.7 }, act: { lean: 0.9, breaths: 32, effort: 1, mood: 'uneasy' }, sign: 'Sweating, pale and grey, blue lips, sits bolt forward, fast labored breathing, full neck veins, swollen ankles.' },
  navarro: { base: 'Business_Male_06', skin: '#b98a68', hair: [STEEL, 0.8, 0.55], shape: { fat: 0.25, nose: 0.3, wide: 0.2 } },
  hendricks: { base: 'Female_Adult_15', height: 0.96, hair: ['#a0552f', 0.55], shape: { fat: 0.35, wide: 0.3, lips: -0.3 }, top: ['#7c4a6e', 0.6], signs: { pale: 0.2 }, act: { mood: 'uneasy' } },
  kowalski: { base: 'Male_Adult_11', shape: { thin: 0.5, gaunt: 0.8, brow: 0.5, long: 0.2 }, old: 0.45, signs: { rings: 0.7, pale: 0.25 }, sign: 'Dark rings and a worn skin from night shifts and heavy smoking.' },
  bancroft: { base: 'Male_Adult_05', beard: true, hair: [GREY, 0.8, 0.8], shape: { long: 0.4, thin: 0.2 }, top: ['#6d7a5c', 0.35], act: { stoop: 0.3 } },
  sandoval: { base: 'Female_Adult_02', height: 0.93, skin: '#b9835f', hair: [STEEL, 0.85, 0.45], shape: { fat: 0.6, wide: 0.3, nose: 0.3 }, top: ['#c8894a', 0.55], act: { mood: 'warm' } },
  pruitt: { base: 'Female_Adult_13', hair: ['#b58f5c', 0.5], shape: { jaw: -0.2, cheek: 0.3 } },
  dawson: { base: 'Delivery_Male_01', beard: true, hat: true, skin: '#a9785f', clean: 0.75, hair: [GREY, 0.75, 0.55], shape: { fat: 0.6, wide: 0.3, jaw: 0.4 }, signs: { pale: 0.75, ashen: 0.25, sweat: 1, blue: 0.1 }, act: { hold: 'chest', lean: 0.25, breaths: 24, effort: 0.5, mood: 'pain', grimace: 0.6 }, sign: 'Pale and dripping with sweat, a fist held to his chest, a face in pain.' },
  ortega: { base: 'Male_Adult_14', bald: true, cover: 0.5, skin: '#b38361', hair: [WHITE, 0.85], shape: { fat: 0.2, nose: 0.5, ears: 0.5 }, top: ['#8a6f55', 0.5], signs: { pale: 0.55, ashen: 0.15, sweat: 0.75 }, act: { stoop: 0.5, breaths: 24, effort: 0.45 }, sign: 'Pale, clammy and a little short of breath at rest.' },

  // ---------- blood pressure ----------
  gaines: { base: 'Male_Adult_07', shape: { fat: 0.8, belly: 0.3, jaw: 0.3, wide: 0.2 }, act: { mood: 'warm' } },
  freeman: { base: 'Female_Adult_04', fair: true, hair: ['#6a4a35', 0.85], shape: { fat: 0.4, jaw: 0.3, wide: 0.2 }, top: ['#37414f', 0.6], signs: { flush: 0.25, rings: 0.4 }, act: { drowsy: 0.5, lean: 0.3, mood: 'pain', hold: 'head' }, sign: 'Drowsy, with half-closed eyes and a hand to her aching head.' },
  lindqvist: { base: 'Male_Adult_13', bald: true, hair: [WHITE, 0.85], shape: { thin: 0.5, gaunt: 0.5, long: 0.4, beak: 0.4 }, top: ['#5d6a78', 0.35], act: { stoop: 0.4 } },
  castillo: { base: 'Female_Adult_09', skin: '#bf8d6a', hair: ['#2b1d17', 0.75], shape: { cheek: 0.4, lips: 0.4, wide: 0.15 }, top: ['#3f7f86', 0.5], hem: 0.71, signs: { blue: 0.5, vein: 0.8, legs: 0.7 }, act: { breaths: 22, effort: 0.35 }, sign: 'Slightly blue lips, full neck veins, swollen ankles.' },

  // ---------- rheumatic fever and endocarditis ----------
  doyle: { base: 'Male_Child_02', cover: 0.3, skin: '#a06a4a', shape: { thin: 0.2 }, top: ['#4f86b5', 1], hem: 0.63, signs: { flush: 0.75, sweat: 0.5, rings: 0.4 },
    lumps: B => { const e = B('L_Forearm'), r = B('R_Forearm'); return [[e.x, e.y, e.z, 0.05, 0.011], [e.x + 0.012, e.y + 0.012, e.z - 0.025, 0.012, 0.01], [e.x - 0.01, e.y + 0.02, e.z - 0.026, 0.01, 0.008], [r.x - 0.012, r.y + 0.012, r.z - 0.025, 0.012, 0.01], [r.x + 0.012, r.y + 0.018, r.z - 0.026, 0.01, 0.008]]; },
    spots: [{ at: B => B('L_Forearm'), r: 0.058, tint: [1.15, 0.6, 0.58], much: 0.8 }], act: { guard: 'L', mood: 'pain', still: true }, sign: 'Feverish and flushed, a red swollen left elbow he keeps still, small lumps over both elbows. The pink rings are under his shirt.',
    with: { base: 'Construction_Male_08', body: 'Male_Adult_01', age: 38, shape: { fat: 0.3 }, act: { mood: 'uneasy' } } },
  bishop: { base: 'Female_Child_01', cover: 0.185, shape: { thin: 0.3 }, top: ['#e0c069', 1], hem: 0.72, act: { chorea: 1 }, sign: 'Quick, aimless jerks of face, hands and shoulders, worse on the right.',
    with: { base: 'Medical_Male_01', body: 'Male_Adult_02', hair: ['#8a6844', 0.8], age: 41, top: ['#5a6b58', 0.6], shape: { long: 0.3, jaw: 0.2 }, act: { mood: 'uneasy' } } },
  mercer: { base: 'Male_Adult_02', hair: [SALT, 0.8, 0.5], shape: { thin: 1, gaunt: 1, beak: 0.3 }, signs: { pale: 0.7, rings: 0.6 }, act: { stoop: 0.35, drowsy: 0.12 },
    spots: [...[['L', 2], ['R', 3]].map(([s, n]) => ({ at: nail(s, n), r: 0.0052, tint: [0.35, 0.12, 0.12] })), ...[['L', 1], ['L', 3], ['R', 2]].map(([s, n]) => ({ at: tip(s, n), r: 0.009, tint: [0.95, 0.42, 0.45] }))], sign: 'Pale and thin, dark splinters under two nails, sore red bumps on the fingertips.' },
  riley: { base: 'Male_Adult_20', body: 'Male_Adult_11', shape: { thin: 0.7, gaunt: 0.8 }, top: ['#4b4a48', 0.6], signs: { flush: 0.75, sweat: 1, rings: 0.9, pale: 0.25 }, act: { lean: 0.35, breaths: 26, effort: 0.5, drowsy: 0.15, mood: 'uneasy' },
    spots: [{ at: B => B('L_Forearm').lerp(B('L_Hand'), 0.12).add(B('L_Hand').set(0, 0, 0.03)), r: 0.055, tint: [1.15, 0.55, 0.55], much: 0.85 }, ...[0.06, 0.13, 0.21].map(k => ({ at: B => B('L_Forearm').lerp(B('L_Hand'), k).add(B('L_Hand').set(-0.006, 0, 0.042)), r: 0.0045, tint: [0.35, 0.15, 0.2] }))], sign: 'Flushed with fever, soaked in sweat, hollow-cheeked; a red forearm with needle marks.' },

  // ---------- around the heart, and the heart muscle ----------
  bennett: { base: 'Male_Adult_06', shape: { thin: 0.1 }, signs: { flush: 0.2 }, act: { lean: 1, breaths: 24, shallow: true, mood: 'pain', grimace: 0.35 }, sign: 'Sits hunched forward and breathes in small, shallow breaths.' },
  osborne: { base: 'Female_Adult_14', long: true, height: 0.96, hair: [GREY, 0.85, 0.75], shape: { fat: 0.15, long: 0.2, nose: 0.3 }, top: ['#8b6f86', 0.55], hem: 0.8, signs: { pale: 0.35, belly: 0.55, legs: 0.6, vein: 1 }, act: { lean: 0.9, breaths: 25, effort: 0.6 }, sign: 'Leans forward to breathe, full neck veins, a swollen belly and ankles.' },
  grayson: { base: 'Construction_Male_06', hair: [SALT, 0.75, 0.4], shape: { jaw: 0.3, wide: 0.1 }, old: 0.5, top: ['#5c6b45', 0.7], trousers: ['#5a4b3a', 0.7], signs: { pale: 0.6, ashen: 0.65, sweat: 1, blue: 0.5, vein: 1 }, act: { lean: 0.5, breaths: 34, effort: 1, restless: 1, mood: 'uneasy' }, sign: 'Grey, restless and dripping with cold sweat, gasping, with bulging neck veins.' },
  hollis: { base: 'Business_Male_03', hair: [STEEL, 0.75, 0.45], shape: { thin: 0.8, gaunt: 0.9, long: 0.2, arms: -0.6 }, top: ['#4c4a55', 0.3], signs: { belly: 1, legs: 0.8, vein: 1, pale: 0.25, rings: 0.3 }, act: { drowsy: 0.12 }, sign: 'A big tight belly on a thin man with wasted arms, swollen legs, bulging neck veins.' },
  varga: { base: 'Female_Adult_07', height: 0.95, hair: [STEEL, 0.85, 0.6], shape: { wide: 0.3, cheek: 0.5, nose: 0.2 }, top: ['#4d5a78', 0.5], hem: 0.86, signs: { legs: 0.3, rings: 0.35 }, act: { stoop: 0.25 }, sign: 'Slightly swollen ankles.' },
  whitfield: { base: 'Sports_Female_02', shape: { thin: 0.2 }, top: ['#4f8f83', 0.7], signs: { pale: 0.7, legs: 0.35, rings: 0.5 }, act: { lean: 0.3, breaths: 25, effort: 0.55, mood: 'uneasy' }, sign: 'Pale, short of breath sitting still, puffy ankles.' },
  beaumont: { base: 'Male_Adult_12', hair: [SALT, 0.6, 0.3], shape: { fat: 0.6, wide: 0.3, nose: 0.2 }, signs: { belly: 0.45, legs: 0.8, vein: 0.8, rings: 0.4 }, act: { breaths: 23, effort: 0.45, mood: 'warm' }, sign: 'Swollen ankles, a rounded belly, full neck veins, a little breathless.' },
  carter: { base: 'Male_Adult_16', body: 'Sports_Male_02', height: 0.985, old: 0, hair: ['#7a5130', 0.8], fair: true, shape: { thin: 0.35, jaw: -0.4, chin: -0.3, brow: -0.6, nose: -0.1, cheek: 0.3, long: -0.2 } },
  ashford: { base: 'Business_Male_05', hair: [WHITE, 0.85, 0.85], shape: { thin: 0.5, gaunt: 0.4, long: 0.3 }, signs: { belly: 0.7, legs: 1, vein: 1, rings: 0.4 }, act: { stoop: 0.5, breaths: 21, effort: 0.3 }, sign: 'Legs swollen to the knees, a swollen belly, bulging neck veins.' },

  // ---------- valves ----------
  okafor: { base: 'Female_Party_02', skin: '#5c3a27', shape: { thin: 0.2, lips: 0.4, nose: 0.4 }, top: ['#4a5f8a', 0.6], trousers: ['#2e3140', 0.8], signs: { malar: 0.5, legs: 0.3, blue: 0.2, rings: 0.3 }, act: { breaths: 21, effort: 0.35 }, sign: 'A dusky flush over the cheekbones, subtle on dark skin; slightly swollen ankles.' },
  harlan: { base: 'Wood_Male_01', beard: true, hat: true, skin: '#b27f62', hair: [GREY, 0.8, 0.7], shape: { thin: 0.2, long: 0.2 } },
  pemberton: { base: 'Female_Adult_05', long: true, height: 0.94, hair: [WHITE, 0.92], shape: { thin: 0.4, wide: -0.1, lips: -0.3 }, signs: { pale: 0.7, ashen: 0.25, blue: 0.75, sweat: 0.9, mottled: 0.3, vein: 0.6 }, act: { lean: 0.9, breaths: 36, effort: 1, mood: 'uneasy' }, sign: 'Gasping and sitting forward, pale, sweating, blue lips and fingertips, blotchy cold hands.' },
  sinclair: { base: 'Female_Adult_08', height: 1.04, shape: { thin: 0.8, long: 0.35, wide: -0.4 }, act: { mood: 'uneasy' }, sign: 'Tall and slender, as people with a floppy valve often are.' },
  thorne: { base: 'Business_Male_04', bald: true, shape: { thin: 0.6, gaunt: 0.7, beak: 0.6, long: 0.4, ears: 0.6 }, signs: { pale: 0.5 }, act: { stoop: 0.5 }, sign: 'Pale.' },
  lawson: { base: 'Sports_Male_03', height: 1.07, hair: [SALT, 0.5, 0.25], old: 0.25, top: ['#7a2f35', 0.75], shape: { thin: 0.7, long: 0.6, wide: -0.3, cheek: 0.2 }, act: { pulse: 1 }, sign: 'Very tall and long-limbed; the arteries in his neck pound and his head nods with each beat.' },
  moreau: { base: 'Business_Female_01', height: 0.96, skin: '#6e4530', shape: { thin: 0.4, arms: -0.3, lips: 0.3 }, top: ['#6c5140', 0.45], signs: { belly: 0.85, legs: 0.8, vein: 1 }, act: { pulse: 0.45 }, sign: 'A swollen belly and legs, and full neck veins that flicker.' },
  vance: { base: 'Gardener_Male_01', body: 'Sports_Male_01', legs: 'Male_Adult_14', belt: 0.995, bare: 1.535, table: true, beard: true, hair: [WHITE, 0.9], shape: { fat: 0.25, arms: -0.7, gaunt: 0.5, nose: 0.5, ears: 0.5 }, trousers: ['#4b4f58', 0.8], signs: { belly: 1, legs: 0.9, vein: 1 }, act: { stoop: 0.35, pulse: 0.8 },
    device: [0.1, 1.403, 0, 0.028], sign: 'Shirt off on the exam table: a swollen belly and legs, the veins in his neck swell with every beat, and a pacemaker under the skin below the left collarbone with its scar.' },
  fletcher: { base: 'Female_Adult_12', shape: { thin: 0.2, cheek: 0.5, jaw: -0.3 } },
  delgado: { base: 'Male_Adult_17', shape: { fat: 0.1 }, signs: { legs: 0.8, vein: 0.7, belly: 0.1 }, sign: 'Swollen legs and full neck veins.' },

  // ---------- rhythm ----------
  morgan: { base: 'Business_Female_04', shape: { thin: 0.3, chin: 0.2 }, signs: { pale: 0.65, rings: 0.3 }, act: { mood: 'uneasy' }, sign: 'Pale, from months of heavy periods.' },
  reyes: { base: 'Female_Adult_03', shape: { cheek: 0.2 }, top: ['#2f6f78', 0.7], hem: 0.78 },
  hoffman: { base: 'Sports_Male_02', body: 'Male_Adult_16', shape: { jaw: 0.2 }, signs: { flush: 0.15 }, act: { mood: 'warm' } },
  stanton: { base: 'Male_Adult_08', hair: [GREY, 0.9, 0.9], shape: { long: 0.3, jaw: 0.3 }, signs: { pale: 0.25 }, act: { breaths: 21, effort: 0.3 }, sign: 'A little short of breath.' },
  kaplan: { base: 'Business_Female_03', long: true, height: 0.94, hair: [GREY, 0.9, 0.85], shape: { beak: 0.5, thin: 0.1, long: 0.1 }, top: ['#5b3f52', 0.45], act: { mood: 'warm' } },
  mcallister: { base: 'Construction_Male_05', body: 'Construction_Male_01', skin: '#b97a5b', hair: [GREY, 0.85, 0.75], old: 0.85, shape: { jaw: 0.4, wide: 0.2, ears: 0.4 }, signs: { flush: 0.25 }, sign: 'Weathered skin from a life outdoors.' },
  yamada: { base: 'Medical_Female_01', height: 0.94, shape: { wide: 0.2, thin: 0.2 }, top: ['#5f93a6', 0.8], trousers: ['#5f93a6', 0.8], signs: { rings: 0.9 }, sign: 'Dark rings from night shifts.' },
  whitlock: { base: 'Female_Adult_17', fair: true, height: 0.95, hair: [WHITE, 0.9], shape: { thin: 0.3, lips: -0.3 }, top: ['#7f8fb0', 0.7], trousers: ['#54505a', 0.7], signs: { pale: 0.35 }, act: { stoop: 0.35, drowsy: 0.1 } },
  goldberg: { base: 'Business_Male_01', long: true, height: 0.95, hair: [WHITE, 0.95], shape: { thin: 0.4, beak: 0.9, ears: 0.9, long: 0.1, gaunt: 0.3 }, top: ['#5d5346', 0.45], hem: 0.81, act: { stoop: 0.75, mood: 'warm' } },
  foster: { base: 'Business_Male_02', body: 'Male_Adult_02', hair: [GREY, 0.9, 0.8], top: ['#6a4f45', 0.55], shape: { fat: 0.2, wide: 0.2 }, signs: { pale: 0.45, rings: 0.3 }, act: { drowsy: 0.15, stoop: 0.3 }, sign: 'Pale and washed out. The scar from his operation is under his sweater.' },
  tran: { base: 'Male_Adult_10', shape: { jaw: 0.2 } },
  romero: { base: 'Female_Adult_11', height: 0.94, hair: [STEEL, 0.85, 0.35], shape: { wide: 0.3, fat: 0.3, nose: 0.2 }, top: ['#7a3f4a', 0.5] },
  simmons: { base: 'Male_Adult_04', long: true, beard: true, hair: ['#bdb9b3', 0.85, 0.8], shape: { thin: 0.5, gaunt: 0.5, nose: 0.3 }, top: ['#4d5560', 0.4], act: { stoop: 0.5 },
    spots: [{ at: (B, at) => at.chin.clone().add(B('MNose').set(0.02, 0.0, 0.0)), r: 0.021, tint: [0.62, 0.48, 0.66], much: 0.85 }, { at: (B, at) => at.chin.clone().add(B('MNose').set(0.01, -0.006, 0.008)), r: 0.006, solid: '#4a1416' }], sign: 'A bruised, cut chin from his fall.' },
  vaughn: { base: 'Female_Adult_01', fair: true, height: 0.92, hair: [WHITE, 0.95], shape: { thin: 0.6, gaunt: 0.5, lips: -0.4 }, top: ['#8c7a9c', 0.65], trousers: ['#4a4a55', 0.75], signs: { pale: 0.45 }, act: { stoop: 0.8 }, sign: 'Pale.' },

  // ---------- the aorta, shock and sudden death ----------
  brandt: { base: 'Medical_Male_03', bald: true, body: 'Male_Adult_03', hair: [GREY, 0.85], top: ['#4f5f49', 0.55], hem: 0.81, shape: { fat: 0.3 }, signs: { puffy: 1, vein: 1, flush: 0.35 }, sign: 'A puffy, ruddy face and full neck veins: the aneurysm presses on the big vein.' },
  nichols: { base: 'Construction_Male_02', bald: true, shade: 1.55, shape: { thin: 0.9, gaunt: 0.9, long: 0.5, beak: 0.4, jaw: -0.3, ears: 0.7 }, top: ['#5a5148', 0.85], trousers: ['#3e3d3c', 0.85], signs: { rings: 0.3 }, act: { stoop: 0.6 } },
  hayes: { base: 'Construction_Male_07', shade: 1.8, hair: [GREY, 0.8, 0.5], shape: { jaw: 0.6, wide: 0.3, fat: 0.3 }, signs: { pale: 0.8, ashen: 0.25, sweat: 1 }, act: { hold: 'chest', lean: 0.3, breaths: 28, effort: 0.7, restless: 0.7, mood: 'pain', grimace: 1 }, sign: 'In agony: pale, soaked in sweat, cannot sit still, a hand to his chest.' },
  kendrick: { base: 'Police_Male_07', beard: true, body: 'Male_Adult_14', hair: [GREY, 0.9, 0.75], shape: { fat: 0.3, jaw: 0.2 }, top: ['#7d8794', 0.4], signs: { pale: 0.6, ashen: 0.8, blue: 0.8, sweat: 1, mottled: 1, rings: 0.5, vein: 0.6 }, act: { slump: 1, drowsy: 0.62, breaths: 32, effort: 0.8 }, sign: 'Grey, clammy and mottled, blue lips, slumped and barely awake, breathing fast.',
    with: { base: 'Sports_Male_04', body: 'Construction_Male_01', age: 62, hair: [STEEL, 0.85, 0.6], shape: { jaw: 0.3, fat: 0.4 }, act: { mood: 'uneasy' } } },
  lockwood: { alone: true, with: { base: 'Police_Male_06', body: 'Male_Adult_08', age: 44, shape: { long: 0.2, fat: 0.2 }, top: ['#8fa3bd', 0.55], signs: { rings: 0.5, pale: 0.25 }, act: { mood: 'uneasy', stoop: 0.3 } } },
};
