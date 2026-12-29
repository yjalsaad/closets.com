// Writes the boards of every shop picture for Blender: node jobs.mjs <folder>. The boards are the ones the designer draws and Bonsai prices (src/bloom/model.js), so a picture can never show another piece.
import fs from 'fs'; import path from 'path'; import { fileURLToPath } from 'url';
const here = path.dirname(fileURLToPath(import.meta.url)), out = process.argv[2]; fs.mkdirSync(out, { recursive: true });
const M = await import('data:text/javascript,' + encodeURIComponent(fs.readFileSync(path.join(here, '../../../src/bloom/model.js'), 'utf8')));
const one = (id, d) => { const f = M.finish(d.q); fs.writeFileSync(path.join(out, id + '.json'), JSON.stringify({ id, design: d, finish: { id: f.id, hex: f.hex, wood: !!f.wood, paint: f.group === 'paint' }, boards: M.boards(d), cells: M.cells(d), topBox: M.topBox(d) })); };
M.PRESETS.forEach(p => one(p.id, p.design)); ['b3', 'w1'].forEach(id => M.FINISHES.forEach(f => one(`${id}-${f.id}`, M.change(M.preset(id).design, { q: f.id }))));
