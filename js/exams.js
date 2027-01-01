// What the doctor can examine. Only patients listed here can be examined; the others are for history taking.
// Findings stay apart from the history: nothing here is written into the History Log or scored.
//
// The sounds were written from general medical knowledge, not from the cardiology collection, and a doctor should check them.

// Where to listen on a man's chest, in metres on the model as it was made: across (his left is +) and above the floor.
export const AREAS = [
  { id: 'aortic', name: 'Aortic', where: 'second space between the ribs, right of the breastbone', at: [-0.036, 1.408] },
  { id: 'pulmonic', name: 'Pulmonic', where: 'second space between the ribs, left of the breastbone', at: [0.036, 1.408] },
  { id: 'erb', name: 'Erb’s point', where: 'third space between the ribs, left of the breastbone', at: [0.036, 1.362] },
  { id: 'tricuspid', name: 'Tricuspid', where: 'lower left edge of the breastbone', at: [0.032, 1.3] },
  { id: 'mitral', name: 'Mitral (apex)', where: 'fifth space between the ribs, in line with the middle of the collarbone', at: [0.098, 1.272] },
];

// How loud each part of the heartbeat is in each area, 0 to 1.
//   s1  first sound   a2, p2  the two halves of the second sound (aortic, pulmonic)
//   murmur  a blowing sound from the first sound to the second   s3  a soft extra thud early in the filling
export const EXAMS = {
  vance: {
    skin: /^m021/, // the parts of his model that are bare chest
    rate: 76, irregular: 0.2, slowest: 60, // atrial fibrillation; the pacemaker does not let it fall below 60
    breaths: 18, inspiration: 0.9,         // the murmur of a leaking right-sided valve swells when he breathes in
    pitch: [170, 420],
    sounds: {
      aortic: { s1: 0.45, a2: 0.9, p2: 0.25, murmur: 0.05, s3: 0 },
      pulmonic: { s1: 0.45, a2: 0.55, p2: 1, murmur: 0.13, s3: 0 }, // loud: the pressure in his lungs is high
      erb: { s1: 0.6, a2: 0.6, p2: 0.55, murmur: 0.36, s3: 0.1 },
      tricuspid: { s1: 0.7, a2: 0.45, p2: 0.5, murmur: 0.85, s3: 0.4 },
      mitral: { s1: 0.85, a2: 0.45, p2: 0.25, murmur: 0.26, s3: 0.12 },
    },
  },
};
