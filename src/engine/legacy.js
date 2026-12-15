import { check, list, obj, str } from './validation/values.js';

export function legacyHeadcount(value) {
  if (typeof value !== 'string') return null;
  const match = value
    .trim()
    .match(/^(≈|~)?\s*(\d{1,3}(?:,\d{3})+|\d+)\s*(?:people|persons|men|soldiers|troops)?$/i);
  if (!match) return null;
  const people = Number(match[2].replaceAll(',', ''));
  return Number.isSafeInteger(people) && people > 0 ? { people, estimate: !!match[1] } : null;
}

// The only reader of v1 tuple records. Convert a private copy before it reaches
// the compiler, Workshop, browser storage or an export. No inference from rank,
// unit names or the number of companies.
function migrateV1(input) {
  const { sides, strengthAt, fleetAt, ...pack } = input;
  check(!('orderOfBattle' in input), 'Use one order of battle format.');
  const order = {};
  if (strengthAt !== undefined) order.strengthAt = strengthAt;
  if (fleetAt !== undefined) order.fleetAt = fleetAt;
  order.sides = list(sides, 'sides', 2).map((side) => {
    obj(side, 'side', 'name label flag units people estimate vessels');
    // The v1 compiler treated explicit nulls in these positions as omissions.
    for (const field of ['label', 'flag']) if (side[field] === null) delete side[field];
    const units = list(side.units, 'units', 1, 50).map((original) => {
      obj(
        original,
        'unit',
        'id name short kind strength note icon at location columns rows children roster lift label people estimate separate'
      );
      const { strength, ...unit } = original;
      for (const field of ['at', 'icon', 'rows', 'columns']) if (unit[field] === null) delete unit[field];
      if (strength !== undefined) {
        str(strength, 'Legacy strength', 100);
        const count = legacyHeadcount(strength);
        if (!('people' in unit) && count && count.people <= 99999999) {
          Object.assign(unit, count);
        } else if (strength !== 'Unknown') unit.strengthNote = strength;
      }
      if ('children' in unit)
        unit.children = list(unit.children, 'children', 1, 18).map((record) => {
          const [name, role, ...offset] = list(record, 'child entry', 4);
          return { name, role, offset };
        });
      if ('roster' in unit)
        unit.roster = list(unit.roster, 'roster', 1, 100).map((record) => {
          const [name, role] = list(record, 'roster entry', 2);
          return { name, role };
        });
      return unit;
    });
    return { ...side, units };
  });
  return { ...pack, version: 2, orderOfBattle: order };
}

export { migrateV1 };
