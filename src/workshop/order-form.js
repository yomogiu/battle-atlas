export function orderForm({
  u,
  order,
  field,
  select,
  append,
  row,
  button,
  markEdit,
  drawForm,
  form,
  changeFigure,
  addUnit,
}) {
  const side = order.sides.find((s) => s.units.includes(u));
  function names(group, title) {
    const box = field({ names: group.commanders?.join('\n') }, 'names', title + ' · one per line', 2);
    box.placeholder = 'Leave blank if uncertain';
    field(group, 'commandNote', 'Command changes or uncertainty', 2);
    box.oninput = () => {
      const list = box.value
        .split('\n')
        .map((x) => x.trim())
        .filter(Boolean);
      if (list.length) group.commanders = list;
      else delete group.commanders;
      markEdit();
    };
  }
  const pair = row();
  field(side, 'name', 'Side name', 0, pair);
  field(side, 'label', 'Short label', 0, pair);
  names(side, 'Side commanders');
  function peopleInput(obj, title) {
    const pair = row(),
      amount = field(obj, 'people', title, 0, pair);
    amount.type = 'number';
    amount.min = 1;
    amount.max = 99999999;
    amount.placeholder = 'Unknown';
    const accuracy = select(
      'Count',
      [
        ['exact', 'Reported'],
        ['estimate', 'Estimate'],
      ],
      obj.estimate ? 'estimate' : 'exact',
      (v) => {
        if (obj.people != null) obj.estimate = v === 'estimate';
        markEdit();
      },
      pair
    );
    amount.oninput = () => {
      if (amount.value === '') {
        delete obj.people;
        delete obj.estimate;
      } else {
        obj.people = Number(amount.value);
        obj.estimate = accuracy.value === 'estimate';
      }
      markEdit();
    };
  }
  field(order, 'strengthAt', 'Comparison place and time').oninput = (e) => {
    if (e.target.value) order.strengthAt = e.target.value;
    else delete order.strengthAt;
    markEdit();
  };
  peopleInput(side, 'Side total (people)');
  const fleet = row();
  field(order, 'fleetAt', 'Vessel comparison', 0, fleet);
  const vessels = field(side, 'vessels', 'Side total (vessels)', 0, fleet);
  vessels.type = 'number';
  vessels.min = 1;
  vessels.max = 99999;
  vessels.oninput = () => {
    if (vessels.value) side.vessels = Number(vessels.value);
    else delete side.vessels;
    markEdit();
  };
  append('p', 'For a fleet comparison, describe which vessels count and enter a total for each side.');
  field(u, 'name', 'Formation name');
  names(u, 'Unit commanders');
  field(u, 'short', 'Map label');
  field(u, 'kind', 'Formation type or company count');
  select(
    'Map figure',
    [
      ['', 'Side default'],
      ['citizen', 'Civilian'],
      ['guard', 'Guard'],
      ['swiss', 'Swiss'],
      ['prussian', 'Prussian'],
      ['veteran', 'Veteran'],
      ['officer', 'Officer'],
      ['rider', 'Mounted'],
      ['wagon', 'Wagon train'],
      ['balloon', 'Tethered balloon'],
      ['ship', 'Ship'],
      ['boat', 'Open boat'],
    ],
    u.icon || '',
    (value) => changeFigure(u, value)
  );
  peopleInput(u, 'Unit size (people)');
  field(u, 'strengthNote', 'Strength note');
  select(
    'Unit in side total',
    [
      ['in', 'Included'],
      ['out', 'Separate detachment'],
    ],
    u.separate ? 'out' : 'in',
    (v) => {
      u.separate = v === 'out';
      markEdit();
    }
  );
  append('p', 'Enter the inclusive side total once. Leave unknown headcounts blank.');
  field(u, 'note', 'Formation notes', 3);

  function entries(key, mapped) {
    const group = u[key] ?? [];
    for (const [i, record] of group.entries()) {
      const pair = row();
      field(record, 'name', 'Name', 0, pair).dataset.entry = key;
      field(record, 'role', 'Role or command', 0, pair);
      button(
        'Remove',
        () => {
          group.splice(i, 1);
          if (!group.length) delete u[key];
          markEdit();
          drawForm();
        },
        pair
      );
      if (mapped) {
        const offsets = row();
        ['East offset', 'South offset'].forEach((label, j) => {
          const box = field(record.offset, j, label, 0, offsets);
          box.type = 'number';
          box.min = -150;
          box.max = 150;
          box.step = 'any';
          box.required = true;
          box.oninput = () => {
            record.offset[j] = box.valueAsNumber;
            markEdit();
          };
        });
      }
    }
    const add = button(mapped ? 'Add mapped entry' : 'Add roster entry', () => {
      const entry = { name: '', role: '' };
      if (mapped) entry.offset = [0, 0];
      (u[key] ??= []).push(entry);
      markEdit();
      drawForm();
      const boxes = form.querySelectorAll('input[data-entry="' + key + '"]');
      boxes[boxes.length - 1]?.focus();
    });
    add.disabled = group.length >= (mapped ? 18 : 100);
  }
  append('p', 'Mapped entries move with this unit. Offsets give positions relative to the unit marker.');
  entries('children', true);
  append('p', 'Roster entries are searchable and have no separate position or headcount.');
  entries('roster', false);
  const add = row();
  order.sides.forEach((s, i) => button(i ? 'Add red unit' : 'Add blue unit', () => addUnit(s), add));
}
