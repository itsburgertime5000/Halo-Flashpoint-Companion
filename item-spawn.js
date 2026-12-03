// Each mission supplies its deployment restrictions and its normal undo/save transaction.
function createItemSpawner({grid, allowPickup = () => true, current, change, log, forbidden, respawns, balancedEight, columns = 'ABCDEFGH'}) {
  const panel = document.querySelector('.item-spawner');
  panel.innerHTML = `
    <label for="spawn-mode">Item spawn mode</label>
    <select id="spawn-mode"><option value="official">Official D8</option><option value="balanced">Balanced D8</option></select>
    <p class="spawn-help"></p>
    <div class="spawn-actions">
      <button type="button" data-spawn="eight">Spawn 8 items</button>
      <button type="button" data-spawn="one">Add 1 item</button>
      <button type="button" data-spawn="clear">Clear items</button>
    </div>
    <p>Tap a cube with an item to pick up one token. Use Add 1 item to replenish it.</p>
    <p class="spawn-report" aria-live="polite"></p>`;
  const select = panel.querySelector('select');
  const pick = pool => pool[Math.floor(Math.random() * pool.length)];
  const bands = [[], [], []];
  for (let row = 2; row <= 7; row++) {
    for (const column of columns) {
      const cell = column + row;
      if (!forbidden(cell) && !respawns.has(cell)) bands[Math.floor((row - 2) / 2)].push(cell);
    }
  }
  function official() {
    let cell;
    do {
      const boardColumns = columns.length === 16 ? pick([columns.slice(0, 8), columns.slice(8)]) : columns;
      cell = pick(boardColumns) + (1 + Math.floor(Math.random() * 8));
    } while (forbidden(cell));
    return cell;
  }
  function extra() {
    if (current().spawnMode !== 'balanced') return official();
    const pool = bands.flat();
    const free = pool.filter(cell => !(current().items || []).includes(cell));
    return pick(free.length ? free : pool);
  }
  function eight() {
    if (current().spawnMode !== 'balanced') return Array.from({length:8}, official);
    if (balancedEight) return balancedEight();
    return bands.flatMap((band, index) => {
      const pool = band.slice();
      return Array.from({length:[3,2,3][index]}, () =>
        pool.splice(Math.floor(Math.random() * pool.length), 1)[0]);
    });
  }
  select.onchange = () => change(() => {
    current().spawnMode = select.value;
    log('Item spawn mode set to ' + select.selectedOptions[0].textContent + '.');
  });
  panel.querySelector('.spawn-actions').onclick = event => {
    const action = event.target.closest('button')?.dataset.spawn;
    if (!action) return;
    change(() => {
      const game = current();
      if (action === 'eight') game.items = eight();
      if (action === 'one') game.items = [...(game.items || []), extra()];
      if (action === 'clear') game.items = [];
      log(action === 'clear' ? 'Item markers cleared.' : 'Item locations: ' + game.items.join(', ') + '.');
    });
  };
  function pickUp(event) {
    const tile = event.target.closest('[data-cell]');
    if (!tile || select.disabled || !allowPickup()) return;
    const cell = tile.dataset.cell;
    const index = current().items?.indexOf(cell) ?? -1;
    if (index < 0) return;
    // A pickup takes precedence over this cube's mission-specific click action.
    event.stopImmediatePropagation();
    change(() => {
      current().items.splice(index, 1);
      log('Picked up one item at ' + cell + '.');
    });
  }
  grid.addEventListener('click', pickUp, true);
  grid.addEventListener('keydown', event => {
    if (event.target.matches('[role="button"][data-cell]') && ['Enter', ' '].includes(event.key)) {
      event.preventDefault();
      event.target.click();
    }
  });
  return {
    render(ended) {
      const {spawnMode, items = []} = current();
      select.value = spawnMode === 'balanced' ? 'balanced' : 'official';
      select.disabled = Boolean(ended);
      panel.querySelector('.spawn-help').textContent = select.value === 'balanced'
        ? 'House rule. Place 3 distinct items in rows 2–3, 2 in rows 4–5 and 3 in rows 6–7. Skip deployment and respawn-entry cubes.'
        : (columns.length === 16 ? 'Choose a random board half. ' : '') + 'Roll a D8 for the column and a D8 for the row. Reroll excluded cubes. Multiple items can share a cube.';
      for (const button of panel.querySelectorAll('button')) {
        button.disabled = Boolean(ended) || (button.dataset.spawn === 'clear' && !items.length);
      }
      panel.querySelector('.spawn-report').textContent = items.length
        ? items.length + ' item' + (items.length === 1 ? '' : 's') + ' · ' + items.join(', ')
        : 'No items on the map.';
    }
  };
}

function itemTokenMarker(count) {
  return count ? '<span class="spawn-token" aria-label="' + count + ' item tokens">' + count + '</span>' : '';
}
