(() => {
'use strict';
const $ = id => document.getElementById(id);
const key = 'halo_husky_siege_v1';
const terrain = mapTerrain(['D5', 'D8'], ['C2', 'F2'], ['A2', 'H2']);
const weapons = new Set(['B3', 'G3', 'C4', 'F4']);
const walls = {B7:'bottom-left', G7:'bottom-right'};
const goals = {blue:'C8', red:'F8'};
const teams = ['red', 'blue'];
const cells = Array.from({length:64}, (_, i) => 'ABCDEFGH'[i % 8] + (1 + Math.floor(i / 8)));
let placement = null;
let history = [];

function spawn(game) {
  const roll = 1 + Math.floor(Math.random() * 8);
  game.flag = {cell:roll <= 4 ? 'D2' : 'E2', carrier:null};
  game.log.unshift('D8 roll ' + roll + '. Flag spawned at ' + game.flag.cell + '.');
}
function fresh() {
  const game = {round:1, red:0, blue:0, ended:false, log:[]};
  spawn(game);
  return game;
}
function load() {
  try {
    const saved = JSON.parse(localStorage.getItem(key));
    if (saved && saved.game && Array.isArray(saved.history)) {
      history = saved.history;
      return saved.game;
    }
  } catch {}
  return fresh();
}
let game = load();
function save() {
  try { localStorage.setItem(key, JSON.stringify({game, history})); } catch {}
}
function act(change) {
  if (game.ended) return;
  history.push(JSON.stringify(game));
  if (history.length > 70) history.shift();
  change();
  game.ended ||= teams.some(t => game[t] >= 30);
  game.log.length = Math.min(50, game.log.length);
  placement = null;
  save();
  render();
}
function action(label, handler) {
  const button = document.createElement('button');
  button.className = 'smallbtn';
  button.textContent = label;
  button.onclick = handler;
  $('flag-actions').append(button);
}
function beginPlacement(kind) {
  placement = kind;
  $('landing-label').textContent = kind === 'Ranged kill'
    ? 'Resolve scatter on the board, then choose the landing cube.'
    : 'Choose the cube where the carrier dropped the flag.';
  $('landing-cell').value = '';
  render();
  $('landing-cell').focus();
}
function flagControls() {
  const carrier = game.flag.carrier;
  $('flag-status').textContent = carrier ? 'Carried by ' + carrier + ' fireteam.' : 'Loose flag at ' + game.flag.cell + '.';
  $('flag-actions').replaceChildren();
  $('landing').hidden = !placement;
  if (game.ended || placement) return;
  if (!carrier) {
    for (const team of teams) action('Pick up · ' + team, () => act(() => {
      game.log.unshift(team + ' picked up the flag at ' + game.flag.cell + '.');
      game.flag = {carrier:team, cell:null};
    }));
    return;
  }
  const enemy = carrier === 'red' ? 'blue' : 'red';
  action('Deposit at ' + goals[carrier] + ' · +6 VP', () => act(() => {
    game[carrier] += 6;
    game.log.unshift(carrier + ' deposited the flag at ' + goals[carrier] + ' for 6 VP.');
    game.flag = {carrier:null, cell:null};
    if (game[carrier] < 30) spawn(game);
  }));
  action('Assault kill · steal flag', () => act(() => {
    game[enemy]++;
    game.flag.carrier = enemy;
    game.log.unshift(enemy + ' earned 1 VP for an Assault kill and stole the flag.');
  }));
  action('Assault kill · leave flag', () => beginPlacement('Assault kill'));
  action('Ranged kill · scatter', () => beginPlacement('Ranged kill'));
  action('Drop at activation end', () => beginPlacement('Voluntary drop'));
}
$('landing-cell').innerHTML = '<option value="">Choose cube</option>' +
  cells.map(c => '<option>' + c + '</option>').join('');
$('place').onclick = () => {
  const cell = $('landing-cell').value;
  if (!cells.includes(cell) || !placement) return;
  act(() => {
    if (placement !== 'Voluntary drop') {
      const enemy = game.flag.carrier === 'red' ? 'blue' : 'red';
      game[enemy]++;
      game.log.unshift(enemy + ' earned 1 VP for the carrier kill.');
    }
    game.log.unshift(placement + ' · Flag placed at ' + cell + '.');
    game.flag = {carrier:null, cell};
  });
};
$('cancel').onclick = () => { placement = null; render(); };

const blue = new Set(['A6','A7','A8','B8']);
const red = new Set(['H6','H7','G8','H8']);
const itemSpawner = createItemSpawner({grid: document.getElementById("siege-grid"),
  current: () => game, change: act, log: text => game.log.unshift(text),
  forbidden: cell => blue.has(cell) || red.has(cell),
  respawns: new Set(['A3', 'H3', 'A4', 'H4', 'B8', 'G8'])
});
function renderMap() {
  $('siege-grid').innerHTML = cells.map(cell => {
    const range = cell === 'D2' ? '1–4' : cell === 'E2' ? '5–8' : '';
    const zone = teams.find(team => goals[team] === cell);
    const classes = ['tile'];
    if (blue.has(cell)) classes.push('blue-deploy');
    if (red.has(cell)) classes.push('red-deploy');
    if (range) classes.push('spawn');
    const count = (game.items || []).filter(item => item === cell).length;
    let art = terrain.artwork(cell) + itemTokenMarker(count);
    if (walls[cell]) art += '<img class="tactical-wall ' + walls[cell] + '" src="assets/unsc-l-wall.png" alt="L-wall">';
    if (range) art += '<span class="spawn-range">' + range + '</span>';
    if (weapons.has(cell)) art += '<span class="weapon">W</span>';
    if (zone) art += `<img class="goal" src="assets/siege-flag-${zone}.svg" alt="${zone} scoring zone">`;
    if (game.flag.cell === cell) art += '<span class="flag-marker" title="Loose flag">◆</span>';
    return '<div class="' + classes.join(' ') + '" ' + (count ? 'role="button" tabindex="0"' : '') + ' data-cell="' + cell + '"><span class="coord">' + cell + '</span>' + art + '</div>';
  }).join('');
}
function render() {
  itemSpawner.render(game.ended);
  $('round-title').textContent = 'ROUND ' + game.round + ' / 5 · FLAG RECOVERY';
  $('status').textContent = !game.ended ? '● IN PROGRESS' : game.red === game.blue ? 'DRAW' :
    (game.red > game.blue ? 'RED' : 'BLUE') + ' VICTORY';
  $('end-round').disabled = game.ended;
  $('undo').disabled = !history.length;
  for (const team of teams) {
    $(team + '-vp').textContent = game[team];
    $(team + '-meter').style.width = Math.min(100, game[team] / 30 * 100) + '%';
  }
  for (const b of document.querySelectorAll('[data-delta]')) {
    b.disabled = game.ended || (b.dataset.delta === '-1' && !game[b.dataset.team]);
  }
  flagControls();
  if (!game.flag.cell && !game.flag.carrier) $('flag-status').textContent = 'Flag deposited. Match complete.';
  $('log').replaceChildren(...game.log.map(text => {
    const li = document.createElement('li');
    li.textContent = text;
    return li;
  }));
  renderMap();
}
for (const b of document.querySelectorAll('[data-delta]')) b.onclick = () => act(() => {
  game[b.dataset.team] += Number(b.dataset.delta);
  game.log.unshift(b.dataset.team + ' ' + b.textContent + '.');
});
$('end-round').onclick = () => act(() => {
  game.log.unshift('Round ' + game.round + ' complete.');
  if (game.round === 5) game.ended = true;
  else game.round++;
});
$('undo').onclick = () => {
  if (!history.length) return;
  game = JSON.parse(history.pop());
  placement = null;
  save();
  render();
};
$('reset').onclick = () => {
  if (!confirm('Start a new Husky Siege match?')) return;
  history = [];
  placement = null;
  game = fresh();
  save();
  render();
};
let focusBefore=null;
function toggleMap(open){const aside=$('map-panel'),bg=$('map-backdrop');if(open){focusBefore=document.activeElement;aside.classList.add('is-open');aside.removeAttribute('inert');aside.setAttribute('aria-hidden','false');bg.hidden=false;document.body.classList.add('map-opened');$('open-map').setAttribute('aria-expanded','true');$('close-map').focus()}else{aside.classList.remove('is-open');aside.setAttribute('inert','');aside.setAttribute('aria-hidden','true');bg.hidden=true;document.body.classList.remove('map-opened');$('open-map').setAttribute('aria-expanded','false');if(focusBefore?.focus)focusBefore.focus()}}
$('open-map').addEventListener('click',()=>toggleMap(true));$('close-map').addEventListener('click',()=>toggleMap(false));$('map-backdrop').addEventListener('click',()=>toggleMap(false));document.addEventListener('keydown',e=>{if(e.key==='Escape'&&$('map-panel').classList.contains('is-open'))toggleMap(false)});
save();
render();
})();
