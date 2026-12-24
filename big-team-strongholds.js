(() => {
  'use strict';
  const columns = 'ABCDEFGHIJKLMNOP';
  const key = 'big-team-strongholds-v1';
  const values = {top:3, left:2, right:2, bottom:3};
  const zoneCells = {
    top:['H2','I2','H3','I3'],
    left:['E4','F4','E5','F5'],
    right:['K4','L4','K5','L5'],
    bottom:['H6','I6','H7','I7']
  };
  const weapons = new Set(['E2','M2','I4','H5','E7','M7']);
  const respawns = {C1:'red', H1:'red', I1:'red', N1:'blue', C8:'red', H8:'blue', I8:'blue', N8:'blue'};
  const get = id => document.getElementById(id);
  const fresh = () => ({round:1, red:0, blue:0, zones:{top:'',left:'',right:'',bottom:''}, ended:false, items:[], spawnMode:'official'});
  let state = fresh();
  let history = [];
  try {
    const saved = JSON.parse(localStorage.getItem(key));
    if (saved && saved.state && Array.isArray(saved.history)) {
      state = saved.state;
      history = saved.history;
    }
  } catch {}
  function save() {
    try { localStorage.setItem(key, JSON.stringify({state, history})); } catch {}
    render();
  }
  function change(action) {
    if (state.ended) return;
    history.push(JSON.stringify(state));
    action();
    if (state.red >= 50 || state.blue >= 50) state.ended = true;
    save();
  }
  const deployment = cell => 'ABC'.includes(cell[0]) ? 'red' : 'NOP'.includes(cell[0]) ? 'blue' : '';
  const spawner = createItemSpawner({grid:get('board'), current:() => state, change, log:() => {}, forbidden:cell => Boolean(deployment(cell)), respawns:new Set(Object.keys(respawns)), columns});
  function render() {
    get('round').textContent = 'ROUND ' + String(state.round).padStart(2, '0') + ' / 06';
    get('status').textContent = state.ended ? state.red === state.blue ? 'Draw' : (state.red > state.blue ? 'Red' : 'Blue') + ' team wins' : '● IN PROGRESS';
    get('status').classList.toggle('over', state.ended);
    for (const team of ['red','blue']) {
      get(team + '-score').textContent = state[team];
      get(team + '-meter').style.width = Math.min(100, state[team] * 2) + '%';
    }
    for (const select of document.querySelectorAll('[data-zone]')) {
      select.value = state.zones[select.dataset.zone];
      select.dataset.owner = select.value;
      select.disabled = state.ended;
    }
    for (const button of document.querySelectorAll('[data-team]')) button.disabled = state.ended || (button.dataset.delta === '-1' && state[button.dataset.team] === 0);
    get('end').disabled = state.ended;
    get('undo').disabled = !history.length;
    const tiles = [];
    for (let row = 1; row <= 8; row++) {
      for (const col of columns) {
        const cell = col + row;
        const zone = Object.keys(zoneCells).find(name => zoneCells[name].includes(cell));
        const count = state.items.filter(item => item === cell).length;
        const respawn = respawns[cell] ? '<span style="position:absolute;'+ (row === 1 ? 'top' : 'bottom') + ':0;right:2px;color:'+(respawns[cell] === 'red' ? '#ff8a8a' : '#83c9ff')+'">R</span>' : '';
        tiles.push('<div data-cell="' + cell + '" ' + (count ? 'role="button" tabindex="0"' : '') + ' class="tile ' + (zone ? 'zone' : deployment(cell)) + '"><small>' + cell + '</small>' + (zone ? values[zone] : weapons.has(cell) ? 'W' : '') + respawn + itemTokenMarker(count) + '</div>');
      }
    }
    get('board').innerHTML = tiles.join('');
    spawner.render(state.ended);
  }
  for (const select of document.querySelectorAll('[data-zone]')) select.onchange = () => change(() => {state.zones[select.dataset.zone] = select.value;});
  for (const button of document.querySelectorAll('[data-team]')) button.onclick = () => change(() => {state[button.dataset.team] += Number(button.dataset.delta);});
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
    for (const zone of Object.keys(values)) {
      const team = state.zones[zone];
      if (team) state[team] += values[zone];
    }
    if (state.round === 6) state.ended = true;
    else if (state.red < 50 && state.blue < 50) {
      state.round++;
      state.zones = {top:'',left:'',right:'',bottom:''};
    }
  });
  get('undo').onclick = () => {if (history.length) {state = JSON.parse(history.pop()); save();}};
  get('reset').onclick = () => {
    if (confirm('Start a new Big Team Strongholds game?')) {state = fresh(); history = []; save();}
  };
  render();
})();
