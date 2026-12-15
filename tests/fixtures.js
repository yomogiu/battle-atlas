import { readFileSync } from 'node:fs';

export const sample = JSON.parse(readFileSync(new URL('../examples/starter.json', import.meta.url)));
export const draft = () => structuredClone(sample);

export function legacy() {
  const { orderOfBattle, ...p } = draft();
  const u = orderOfBattle.sides[0].units[0];
  u.roster = [['Named detachment', 'Reported company']];
  u.children = u.children.map(({ name, role, offset }) => [name, role, ...offset]);
  delete u.people;
  delete u.estimate;
  return { ...p, version: 1, ...orderOfBattle };
}
