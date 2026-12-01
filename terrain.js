// Crates occupy two consecutive cells along their long axis. Place lower pieces first.
function mapTerrain(horizontalCrates, verticalCrates, towers) {
  const cells = new Map();

  function cover(cell, artwork) {
    if (!cells.has(cell)) cells.set(cell, []);
    cells.get(cell).push(artwork);
  }

  for (const start of horizontalCrates) {
    cover(start, 'crate first');
    cover(String.fromCharCode(start.charCodeAt(0) + 1) + start.slice(1), 'crate second');
  }
  for (const start of verticalCrates) {
    cover(start, 'crate vertical first');
    cover(start[0] + (Number(start.slice(1)) + 1), 'crate vertical second');
  }
  for (const cell of towers) cover(cell, 'tower');

  return {
    has: cell => cells.has(cell),
    description(cell) {
      const layers = cells.get(cell);
      if (!layers) return '';
      const pieces = layers.map(layer => layer === 'tower' ? 'tower' : 'UNSC crate');
      return ' · ' + pieces.reverse().join(' on ') + ' · +' + layers.length + (layers.length === 1 ? ' floor' : ' floors');
    },
    artwork(cell) {
      const layers = cells.get(cell);
      if (!layers) return '';
      const artwork = layers.map(layer =>
        `<span aria-hidden="true" class="terrain-art ${layer}"></span>`
      ).join('');
      return artwork + `<span aria-hidden="true" class="terrain-floor">+${layers.length}</span>`;
    }
  };
}
