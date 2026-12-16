import { check, count, list, num, obj, point, slug, str } from './validation/values.js';

// Only numeric people and vessels can contribute to a comparison. The symbols,
// number of named entries and strength of a parent are never added together.
const isVessel = (icon) => icon === 'ship' || icon === 'boat';
const singleFigure = (icon) => isVessel(icon) || icon === 'balloon';

function headcount(entry) {
  if (!Number.isInteger(entry.people)) return null;
  return (entry.estimate ? '≈' : '') + entry.people.toLocaleString('en-US');
}

function checkForce(entry, path) {
  if ('people' in entry) count(entry.people, path + ' headcount', 1, 99999999);
  if ('estimate' in entry)
    check(
      typeof entry.estimate === 'boolean' && entry.people !== undefined,
      path + ' needs a numeric headcount for its estimate.'
    );
  if ('commandNote' in entry) str(entry.commandNote, path + ' command note', 320);
  if ('commanders' in entry) {
    const names = list(entry.commanders, path + ' commanders', 1, 25);
    const unique = new Set(
      names.map((name) =>
        str(name, path + ' commander', 100)
          .trim()
          .toLowerCase()
      )
    );
    check(unique.size === names.length, path + ' lists a commander twice.');
  }
}

// Both types of entry describe a name and role. Only mapped entries can
// change the geometry, the number of markers, or be targeted by the camera.
function checkEntries(unit, key) {
  if (!(key in unit)) return;
  const mapped = key === 'children';
  const path = unit.id + ' ' + key;
  for (const [i, record] of list(unit[key], path, 1, mapped ? 18 : 100).entries()) {
    const item = path + ' entry ' + (i + 1);
    obj(record, item, mapped ? 'name role offset' : 'name role');
    str(record.name, item + ' name', mapped ? 80 : 90);
    str(record.role, item + ' role', mapped ? 90 : 120);
    if (mapped) point(record.offset, item + ' offset');
  }
}

function compileOrderOfBattle(order, resolve) {
  obj(order, 'orderOfBattle', 'strengthAt fleetAt sides verification');
  if ('strengthAt' in order) str(order.strengthAt, 'Strength reference', 90);
  if ('fleetAt' in order) str(order.fleetAt, 'Fleet reference', 90);
  const ids = new Map(),
    current = new Map(),
    location = new Map();
  let figureCount = 0;
  const sides = list(order.sides, 'sides', 2).map((side, index) => {
    const path = 'Side ' + (index + 1);
    obj(side, path, 'name label flag commanders commandNote units people estimate vessels');
    checkForce(side, path);
    str(side.name, path + ' name', 60);
    if ('vessels' in side) count(side.vessels, path + ' vessels', 1, 99999);
    const { label = side.name, flag = index ? 'red' : 'blue' } = side;
    str(label, path + ' label', 60);
    check(
      ['blue', 'red', 'france', 'eagle', 'paris', 'king', 'guards', 'none'].includes(flag),
      'Unknown flag style.'
    );
    let included = 0;
    const units = list(side.units, side.name + ' units', 1, 50).map((u) => {
      obj(
        u,
        'unit',
        'id name short kind commanders commandNote strengthNote note icon at location columns rows children roster lift label people estimate separate'
      );
      const id = slug(u.id, 'Unit ID');
      check(!ids.has(id), 'Duplicate unit “' + id + '”.');
      str(u.name, id + ' name', 80);
      checkForce(u, id);
      if ('separate' in u) check(typeof u.separate === 'boolean', id + ' separate must be true or false.');
      if (!u.separate) included += u.people ?? 0;
      for (const f of ['short', 'kind', 'strengthNote', 'location', 'label'])
        if (f in u) str(u[f], id + ' ' + f, 100);
      if ('note' in u) str(u.note, id + ' note');
      const { icon = index ? 'swiss' : 'guard' } = u;
      check(
        singleFigure(icon) ||
          ['citizen', 'swiss', 'guard', 'prussian', 'veteran', 'officer', 'rider', 'wagon'].includes(icon),
        id + ' has an unknown icon.'
      );
      if ('lift' in u) num(u.lift, id + ' lift', 0, 22);
      checkEntries(u, 'children');
      checkEntries(u, 'roster');
      const {
        columns = singleFigure(icon) || icon === 'wagon' ? 1 : icon === 'rider' ? 2 : 8,
        rows = singleFigure(icon) || icon === 'wagon' || icon === 'rider' ? 1 : 3,
      } = u;
      count(columns, id + ' columns', 1, 20);
      count(rows, id + ' rows', 1, 12);
      if (isVessel(icon)) check(rows === 1 && columns === 1, 'Use one ship or boat per marker or child.');
      if (icon === 'balloon') check(rows === 1 && columns === 1, 'Use one balloon per marker or child.');
      figureCount += rows * columns * (u.children?.length || 1);
      if ('at' in u) current.set(id, resolve(u.at, id + ' start'));
      location.set(id, u.location ?? (typeof u.at === 'string' ? u.at : null));
      const unit = {
        kind: 'Formation',
        note: side.name,
        ...u,
        icon,
        columns,
        rows,
        pos: [],
        locations: [],
        side: index,
      };
      ids.set(id, unit);
      return unit;
    });
    check(
      !side.people || included <= side.people,
      side.name + ' included units exceed the side total. Check the counts and separate detachments.'
    );
    return { ...side, label, flag, units };
  });
  check(
    order.fleetAt ? sides.every((s) => s.vessels) : sides.every((s) => !s.vessels),
    'Supply vessel counts for both sides and describe the comparison in fleetAt.'
  );
  check(figureCount <= 3500, 'Reduce the number of representative figures.');
  return { sides, ids, current, location };
}

export { compileOrderOfBattle, headcount, isVessel, singleFigure };
