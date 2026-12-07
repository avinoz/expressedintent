/* Shared by the admin and client portals.
   In any table column where cells hold a pill or a button (statuses, actions, or a mix of both),
   the first pill/button in each cell gets the same width: the widest one in that column. */
function equalizeColumns(root) {
  const CTL = '.pill,.btn,.fpill,.fbtn';
  (root || document).querySelectorAll('table').forEach(t => {
    const cols = new Map();
    for (const tr of t.rows) [...tr.cells].forEach((td, i) => {
      const c = td.querySelector(CTL);
      if (c) (cols.get(i) || cols.set(i, []).get(i)).push(c);
    });
    cols.forEach(list => {
      list.forEach(e => { e.style.minWidth = ''; });
      const shown = list.filter(e => e.offsetWidth);
      if (shown.length < 2) return;
      const w = Math.max(...shown.map(e => e.offsetWidth));
      list.forEach(e => { e.style.minWidth = w + 'px'; e.style.justifyContent = 'center'; e.style.boxSizing = 'border-box'; });
    });
  });
}
