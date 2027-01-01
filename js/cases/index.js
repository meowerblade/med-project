// Every patient in the game. A case is built the first time somebody chooses it.
// To add one, write it in a file under cardiology/ (or a new folder) and list that file here.
import * as BROOKS from './chest-pain.js';
import { makeCase } from './make.js';
import coronary from './cardiology/coronary.js';
import pressure from './cardiology/pressure.js';
import infection from './cardiology/infection.js';
import pericardium from './cardiology/pericardium.js';
import valves from './cardiology/valves.js';
import rhythm from './cardiology/rhythm.js';
import vessels from './cardiology/vessels.js';

export const DRAFTS = [...coronary, ...pressure, ...infection, ...pericardium, ...valves, ...rhythm, ...vessels];
const brooks = { ...BROOKS, id: 'brooks' }, built = new Map([['brooks', brooks]]), surname = c => c.name.split(' ').at(-1);

// In the order of their surnames, so that the list gives nothing away.
export const CASES = [{ id: 'brooks', name: brooks.sheet.name, age: brooks.sheet.age, reason: brooks.sheet.reason }, ...DRAFTS.map(({ id, name, age, reason }) => ({ id, name, age, reason }))].sort((a, b) => surname(a).localeCompare(surname(b)));

export function caseById(id) {
  if (!built.has(id)) { const c = DRAFTS.find(c => c.id === id); if (!c) return brooks; built.set(id, makeCase(c)); }
  return built.get(id);
}
