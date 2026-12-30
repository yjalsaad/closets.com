// node pack.mjs RAW OUT [id ...]   RAW = the folder of export.py, OUT = public/bloom/m. Fewer triangles where nobody sees it, soft shade in the corners (one value per point), meshopt compression. Texture places are stored as uv / 16 + 0.5, so they fit in 14 bits. Also writes OUT/models.json: size and changeable parts of every model.
// npm i @gltf-transform/core@4.1.1 @gltf-transform/functions@4.1.1 @gltf-transform/extensions@4.1.1 meshoptimizer@0.22.0 three@0.160.0 three-mesh-bvh@0.7.6
import fs from 'fs';
import { Document, Logger, NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { weld, simplify, meshopt, dedup, prune } from '@gltf-transform/functions';
import { MeshoptEncoder, MeshoptSimplifier } from 'meshoptimizer';
import * as THREE from 'three';
import { MeshBVH } from 'three-mesh-bvh';

const [, , RAW, OUT, ...ids] = process.argv; await Promise.all([MeshoptEncoder.ready, MeshoptSimplifier.ready]); fs.mkdirSync(OUT, { recursive: true });
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ 'meshopt.encoder': MeshoptEncoder });
const lin = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16) / 255).map(v => (v <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4)), CAN = ['cover', 'wood', 'paint', 'stone', 'metal', 'weave'];
const dirs = [...Array(36)].map((_, i) => { const u = (i + .5) / 36, a = i * 2.399963, r = Math.sqrt(u); return [r * Math.cos(a), r * Math.sin(a), Math.sqrt(1 - u)]; });
async function pack(id) {
  const J = JSON.parse(fs.readFileSync(`${RAW}/${id}.json`)), bin = fs.readFileSync(`${RAW}/${id}.bin`), F = ([o, n]) => new Float32Array(bin.buffer.slice(bin.byteOffset + o, bin.byteOffset + o + n * 4)), U = ([o, n]) => new Uint32Array(bin.buffer.slice(bin.byteOffset + o, bin.byteOffset + o + n * 4));
  // one mesh for each leaf and part; what cannot be changed goes together, its colour in the points
  const G = new Map(); J.parts.forEach(p => { const base = p.slot || (p.kind === 'glass' || p.kind === 'mirror' ? p.kind : p.prop ? 'things' : 'fixed'), k = JSON.stringify([p.leaf, base]); if (!G.has(k)) G.set(k, { leaf: p.leaf, name: base, ps: [] }); G.get(k).ps.push(p); });
  const doc = new Document().setLogger(new Logger(Logger.Verbosity.SILENT)), buf = doc.createBuffer(), sc = doc.createScene(), mats = {}, leaves = {}, all = [];
  const own = J.parts.filter(p => !p.prop).reduce((s, p) => s + p.i[1] / 3, 0), thg = J.parts.filter(p => p.prop).reduce((s, p) => s + p.i[1] / 3, 0);
  for (const g of G.values()) {
    const nv = g.ps.reduce((s, p) => s + p.p[1] / 3, 0), P = new Float32Array(nv * 3), N = new Float32Array(nv * 3), T = new Float32Array(nv * 2), C = new Float32Array(nv * 4).fill(1), I = []; let at = 0;
    g.ps.forEach(p => { const a = F(p.p), c = g.name === 'things' || g.name === 'fixed' ? lin(p.hex) : [1, 1, 1]; P.set(a, at * 3); N.set(F(p.n), at * 3); T.set(F(p.u).map(v => v / 16 + .5), at * 2); for (let i = 0; i < a.length / 3; i += 1) C.set([...c, 1], (at + i) * 4); U(p.i).forEach(i => I.push(i + at)); at += a.length / 3; });
    const acc = (t, a) => doc.createAccessor().setType(t).setArray(a).setBuffer(buf), first = g.ps[0]; if (!mats[g.name]) mats[g.name] = doc.createMaterial(g.name).setExtras({ kind: first.kind, hex: first.hex, tex: first.tex });
    const plain = g.name === 'things' || g.name === 'fixed', pr = doc.createPrimitive().setMaterial(mats[g.name]).setIndices(acc('SCALAR', Uint32Array.from(I))).setAttribute('POSITION', acc('VEC3', P)).setAttribute('NORMAL', acc('VEC3', N)).setAttribute('COLOR_0', acc('VEC4', C)); if (!plain) pr.setAttribute('TEXCOORD_0', acc('VEC2', T));
    const key = JSON.stringify(g.leaf); if (!leaves[key]) { leaves[key] = doc.createNode(g.leaf ? 'leaf' : 'body').setTranslation(g.leaf ? g.leaf.at : [0, 0, 0]).setExtras(g.leaf ? { t: g.leaf.t, s: g.leaf.s, to: g.leaf.to } : {}); sc.addChild(leaves[key]); }
    leaves[key].addChild(doc.createNode(g.name).setMesh(doc.createMesh(g.name).addPrimitive(pr))); all.push({ g, pr, at: g.leaf ? g.leaf.at : [0, 0, 0] });
  }
  await doc.transform(weld());
  const big = Math.max(...J.size);
  for (const x of all) { // each mesh on its own: a small knob keeps its roundness, a cushion loses what cannot be seen
    const pr = x.pr, thing = x.g.name === 'things', ratio = Math.min(1, (thing ? 11000 / thg : 30000 / own)), ix = Uint32Array.from(pr.getIndices().getArray()), pos = pr.getAttribute('POSITION').getArray(); if (ratio >= 1) continue;
    const s = MeshoptSimplifier.getScale(pos, 3), [ni] = MeshoptSimplifier.simplify(ix, pos, 3, Math.max(36, Math.floor(ix.length * ratio / 3) * 3), Math.min(.05, (thing ? big * .0032 : big * .0011) / s)); pr.setIndices(doc.createAccessor().setType('SCALAR').setArray(ni).setBuffer(buf));
  }
  await doc.transform(prune({ keepAttributes: true, keepExtras: true }), weld());
  // soft shade: how much of the room each point sees, the floor included
  // the inside is shaded as if the doors were open, and a door or drawer as if it stood alone: closed, nobody sees either
  const treeOf = list => { const VP = [], VI = []; let base = 0; list.forEach(x => { const p = x.pr.getAttribute('POSITION').getArray(), i = x.pr.getIndices().getArray(); if (x.g.name === 'glass') return; for (let k = 0; k < p.length; k += 3) VP.push(p[k] + x.at[0], p[k + 1] + x.at[1], p[k + 2] + x.at[2]); i.forEach(k => VI.push(k + base)); base += p.length / 3; });
    if (!VI.length) return null; const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(VP, 3)); geo.setIndex(VI); return new MeshBVH(geo); };
  const trees = new Map(), tree = x => { const k = JSON.stringify(x.g.leaf); if (!trees.has(k)) trees.set(k, treeOf(all.filter(y => JSON.stringify(y.g.leaf) === k))); return trees.get(k); }, ray = new THREE.Ray(), far = Math.min(70, Math.max(6, big * .42)), thin = ['upholstery-fabrics', 'plywood-panels', 'edge-banding'].includes(id) /* rolled or layered: the layers would shade each other black */, eps = Math.max(.02, big * .0012), t1 = new THREE.Vector3(), t2 = new THREE.Vector3(), n = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0), sx = new THREE.Vector3(1, 0, 0); let tris = 0;
  all.forEach(x => { const p = x.pr.getAttribute('POSITION').getArray(), m = x.pr.getAttribute('NORMAL').getArray(), c = Float32Array.from(x.pr.getAttribute('COLOR_0').getArray()); tris += x.pr.getIndices().getCount() / 3; const bvh = tree(x); if (x.g.name !== 'glass') for (let v = 0; v < p.length / 3; v += 1) {
    n.set(m[v * 3], m[v * 3 + 1], m[v * 3 + 2]).normalize(); t1.crossVectors(Math.abs(n.y) > .9 ? sx : up, n).normalize(); t2.crossVectors(n, t1); ray.origin.set(p[v * 3] + x.at[0], p[v * 3 + 1] + x.at[1], p[v * 3 + 2] + x.at[2]).addScaledVector(n, eps); let s = 0;
    dirs.forEach(d => { ray.direction.set(0, 0, 0).addScaledVector(t1, d[0]).addScaledVector(t2, d[1]).addScaledVector(n, d[2]).normalize(); let h = bvh && bvh.raycastFirst(ray, THREE.DoubleSide), l = h ? h.distance : 1e9; if (ray.direction.y < -.01) l = Math.min(l, Math.max(0, ray.origin.y) / -ray.direction.y); s += l >= far ? 1 : (l / far) ** .7; });
    const a = thin ? .72 + .28 * (s / dirs.length) : .22 + .78 * (s / dirs.length); for (let q = 0; q < 3; q += 1) c[v * 4 + q] *= a; } x.pr.setAttribute('COLOR_0', doc.createAccessor().setType('VEC4').setArray(c).setBuffer(buf)); });
  await doc.transform(meshopt({ encoder: MeshoptEncoder, level: 'high', quantizePosition: 14, quantizeNormal: 8, quantizeTexcoord: 14, quantizeColor: 8 }), prune({ keepAttributes: true, keepExtras: true })); await io.write(`${OUT}/${id}.glb`, doc);
  const slot = new Map(); J.parts.forEach(p => { if (p.slot) slot.set(p.slot, p); }); const kb = Math.round(fs.statSync(`${OUT}/${id}.glb`).size / 1024); console.log('OK', id, J.size.join('x'), Math.round(tris), 'tris', kb, 'KB');
  return { s: J.size, m: [...slot.values()].sort((a, b) => b.share - a.share).map(p => [p.slot, p.hex, p.tex || '']), ...(J.parts.some(p => p.leaf) ? { o: 1 } : {}), ...(thg ? { t: 1 } : {}) };
}
const file = `${OUT}/${process.env.LIST || 'models'}.json`, M = fs.existsSync(file) ? JSON.parse(fs.readFileSync(file)) : {};
for (const id of ids.length ? ids : fs.readdirSync(RAW).filter(f => f.endsWith('.json')).map(f => f.slice(0, -5))) { if (!ids.length && fs.existsSync(`${OUT}/${id}.glb`) && M[id]) continue; try { M[id] = await pack(id); } catch (e) { console.log('FAIL', id, e.stack); } fs.writeFileSync(file, '{\n' + Object.keys(M).sort().map(k => ` ${JSON.stringify(k)}: ${JSON.stringify(M[k])}`).join(',\n') + '\n}\n'); }
