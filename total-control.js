(() => {
  const key = 'halo-total-control-v1';
  const names = ['A', 'B', 'C'];
  const positions = [['A2','E4','F7'], ['C2','D5','H7'], ['F2','F5','A7'], ['H2','C4','C7']];
  const get = id => document.getElementById(id);
  const group = roll => Math.floor((roll - 1) / 2);
  function rollLayout(previous) {
    const choices = [1,2,3,4,5,6,7,8].filter(n => group(n) !== group(previous));
    return choices[Math.floor(Math.random() * choices.length)];
  }
  const fresh = () => ({round:1, roll:rollLayout(0), items:[], spawnMode:'official', Red:0, Blue:0, ended:false, overtime:false});
  let state = fresh();
  let history = [];
  try {
    const saved = JSON.parse(localStorage.getItem(key));
    if (saved) ({state, history} = saved);
  } catch {}
  function save() {
    try { localStorage.setItem(key, JSON.stringify({state, history})); } catch {}
    render();
  }
  function change(fn) {
    history.push(JSON.stringify(state));
    fn();
    save();
  }
  const weapons = new Set(['D3','G4','B5','E6']);
  const deployment = new Set(['A1','B1','G1','H1','A8','B8','G8','H8']);
  const spawner = createItemSpawner({
    grid:get('board'), current:() => state, change, log:() => {},
    forbidden:cell => deployment.has(cell),
    respawns:new Set(['D1','A4','H4','A5','H5','E8'])
  });
  for (const button of document.querySelectorAll('[data-team]')) {
    button.onclick = () => change(() => {
      const team = button.dataset.team;
      const delta = Number(button.dataset.delta);
      state[team] += delta;
      if (state[team] === 3) state.ended = true;
      else if (delta > 0) state.roll = rollLayout(state.roll);
    });
  }
  function render() {
    get('round').textContent = 'ROUND ' + String(state.round).padStart(2, '0') + (state.overtime ? ' · OVERTIME' : ' / 08');
    for (const team of ['Red','Blue']) {
      get(team).textContent = state[team];
      get(team + '-meter').style.width = (100 * state[team] / 3) + '%';
    }
    for (const button of document.querySelectorAll('[data-team]')) {
      button.disabled = state.ended || (button.dataset.delta === '-1' && !state[button.dataset.team]);
    }
    get('layout').textContent = 'Active zones · d8 roll ' + state.roll;
    const zones = positions[group(state.roll)];
    const tiles = [];
    for (let row = 1; row <= 8; row++) {
      for (const column of 'ABCDEFGH') {
        const cell = column + row;
        const zone = zones.indexOf(cell);
        const count = (state.items || []).filter(item => item === cell).length;
        const tile = document.createElement('div');
        tile.className = 'tile';
        if (zone >= 0) tile.classList.add('zone','active');
        if (deployment.has(cell)) tile.classList.add(row === 1 ? 'red-deploy' : 'blue-deploy');
        tile.dataset.cell = cell;
        if (count && !state.ended) {
          tile.setAttribute('role','button');
          tile.tabIndex = 0;
          tile.setAttribute('aria-label','Pick up one item at ' + cell);
        }
        const objective = zone >= 0 ? '<span class="zone-letter">'+names[zone]+'</span><span class="zone-overlay" aria-hidden="true"></span>' : '';
        const weapon = weapons.has(cell) ? '<span class="weapon">W</span>' : '';
        tile.innerHTML = '<span class="coord">'+cell+'</span>' + objective + weapon + itemTokenMarker(count);
        tiles.push(tile);
      }
    }
    get('board').replaceChildren(...tiles);
    spawner.render(state.ended);
    let status = state.overtime ? 'Playing to 3 points' : 'In progress';
    if (state.ended) status = state.Red === state.Blue ? 'Draw' : (state.Red > state.Blue ? 'Red' : 'Blue') + ' wins';
    get('status').textContent = (state.ended ? '' : '● ') + status.toUpperCase();
    get('status').classList.toggle('over', state.ended);
    get('end').disabled = state.ended;
    get('extend').hidden = !(state.ended && state.round === 8 && Math.max(state.Red,state.Blue) < 3);
    get('undo').disabled = !history.length;
  }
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
  get('end').onclick = () => change(() => {
    if (state.round === 8 && !state.overtime) state.ended = true;
    else state.round++;
  });
  get('extend').onclick = () => change(() => {state.ended = false; state.overtime = true; state.round++;});
  get('undo').onclick = () => {state = JSON.parse(history.pop()); save();};
  get('reset').onclick = () => {
    if (confirm('Start a new Total Control match?')) {state = fresh(); history = []; save();}
  };
  save();
})();
