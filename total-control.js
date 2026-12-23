(() => {
  const key = 'halo-total-control-v1';
  const teams = ['Red', 'Blue'];
  const names = ['A', 'B', 'C'];
  const positions = [['A2','E4','F7'], ['C2','D5','H7'], ['F2','F5','A7'], ['H2','C4','C7']];
  const get = id => document.getElementById(id);
  const group = roll => Math.floor((roll - 1) / 2);
  function rollLayout(previous) {
    const choices = [1,2,3,4,5,6,7,8].filter(n => group(n) !== group(previous));
    return choices[Math.floor(Math.random() * choices.length)];
  }
  const fresh = () => ({round:1, roll:rollLayout(0), owners:['Neutral','Neutral','Neutral'], Red:0, Blue:0, ended:false, overtime:false});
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
  function takeZone(index, team) {
    change(() => {
      state.owners[index] = state.owners[index] === 'Neutral' ? team : 'Neutral';
      if (state.owners.every(owner => owner === team)) {
        state[team]++;
        if (state[team] === 3) state.ended = true;
        else {
          state.roll = rollLayout(state.roll);
          state.owners.fill('Neutral');
        }
      }
    });
  }
  function render() {
    get('round').textContent = 'Round ' + state.round;
    get('score').textContent = 'Red ' + state.Red + ' · Blue ' + state.Blue;
    get('layout').textContent = 'Zone layout · d8 roll ' + state.roll;
    get('zones').replaceChildren(...names.map((name,index) => {
      const owner = state.owners[index];
      const field = document.createElement('fieldset');
      const label = document.createElement('legend');
      label.textContent = 'Zone ' + name + ' · ' + positions[group(state.roll)][index] + ' · ' + owner;
      field.append(label);
      for (const team of teams) {
        const button = document.createElement('button');
        button.className = team.toLowerCase();
        button.textContent = team + (owner === 'Neutral' ? ' captures' : ' neutralises');
        button.disabled = state.ended || owner === team;
        button.onclick = () => takeZone(index,team);
        field.append(button);
      }
      return field;
    }));
    let status = state.overtime ? 'Playing to 3 points' : 'In progress';
    if (state.ended) status = state.Red === state.Blue ? 'Draw' : (state.Red > state.Blue ? 'Red' : 'Blue') + ' wins';
    get('status').textContent = status;
    get('end').disabled = state.ended;
    get('extend').hidden = !(state.ended && state.round === 8 && Math.max(state.Red,state.Blue) < 3);
    get('undo').disabled = !history.length;
  }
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
