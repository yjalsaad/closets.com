// A catalogue product in the 3D room: loads its .glb once, stretches it to the chosen size and puts the chosen material on each part. Doors and drawers open at their own hinge.
// Files of pack.mjs: centimetres, y up, nodes "body" and "leaf" (extras t: h hinge / d drawer, s: side, to: way out), one mesh a part, soft shade in COLOR_0, texture places as uv / 16 + 0.5.
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader';
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module';
import { LIGHT, clothMaps } from './cloth';
import { material } from './model';

const SOFT = ['linen', 'plain', 'boucle', 'velvet', 'leather'];
export function createPiece({ once, std, pmaps, woodMaps, ready }) {
  const g = new THREE.Group(), files = new Map(), loader = new GLTFLoader(); loader.setMeshoptDecoder(MeshoptDecoder); let now = null, want = null, alive = true;
  /* a photo of the real material; its colour stands in until it is there */
  const photo = (x, rx, ry) => { const t = new THREE.TextureLoader().setCrossOrigin('anonymous').load(x.img, i => { const g = i.image; if (g && g.width && g.height) i.repeat.y = ry * (g.width / g.height); ready(null); }); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.MirroredRepeatWrapping; t.repeat.set(rx, ry); t.anisotropy = 8; return t; };   // mirrored: a photo has no matching edges
  const fit = (m, rx, ry) => { m.map.repeat.set(rx, ry); m.bump.repeat.set(rx, ry); return m; };
  /** `long` = this part keeps its texture places along the grain: 60 x 240 cm, everything else 1 x 1 m */
  function look(x, long) {
    const u = 16, wx = long ? .6 : 1, wy = long ? 2.4 : 1, k = `m${x.id || x.hex}|${x.tex || ''}|${x.img || ''}|${long}`;
    return once(k, () => {
      const base = { vertexColors: true }, tone = m => { m.color.multiplyScalar(.95); return m; };
      if (x.img) return std({ ...base, map: photo(x, (u * wx * 100) / x.cm, (u * wy * 100) / x.cm), roughness: x.group === 'stone' ? .3 : x.group === 'leather' ? .5 : .8, metalness: x.group === 'metal' ? .6 : 0 });
      if (x.group === 'wood') { const t = fit(woodMaps(x.hex), (u * wx) / .6, (u * wy) / 2.4); return tone(std({ ...base, map: t.map, bumpMap: t.bump, bumpScale: .35, roughnessMap: t.bump, roughness: .76 })); }
      const kind = SOFT.includes(x.tex) || x.tex === 'stone' || x.tex === 'metal' ? x.tex : ''; if (kind) {
        const cm = kind === 'stone' ? 100 : kind === 'boucle' ? 14 : 25, t = fit(clothMaps(x.hex, kind), (u * wx * 100) / cm, (u * wy * 100) / cm), [r, b] = LIGHT[kind], more = kind === 'metal' ? { metalness: .82, envMapIntensity: .95 } : kind === 'stone' ? { envMapIntensity: .5 } : {};
        const o = { ...base, map: t.map, bumpMap: b ? t.bump : null, bumpScale: b, roughness: r, envMapIntensity: .22, ...more }; return tone(kind === 'velvet' ? new THREE.MeshPhysicalMaterial({ ...o, sheen: .8, sheenRoughness: .4, sheenColor: new THREE.Color(x.hex).lerp(new THREE.Color('#ffffff'), .35) }) : std(o));
      }
      return tone(std({ ...base, color: x.hex, bumpMap: pmaps.board, bumpScale: .1, roughness: x.group === 'paint' ? .48 : .62, envMapIntensity: .28 }));
    });
  }
  const FIX = { glass: () => once('pglass', () => std({ color: '#eef3f1', transparent: true, opacity: .2, roughness: .05, metalness: 0, envMapIntensity: 1, depthWrite: false })), mirror: () => once('pmirror', () => std({ color: '#dfe5e4', roughness: .06, metalness: .96, envMapIntensity: 1.25 })), plain: () => once('pplain', () => std({ vertexColors: true, roughness: .7 })) };

  function read(f) {
    const top = f.scene, leaves = [], meshes = []; top.children.forEach(n => { if (n.name.startsWith('leaf')) leaves.push({ n, at: n.position.clone(), e: n.userData }); n.traverse(m => { if (!m.isMesh) return; m.castShadow = m.receiveShadow = true; meshes.push({ m, part: m.material.name, e: m.material.userData || {} }); }); });
    return { top, leaves, meshes };
  }
  function dress(f, d, things) {
    f.meshes.forEach(x => {
      const p = x.part; if (p === 'things') x.m.visible = things; if (p === 'glass') x.m.castShadow = false; const long = x.e.kind === 'wood'; x.m.material = p === 'glass' ? FIX.glass() : p === 'mirror' ? FIX.mirror() : p === 'things' || p === 'fixed' ? FIX.plain() : look((d.m && material(d.m[p])) || { hex: x.e.hex, tex: x.e.tex || (x.e.kind === 'stone' || x.e.kind === 'metal' ? x.e.kind : x.e.kind === 'weave' ? 'plain' : ''), group: x.e.kind === 'cover' ? 'fabric' : x.e.kind }, long);
    });
    const b = d.base, s = [d.w / b[0], d.h / b[1], d.d / b[2]];
    f.top.children.forEach(n => { n.scale.set(...s); const l = f.leaves.find(q => q.n === n); if (l) l.home = new THREE.Vector3(l.at.x * s[0], l.at.y * s[1], l.at.z * s[2]); });
    f.reach = Math.min(32, d.d * .55);
  }
  return {
    g, look,
    show(d, things) {
      want = d.url; const f = files.get(d.url); if (f && f.top) { if (now !== f) { g.clear(); g.add(f.top); now = f; } dress(f, d, things); return; } g.clear(); now = null; if (f) return;
      files.set(d.url, {}); loader.load(d.url, x => { if (!alive) return; files.set(d.url, read(x)); if (want === d.url) ready({ ok: true }); }, undefined, () => { files.delete(d.url); if (alive) ready({ bad: true }); });
    },
    open(k) { if (!now) return; now.leaves.forEach(l => { if (!l.home) return; l.n.position.copy(l.home); if (l.e.t === 'h') l.n.rotation.y = l.e.s * k * 1.75; else l.n.position.addScaledVector(new THREE.Vector3(...l.e.to), k * now.reach); }); },
    destroy() { alive = false; files.forEach(f => { if (f.top) f.top.traverse(o => { if (o.geometry) o.geometry.dispose(); }); }); files.clear(); g.clear(); },
  };
}
