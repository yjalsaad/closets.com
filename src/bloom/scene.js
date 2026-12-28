// The 3D view of one Bloom design (three.js, loaded only when a designer opens). Drag turns, wheel or pinch zooms, a tap on a compartment reports it.
import * as THREE from 'three';
import { boards, cells, finish } from './model';

const REDUCED = () => { try { return window.matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) { return false; } };
function grain(hex) {
  const c = document.createElement('canvas'); c.width = 256; c.height = 512; const g = c.getContext('2d'); if (!g) return null;
  g.fillStyle = hex; g.fillRect(0, 0, 256, 512); let s = 7; const rnd = () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
  for (let i = 0; i < 90; i += 1) { g.strokeStyle = `rgba(${rnd() > .5 ? '50,30,15' : '255,240,215'},${.03 + rnd() * .09})`; g.lineWidth = .5 + rnd() * 2.2; const x = rnd() * 256, b = (rnd() - .5) * 26; g.beginPath(); g.moveTo(x, 0); g.bezierCurveTo(x + b, 160, x - b, 340, x + b * .4, 512); g.stroke(); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; return t;
}
function label(text) {
  const c = document.createElement('canvas'); c.width = 256; c.height = 96; const g = c.getContext('2d');
  g.fillStyle = '#ffffff'; g.beginPath(); g.roundRect(6, 14, 244, 68, 34); g.fill(); g.fillStyle = '#26332c'; g.font = '600 38px system-ui, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(text, 128, 50);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, depthTest: false })); s.scale.set(34, 12.75, 1); s.renderOrder = 9; return s;
}
/* a plain standing figure, 172 cm, to judge the size by */
function person() {
  const s = new THREE.Shape(); s.moveTo(-8, 0); s.lineTo(-13, 0); s.lineTo(-15, 84); s.lineTo(-19, 88); s.lineTo(-24, 134); s.quadraticCurveTo(-24, 146, -9, 148); s.lineTo(9, 148); s.quadraticCurveTo(24, 146, 24, 134); s.lineTo(19, 88); s.lineTo(15, 84); s.lineTo(13, 0); s.lineTo(8, 0); s.lineTo(1, 78); s.lineTo(-1, 78); s.closePath();
  const m = new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: .62, side: THREE.DoubleSide }), g = new THREE.Group();
  g.add(new THREE.Mesh(new THREE.ShapeGeometry(s), m)); const h = new THREE.Mesh(new THREE.CircleGeometry(11, 28), m); h.position.y = 161; g.add(h); return g;
}

export function createScene(host, { onCell } = {}) {
  const r = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true });
  r.setPixelRatio(Math.min(2, window.devicePixelRatio || 1)); r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFSoftShadowMap; r.toneMapping = THREE.NoToneMapping;   // the finish on screen must be the finish on the swatch
  r.domElement.style.cssText = 'display:block;width:100%;height:100%;touch-action:pan-y;cursor:grab'; host.appendChild(r.domElement);
  const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(28, 1, 10, 5000);
  scene.add(new THREE.HemisphereLight('#ffffff', '#d8d2c6', 1.95));
  const sun = new THREE.DirectionalLight('#fff8ee', 1.9); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); sun.shadow.radius = 7; sun.shadow.bias = -.0006; sun.shadow.normalBias = .6; scene.add(sun, sun.target);
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(4000, 4000), new THREE.ShadowMaterial({ opacity: .2 })); floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; scene.add(floor);
  const root = new THREE.Group(); scene.add(root);
  const st = { yaw: -.42, pitch: .13, zoom: 1, open: 0, openTo: 0, human: false, dims: false, things: true, design: null, hinges: [], slides: [], pick: [], alive: true, dirty: true };
  const ray = new THREE.Raycaster();
  const wipe = () => { root.traverse(o => { if (o.geometry) o.geometry.dispose(); if (o.material) { if (o.material.map) o.material.map.dispose(); o.material.dispose(); } }); root.clear(); };

  function place() {
    const d = st.design; if (!d) return;
    const side = st.human ? 70 : 0, W = d.w + side, H = Math.max(d.h, st.human ? 176 : 0), fov = Math.tan((cam.fov * Math.PI) / 360);
    const dist = Math.max((H * 1.3) / (2 * fov), ((W * Math.cos(st.yaw) + d.d * Math.abs(Math.sin(st.yaw))) * 1.28) / (2 * fov * cam.aspect), 170) / st.zoom + d.d;
    const tx = -side / 2, ty = H * .47;
    cam.position.set(tx + Math.sin(st.yaw) * Math.cos(st.pitch) * dist, ty + Math.sin(st.pitch) * dist, Math.cos(st.yaw) * Math.cos(st.pitch) * dist); cam.lookAt(tx, ty, 0);
    sun.position.set(-d.w * .5 - 160, d.h + 260, 330); sun.target.position.set(0, d.h * .35, 0); const e = Math.max(d.w, d.h) * .9 + 90; Object.assign(sun.shadow.camera, { left: -e, right: e, top: e, bottom: -e, near: 10, far: 1600 }); sun.shadow.camera.updateProjectionMatrix();
  }
  const setOpen = () => { st.hinges.forEach(h => { h.g.rotation.y = h.s * st.open * 1.75; }); st.slides.forEach(s => { s.o.position.z = s.z + st.open * 16; }); };
  const box = (b, mat, shift = 0) => { const m = new THREE.Mesh(new THREE.BoxGeometry(b.w, b.h, b.d), mat); m.position.set(b.x + b.w / 2 - shift, b.y + b.h / 2, b.z + b.d / 2); m.castShadow = m.receiveShadow = true; if (b.cell !== undefined) m.userData.cell = b.cell;
    if (b.role === 'door' || b.role === 'drawer') m.add(new THREE.LineSegments(new THREE.EdgesGeometry(m.geometry), new THREE.LineBasicMaterial({ color: '#1c1a17', transparent: true, opacity: .26 }))); return m; };

  function build() {
    const d = st.design; if (!d) return; wipe(); st.hinges = []; st.slides = []; st.pick = [];
    const f = finish(d.q), std = (o) => new THREE.MeshStandardMaterial({ roughness: .62, metalness: 0, ...o });
    const map = f.wood ? grain(f.hex) : null, body = std(map ? { map } : { color: f.hex }), front = std(map ? { map } : { color: f.hex }), back = std({ color: new THREE.Color(f.hex).multiplyScalar(f.wood ? .72 : .9) }), dark = std({ color: '#26262a', roughness: .35, metalness: .5 }), steel = std({ color: '#b9bdc0', roughness: .3, metalness: .8 });
    const g = new THREE.Group(); g.position.set(-d.w / 2, 0, -d.d / 2); root.add(g); const leaf = {};
    boards(d).forEach(b => {
      const mat = b.role === 'back' ? back : b.role === 'handle' ? dark : b.role === 'rail' ? steel : b.role === 'leg' ? dark : b.role === 'door' || b.role === 'drawer' ? front : body;
      if (b.role === 'door' || (b.role === 'handle' && b.hinge)) {
        const [x, w] = b.role === 'door' ? [b.x, b.w] : b.of, k = `${x.toFixed(1)}|${b.cell}|${b.role === 'door' ? b.y.toFixed(0) : ''}`; let h;
        if (b.role === 'door') { h = new THREE.Group(); const px = b.hinge === 'l' ? x : x + w; h.position.set(px, 0, b.z); g.add(h); leaf[k] = leaf[`${x.toFixed(1)}|${b.cell}`] = { h, px, z: b.z }; st.hinges.push({ g: h, s: b.hinge === 'l' ? -1 : 1 }); const m = box({ ...b, z: 0 }, mat, px); h.add(m); st.pick.push(m); }
        else { const l = leaf[`${x.toFixed(1)}|${b.cell}`]; if (l) l.h.add(box({ ...b, z: b.z - l.z }, mat, l.px)); }
        return;
      }
      const m = box(b, mat); g.add(m); if (b.role === 'drawer' || b.role === 'handle') { st.slides.push({ o: m, z: m.position.z }); if (b.role === 'drawer') st.pick.push(m); }
    });
    // an unseen target in every compartment, so an open one can be tapped too
    cells(d).forEach(c => { const m = new THREE.Mesh(new THREE.PlaneGeometry(c.w, c.h), new THREE.MeshBasicMaterial({ visible: false })); m.position.set(c.x + c.w / 2, c.y + c.h / 2, d.d - 1); m.userData.cell = c.i; g.add(m); st.pick.push(m); });
    if (st.things) things(d, g, std);
    if (st.human) { const p = person(); p.position.set(-d.w / 2 - 46, 0, 0); root.add(p); }
    if (st.dims) { const k = Math.max(1, Math.max(d.w, d.h) / 190), a = label(`${d.w} cm`), b = label(`${d.h} cm`), c = label(`${d.d} cm`); a.position.set(0, d.h + 13, d.d / 2); b.position.set(d.w / 2 + 20, d.h / 2, d.d / 2); c.position.set(d.w / 2 + 16, 5, 0); [a, b, c].forEach(x => x.scale.multiplyScalar(k)); a.position.y += 6 * (k - 1); b.position.x += 14 * (k - 1); c.position.x += 14 * (k - 1); root.add(a, b, c); }
    setOpen(); place(); st.dirty = true;
  }
  function things(d, g, std) {
    const tones = ['#8d9aa3', '#e7e2d8', '#a9745f', '#4d5a54', '#cbb995', '#6a7387'], put = (x, y, z, w, h, dp, c) => g.add(box({ x, y, z, w, h, d: dp }, std({ color: c, roughness: .9 })));
    cells(d).forEach(c => {
      if (d.k === 'wardrobe') {
        if (d.n && !st.openTo) return;
        const top = d.h - (d.h >= 220 ? d.h - 205 : 0);
        if (c.v !== 's') { const n = Math.max(2, Math.floor((c.w - 24) / 11)), len = c.v === 'm' ? 84 : 104; for (let i = 0; i < n; i += 1) put(c.x + 12 + i * 11, top - 14 - len, d.d * .2, 5, len, d.d * .56, tones[(i + c.i) % 6]); }
        else for (let k = 0; k < 4; k += 1) { const n = Math.max(3, Math.round(top / 38)), y = ((k + 1) * top) / n + .1; if (y > top - 24) return; for (let j = 0; j < 4; j += 1) put(c.x + 10, y + 1.8 + j * 3.6, d.d * .25, Math.min(34, c.w - 20), 3.2, d.d * .5, tones[(j + k) % 6]); }
      } else if (c.v === 'o' && c.w > 22 && c.h > 20) {
        const y = c.y + T0, m = (c.i * 7 + 3) % 5; if (m === 0 || m === 3) { const n = Math.min(6, Math.floor((c.w - 10) / 4)); for (let i = 0; i < n; i += 1) put(c.x + 4 + i * 3.7, y, d.d * .22, 3.2, Math.min(c.h - 7, 17 + ((i * 5) % 7)), d.d * .55, tones[(i + c.i) % 6]); }
        else if (m === 1) { const v = new THREE.Mesh(new THREE.CylinderGeometry(3.4, 5, Math.min(17, c.h - 8), 24), std({ color: '#d9cfbd', roughness: .8 })); v.position.set(c.x + c.w / 2, y + Math.min(17, c.h - 8) / 2, d.d * .5); v.castShadow = true; g.add(v); }
      }
    });
  }
  const T0 = .9;

  const size = () => { const w = host.clientWidth || 1, h = host.clientHeight || 1; r.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix(); place(); st.dirty = true; };
  const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(size) : null; if (ro) ro.observe(host);
  const el = r.domElement, ptr = new Map(); let moved = 0, pinch = 0;
  const zoomBy = k => { st.zoom = Math.min(2.6, Math.max(.6, st.zoom * k)); place(); st.dirty = true; };
  const down = e => { ptr.set(e.pointerId, [e.clientX, e.clientY]); moved = 0; pinch = 0; try { el.setPointerCapture(e.pointerId); } catch (x) { /* older browsers */ } el.style.cursor = 'grabbing'; };
  const move = e => { const p = ptr.get(e.pointerId); if (!p) return; const dx = e.clientX - p[0], dy = e.clientY - p[1]; ptr.set(e.pointerId, [e.clientX, e.clientY]);
    if (ptr.size === 2) { const [a, b] = [...ptr.values()], q = Math.hypot(a[0] - b[0], a[1] - b[1]); if (pinch) zoomBy(q / pinch); pinch = q; moved = 99; return; }
    moved += Math.abs(dx) + Math.abs(dy); st.yaw = Math.min(1.35, Math.max(-1.35, st.yaw - dx * .006)); st.pitch = Math.min(.9, Math.max(-.02, st.pitch + dy * .004)); place(); st.dirty = true; };
  const up = e => { const was = ptr.has(e.pointerId); ptr.delete(e.pointerId); el.style.cursor = 'grab'; if (!was || e.type === 'pointercancel' || moved > 7 || !onCell) return;
    const b = el.getBoundingClientRect(); ray.setFromCamera(new THREE.Vector2(((e.clientX - b.left) / b.width) * 2 - 1, -((e.clientY - b.top) / b.height) * 2 + 1), cam); const hit = ray.intersectObjects(st.pick, false)[0]; if (hit) onCell(hit.object.userData.cell); };
  const wheel = e => { if (!e.ctrlKey && !e.metaKey && !host.dataset.wheel) return; e.preventDefault(); zoomBy(e.deltaY > 0 ? .94 : 1.06); };
  el.addEventListener('pointerdown', down); el.addEventListener('pointermove', move); el.addEventListener('pointerup', up); el.addEventListener('pointercancel', up); el.addEventListener('wheel', wheel, { passive: false });
  let id = 0; const loop = () => { if (!st.alive) return; id = requestAnimationFrame(loop); if (Math.abs(st.openTo - st.open) > .002) { st.open = REDUCED() ? st.openTo : st.open + (st.openTo - st.open) * .16; setOpen(); st.dirty = true; } if (st.dirty) { st.dirty = false; r.render(scene, cam); } };
  size(); loop();
  return {
    set(design, o = {}) { st.design = design; ['human', 'dims', 'things'].forEach(k => { if (k in o) st[k] = !!o[k]; }); if ('open' in o) st.openTo = o.open ? 1 : 0; build(); },
    view(yaw, pitch) { st.yaw = yaw; st.pitch = pitch; place(); st.dirty = true; },
    zoomBy, picture(type = 'image/png') { r.render(scene, cam); return el.toDataURL(type, .9); },
    destroy() { st.alive = false; cancelAnimationFrame(id); if (ro) ro.disconnect(); wipe(); r.dispose(); try { r.forceContextLoss(); } catch (e) { /* already gone */ } el.remove(); },
  };
}
