import { attr } from '../ui/dom.js';

const coverage = {
  direct: 'Nafziger · Same action',
  context: 'Nafziger · Related forces only',
  none: 'No matching Nafziger return located',
};

const explanation = {
  corroborated: 'Separate accounts agree on this claim.',
  documented: 'A source supports this claim. Independence remains unconfirmed.',
  limited: 'Evidence covers only part of this claim or a wider force.',
  disputed: 'Accounts disagree. See the comparison and source notes.',
  illustrative: 'The map groups participants for clarity.',
  unverified: 'No adequate source found for this claim.',
};

const display = (rating) => rating[0].toUpperCase() + rating.slice(1);

function assessment(title, item) {
  const numbers = item.sources.length ? ' [' + item.sources.join(', ') + ']' : '';
  return (
    '<div class="assessment"><strong>' +
    attr(title) +
    '</strong><span title="' +
    attr(explanation[item.rating]) +
    '">' +
    display(item.rating) +
    numbers +
    '</span></div>'
  );
}

function force(data) {
  let body = assessment('Identity', data.identity) + assessment('Participation', data.participation);
  if (data.people) body += assessment('People · ' + data.people.value.toLocaleString('en-US'), data.people);
  if (data.vessels) body += assessment('Vessels · ' + data.vessels.value, data.vessels);
  for (const commander of data.commanders ?? [])
    body += assessment('Command · ' + commander.name, commander);
  if (data.note) body += '<p>' + attr(data.note) + '</p>';
  for (const [key, label] of [
    ['children', 'Mapped entries'],
    ['roster', 'Roster entries'],
  ]) {
    if (!data[key]) continue;
    body +=
      '<details><summary>' +
      label +
      ' · ' +
      data[key].length +
      '</summary>' +
      data[key].map((entry) => assessment(entry.name + ' · ' + entry.role, entry)).join('') +
      '</details>';
  }
  return body;
}

// Reference numbers always match the exported roster and the field guide.
function bibliography(sources, refs) {
  return (
    '<div class="evidenceLinks">' +
    [...new Set(refs)]
      .sort((a, b) => a - b)
      .map((number) => {
        const [name, url, scope] = sources[number - 1];
        return (
          '<a href="' +
          attr(url) +
          '" target="_blank" rel="noopener noreferrer">[' +
          number +
          '] ' +
          attr(name) +
          '</a><span>' +
          attr(scope) +
          '</span>'
        );
      })
      .join('') +
    '</div>'
  );
}

function references(data) {
  const claims = [
    data.identity,
    data.participation,
    data.people,
    data.vessels,
    ...(data.commanders ?? []),
    ...(data.children ?? []),
    ...(data.roster ?? []),
  ];
  return claims.flatMap((c) => c?.sources ?? []);
}

export function evidencePanel(battle, unit) {
  const review = battle.pack?.orderOfBattle.verification;
  if (!review) return '';
  const { summary, checked, nafziger, sides, units } = review;
  const title = unit ? 'Formation evidence' : 'Order of battle evidence';
  const content = unit
    ? force(units[unit.id])
    : '<strong>' +
      coverage[nafziger.coverage] +
      '</strong><p>' +
      attr(summary) +
      ' [' +
      review.sources.join(', ') +
      ']</p>' +
      sides
        .map((side) => '<details><summary>' + attr(side.name) + '</summary>' + force(side) + '</details>')
        .join('');
  const refs = unit
    ? references(units[unit.id])
    : [...review.sources, ...nafziger.sources, ...sides.flatMap(references)];
  return (
    '<details class="evidence"><summary>' +
    title +
    '</summary><div class="checked">Reviewed ' +
    checked +
    '</div>' +
    content +
    '<details><summary>How to read the ratings</summary>' +
    Object.entries(explanation)
      .map(([rating, meaning]) => '<p><b>' + display(rating) + '</b> · ' + meaning + '</p>')
      .join('') +
    '<p>Roster evidence covers the listed association. Exact attendance, placement and timing may differ.</p></details>' +
    bibliography(battle.sources, refs) +
    '</details>'
  );
}
