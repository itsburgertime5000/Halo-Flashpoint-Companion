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
    teams.forEach(t=>$(t).textContent=t.toUpperCase()+' '+game[t]+' VP');
    $('status').textContent=game.ended ? (game.blue===game.red?'Draw':(game.blue>game.red?'Blue':'Red')+' wins') : '';
    $('end').disabled=game.ended;
    $('undo').disabled=!history.length;
    $('zones').innerHTML=Object.entries(game.zones).map(([name,z])=>{
      const owner=z.owner;
      const enemy=owner==='red'?'blue':'red';
      const inputs=teams.map(t=>'<label>'+t+' <input type="number" min="0" step="1" aria-label="'+name+' '+t+' models" data-team="'+t+'" value="'+z[t]+'" '+(game.ended?'disabled':'')+'></label>').join('');
      const fort=owner && owner===z.eligible && !z.fort && z[owner]>0 && !z[enemy] && !game.ended;
      const reward=game.round===6 && z.fort && !game.rewards[owner] && !game.ended;
      return '<div class="zone-row" data-zone="'+name+'"><strong>'+name+' · '+(owner||'Neutral')+(z.fort?' · Fortified':'')+'</strong>'+inputs+
        (fort?'<button class="smallbtn" data-fort>Fortify</button>':'')+
        (reward?'<button class="smallbtn" data-reward>Place weapon token</button>':'')+
        (game.rewards[owner]===name?'Weapon token awarded':'')+'</div>';
    }).join('');
    $('kills').innerHTML=game.round<6?'':teams.map(t=>'<button class="smallbtn" data-kill="'+t+'" '+(game.ended?'disabled':'')+'>'+t.toUpperCase()+' kill +1 VP</button>').join('');
    renderBoard();
    spawner.render(game.ended);
  }
  $('zones').onchange=e=>{
    const input=e.target;
    if(!input.dataset.team)return;
    const z=game.zones[input.closest('[data-zone]').dataset.zone];
    change(()=>{z[input.dataset.team]=Math.max(0,Math.floor(Number(input.value)||0));});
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
  $('kills').onclick=e=>{
    const team=e.target.dataset.kill;
    if(team)change(()=>{game[team]++;game.ended=game[team]>=20;});
  };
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
