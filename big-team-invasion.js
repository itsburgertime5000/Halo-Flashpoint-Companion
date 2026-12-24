(() => {
  const columns = 'ABCDEFGHIJKLMNOP';
  const weapons = new Set(['C1', 'L1', 'G2', 'G7', 'C8', 'L8']);
  const zones = new Set(['J1','K1','J2','K2','J7','K7','J8','K8']);
  const deployment = cell => 'AB'.includes(cell[0]) ? 'blue' : cell[0] === 'P' ? 'red' : '';
  const key = 'big-team-invasion-v1';
  const fresh = () => ({round:1, north:false, south:false, spawned:0, returned:0, outcome:'', items:[], spawnMode:'official'});
  const get = id => document.getElementById(id);
  let state = fresh();
  try { state = {...state, ...JSON.parse(localStorage.getItem(key))}; } catch {}
  const history = [];
  function save() {
    try { localStorage.setItem(key, JSON.stringify(state)); } catch {}
    render();
  }
  function change(action) {
    history.push(JSON.stringify(state));
    action();
    save();
  }
  const spawner = createItemSpawner({grid: document.getElementById("board"), current:() => state, change, log:() => {},
    forbidden:cell => Boolean(deployment(cell)), respawns:new Set(), columns});
  function render() {
    get('round').textContent = 'ROUND ' + String(state.round).padStart(2,'0') + ' / 08';
    get('status').textContent = state.outcome || '● IN PROGRESS';
    get('status').classList.toggle('over', Boolean(state.outcome));
    get('returned').textContent = state.returned;
    get('seed-meter').style.width = (50 * state.returned) + '%';
    get('seeds').textContent = 'Power Seeds in play: ' + (state.spawned - state.returned);
    for (const id of ['north','south','deposit','end','eliminate']) get(id).disabled = Boolean(state.outcome);
    get('deposit').disabled ||= state.spawned === state.returned || state.returned >= 2;
    get('undo').disabled = !history.length;
    for (const id of ['north','south']) get(id).checked = state[id];
    const tiles = [];
    for (let row = 1; row <= 8; row++) {
      for (const col of columns) {
        const cell = col + row;
        const marker = zones.has(cell) ? 'X' : weapons.has(cell) ? 'W' : ['A3','A6'].includes(cell) ? '<img class="seed-icon" src="assets/power-seed.png" alt="Power Seed return cube">' : '';
        const count = state.items.filter(item => item === cell).length;
        tiles.push('<div data-cell="' + cell + '" ' + (count ? 'role="button" tabindex="0"' : '') + ' class="tile ' + (zones.has(cell) ? 'zone' : deployment(cell)) + '"><small>' + cell + '</small>' + marker + itemTokenMarker(count) + '</div>');
      }
    }
    get('board').innerHTML = tiles.join('');
    spawner.render(state.outcome);
  }
  for (const id of ['north','south']) get(id).onchange = () => change(() => {state[id] = get(id).checked;});
  const mapPanel = get('map-panel');
  const openMap = get('open-map');
  function setMapOpen(open) {
    mapPanel.inert = !open;
    mapPanel.classList.toggle('is-open', open);
    document.querySelector('main').inert = open;
    document.body.classList.toggle('map-opened', open);
    get('map-backdrop').hidden = !open;
    openMap.setAttribute('aria-expanded', String(open));
    (open ? get('close-map') : openMap).focus();
  }
  openMap.onclick = () => setMapOpen(true);
  get('close-map').onclick = get('map-backdrop').onclick = () => setMapOpen(false);
  document.addEventListener('keydown', event => {
    if (event.key === 'Escape' && !mapPanel.inert) setMapOpen(false);
  });
  get('deposit').onclick = () => change(() => {state.returned++;});
  get('end').onclick = () => change(() => {
    state.spawned += Number(state.north) + Number(state.south);
    state.north = state.south = false;
    if (state.returned >= 2) state.outcome = 'Blue Team wins · Two Power Seeds returned.';
    else if (state.round === 8) state.outcome = 'Round limit reached.';
    else state.round++;
  });
  get('eliminate').onclick = () => change(() => {state.outcome = 'Red Team wins · Blue Team eliminated.';});
  get('undo').onclick = () => {state = JSON.parse(history.pop()); save();};
  get('reset').onclick = () => {
    if (confirm('Start a new Big Team Invasion game?')) change(() => {state = fresh();});
  };
  render();
})();
