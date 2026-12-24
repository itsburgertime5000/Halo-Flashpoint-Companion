(() => {
  const $ = id => document.getElementById(id);
  const teams = ['red','blue'];
  const groups = {
    North:['D1','E1','D2','E2'], West:['A4','B4','A5','B5'],
    Centre:['D4','E4','D5','E5'], East:['G4','H4','G5','H5'], South:['D7','E7','D8','E8']
  };
  const weapons = new Set(['C3','F3','C6','F6']);
  const redDeploy = new Set(['A1','B1','A2','G1','H1','H2']);
  const blueDeploy = new Set(['A7','A8','B8','H7','G8','H8']);
  const entries = [
    ['red','top','C1'],['red','top','F1'],['red','left','A1'],['red','right','H1'],
    ['blue','bottom','B8'],['blue','bottom','G8'],['blue','left','A6'],['blue','right','H6']
  ];
  const fresh = () => ({
    round:1, red:0, blue:0, ended:false, items:[], spawnMode:'official',
    zones:Object.fromEntries(Object.keys(groups).map(name => [name,{red:0,blue:0,owner:'',eligible:'',fort:false}])),
    rewards:{red:'',blue:''}
  });
  const key = 'dominion-v1';
  let game = fresh();
  try { game = JSON.parse(localStorage.getItem(key)) || game; } catch {}
  const history = [];
  function save() {
    try {localStorage.setItem(key,JSON.stringify(game));} catch {}
    render();
  }
  function change(fn) {
    history.push(JSON.stringify(game));
    fn();
    save();
  }
  const spawner = createItemSpawner({
    grid:$('board'),current:()=>game,change,log:()=>{},
    forbidden:cell=>redDeploy.has(cell)||blueDeploy.has(cell),respawns:new Set(entries.map(entry=>entry[2]))
  });
  $('edges').innerHTML = entries.map(([team,edge,cell]) => {
    const horizontal = edge === 'bottom' || edge === 'top';
    const index = horizontal ? cell.charCodeAt(0)-65 : Number(cell[1])-1;
    return '<span class="edge-marker '+edge+'" style="'+(horizontal?'left':'top')+':'+((index+.5)*12.5)+'%"><img class="spawn-icon '+edge+'" src="assets/spawn-'+team+'.png" alt="'+team+' respawn at '+cell+'"></span>';
  }).join('');
  function renderBoard() {
    const tiles = [];
    for (let row=1;row<=8;row++) for (const col of 'ABCDEFGH') {
      const cell = col+row;
      const name = Object.keys(groups).find(n=>groups[n].includes(cell));
      const zone = game.zones[name];
      const style = zone ? 'zone '+zone.owner+'-zone' : redDeploy.has(cell)?'red':blueDeploy.has(cell)?'blue':'';
      const count = game.items.filter(item=>item===cell).length;
      tiles.push('<div class="tile '+style+'" data-cell="'+cell+'" '+(count?'role="button" tabindex="0"':'')+'><small>'+cell+'</small>'+(weapons.has(cell)?'W':'')+itemTokenMarker(count)+'</div>');
    }
    $('board').innerHTML=tiles.join('');
  }
  function render() {
    $('round').textContent='Round '+game.round+' of 8';
    for (const team of teams) {
      $(team+'-score').textContent = game[team];
      $(team+'-meter').style.width = Math.min(game[team]*5,100)+'%';
    }
    for (const button of document.querySelectorAll('[data-delta]')) {
      button.disabled = game.ended || (button.dataset.delta === '-1' && !game[button.dataset.team]);
    }
    $('status').textContent=game.ended ? (game.blue===game.red?'Draw':(game.blue>game.red?'Blue':'Red')+' wins') : '● IN PROGRESS';
    $('end').disabled=game.ended;
    $('undo').disabled=!history.length;
    $('zones').innerHTML=Object.entries(game.zones).map(([name,z])=>{
      const owner=z.owner;
      const enemy=owner==='red'?'blue':'red';
      const majority = z.red === z.blue ? (z.red ? 'tie' : '') : (z.red > z.blue ? 'red' : 'blue');
      const presence = teams.includes(majority) && z.red && z.blue ? majority+'-mixed' : majority;
      const controlling = !z.fort && teams.includes(majority) ? majority : owner;
      const choices = [['','Empty'],['red','Red'],['blue','Blue'],['tie','Tied · both present'],['red-mixed','Red majority · contested'],['blue-mixed','Blue majority · contested']];
      const options = choices.map(([value,label]) =>
        '<option value="'+value+'" '+(presence === value ? 'selected' : '')+'>'+label+'</option>').join('');
      const fort=owner && owner===z.eligible && !z.fort && z[owner]>0 && !z[enemy] && !game.ended;
      const reward=game.round===6 && z.fort && !game.rewards[owner] && !game.ended;
      return '<div data-zone="'+name+'"><label>'+name+' · '+(controlling || 'Neutral')+(z.fort?' · Fortified':'')+
        '<select data-presence data-owner="'+controlling+'" '+(game.ended?'disabled':'')+'>'+options+'</select></label>'+
        (fort?'<button class="smallbtn" data-fort>Fortify</button>':'')+
        (reward?'<button class="smallbtn" data-reward>Place weapon token</button>':'')+
        (game.rewards[owner]===name?'Weapon token awarded':'')+'</div>';
    }).join('');
    renderBoard();
    spawner.render(game.ended);
  }
  $('zones').onchange=e=>{
    const input=e.target;
    if(!input.matches('[data-presence]'))return;
    const z=game.zones[input.closest('[data-zone]').dataset.zone];
    change(()=>{
      for (const team of teams) {
        if (input.value.endsWith('-mixed')) z[team] = input.value.startsWith(team) ? 2 : 1;
        else z[team] = Number(input.value === team || input.value === 'tie');
      }
    });
  };
  $('zones').onclick=e=>{
    if(!e.target.matches('[data-fort],[data-reward]'))return;
    const name=e.target.closest('[data-zone]').dataset.zone;
    const z=game.zones[name];
    change(()=>{
      if(e.target.hasAttribute('data-fort'))z.fort=true;
      else game.rewards[z.owner]=name;
    });
  };
  const mapPanel = $('map-panel');
  const openMap = $('open-map');
  function setMapOpen(open) {
    mapPanel.inert = !open;
    mapPanel.classList.toggle('is-open', open);
    document.querySelector('main').inert = open;
    document.body.classList.toggle('map-opened', open);
    $('map-backdrop').hidden = !open;
    openMap.setAttribute('aria-expanded', String(open));
    (open ? $('close-map') : openMap).focus();
  }
  openMap.onclick = () => setMapOpen(true);
  $('close-map').onclick = $('map-backdrop').onclick = () => setMapOpen(false);
  document.addEventListener('keydown', event => {
    if (event.key === 'Escape' && !mapPanel.inert) setMapOpen(false);
  });
  for (const button of document.querySelectorAll('[data-delta]')) {
    button.onclick = () => change(() => {
      const team = button.dataset.team;
      game[team] += Number(button.dataset.delta);
      game.ended = game[team] >= 20;
    });
  }
  $('end').onclick=()=>change(()=>{
    for(const z of Object.values(game.zones)){
      if(!z.fort && z.red!==z.blue)z.owner=z.red>z.blue?'red':'blue';
      if(z.owner!==z.eligible)z.eligible='';
      if(z.owner && z[z.owner]>0)game[z.owner]+=z.fort?4:1;
      if(game.round===2)z.eligible=z.owner;
    }
    game.ended=game.round===8 || Math.max(game.blue,game.red)>=20;
    if(!game.ended)game.round++;
  });
  $('undo').onclick=()=>{game=JSON.parse(history.pop());save();};
  $('reset').onclick=()=>{if(confirm('Start a new Dominion game?'))change(()=>{game=fresh();});};
  render();
})();
