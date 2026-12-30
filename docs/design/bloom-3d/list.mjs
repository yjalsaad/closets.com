// node list.mjs OUT models.json: the parts written by pack.mjs (OUT/*.json) and items.json -> the list the website reads
import fs from 'fs'; import path from 'path'; import { fileURLToPath } from 'url';
const [out, to] = process.argv.slice(2), items = JSON.parse(fs.readFileSync(path.join(path.dirname(fileURLToPath(import.meta.url)), 'items.json'), 'utf8')), all = {};
fs.readdirSync(out).filter(f => f.endsWith('.json')).forEach(f => Object.assign(all, JSON.parse(fs.readFileSync(path.join(out, f), 'utf8'))));
const line = id => { const m = all[id], u = items[id]; return `  ${JSON.stringify(id)}: ${JSON.stringify(u ? { ...m, u: u.slice(0, 3), ...(u[3] ? { x: 1 } : {}) } : m)}`; };
fs.writeFileSync(to, `{\n${Object.keys(all).sort().map(line).join(',\n')}\n}\n`); console.log(Object.keys(all).length);
