// The 3D view of one Bloom design (three.js, loaded only when a designer opens). Drag turns, wheel or pinch zooms, a tap on a compartment reports it.
// [BLOOM-REAL 2026-12-29] rounded edges, grain that runs along each board, bump and roughness maps, an area light in a window, a lamp, haze in the light, and (look.js) contact shadow, lens blur, bloom and grade.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment';
import { boards, cells, finish } from './model';
import { createLook } from './look';
import { woodMaps, paintMaps, floorMaps, windowLight, shaft } from './surfaces';

const REDUCED = () => { try { return window.matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) { return false; } };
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
  const r = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true, powerPreference: 'high-performance' });
  r.setPixelRatio(Math.min(2, window.devicePixelRatio || 1)); r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFSoftShadowMap; r.toneMapping = THREE.NoToneMapping;   // the finish on screen must be the finish on the swatch
  r.domElement.style.cssText = 'display:block;width:100%;height:100%;touch-action:pan-y;cursor:grab'; host.appendChild(r.domElement);
  const STAGE = '#e6e1d6', scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(28, 1, 10, 5000); scene.background = new THREE.Color(STAGE); scene.fog = new THREE.Fog(STAGE, 900, 2600);
  const pm = new THREE.PMREMGenerator(r), env = pm.fromScene(new RoomEnvironment(r), .035); scene.environment = env.texture; pm.dispose();
  // light: the sky in a window on the left, the sun through it, the room behind the viewer
  const hemi = new THREE.HemisphereLight('#ffffff', '#d6cab8', .98), sun = new THREE.DirectionalLight('#fff4e4', 1.5);
  sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); sun.shadow.radius = 6; sun.shadow.bias = -.0006; sun.shadow.normalBias = .6; scene.add(hemi, sun, sun.target);
  // the window is a real area light where the download is cheap; on a phone a plain light stands in its place
  let win = new THREE.DirectionalLight('#f6f8ff', .42); scene.add(win);
  const phone = typeof window.matchMedia === 'function' && window.matchMedia('(pointer: coarse)').matches; if (!phone) import(/* webpackChunkName: "bloom-area-light" */ 'three/examples/jsm/lights/RectAreaLightUniformsLib').then(m => { if (!st.alive) return; m.RectAreaLightUniformsLib.init(); scene.remove(win); win = new THREE.RectAreaLight('#f6f8ff', 2.1, 220, 230); scene.add(win); cache.forEach(x => { if (x.isMaterial) x.needsUpdate = true; }); place(); st.dirty = true; }).catch(() => { /* the plain light stays */ });
  const cache = new Map(), once = (k, f) => { if (!cache.has(k)) cache.set(k, f()); return cache.get(k); };                                          // textures and materials live as long as the view: a new size compiles nothing
  const std = o => { const m = new THREE.MeshStandardMaterial({ roughness: .62, metalness: 0, envMapIntensity: .22, ...o }); return m; }, plain = (c, rough = .8, more) => once(`p${c}${rough}`, () => std({ color: c, roughness: rough, ...more }));
  const room = new THREE.Group(), root = new THREE.Group(); scene.add(room, root);
  const fm = floorMaps(), floor = new THREE.Mesh(new THREE.PlaneGeometry(3000, 1500), std({ map: fm.map, bumpMap: fm.bump, bumpScale: .5, roughnessMap: fm.bump, roughness: .8, envMapIntensity: .3 })); floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true;
  const pmaps = paintMaps(), wall = new THREE.Mesh(new THREE.PlaneGeometry(3000, 420), std({ color: '#d9d3c6', bumpMap: pmaps.plaster, bumpScale: 1.4, roughness: .95, envMapIntensity: .1 })); wall.position.y = 210; wall.receiveShadow = true;
  const skirt = new THREE.Mesh(new RoundedBoxGeometry(3000, 8.5, 1.4, 1, .3), std({ color: '#ebe7dd', roughness: .5 })); skirt.position.y = 4.25; skirt.receiveShadow = true;
  const patch = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: windowLight(), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, opacity: .15, fog: false }));
  const air = new THREE.Group(), airM = new THREE.MeshBasicMaterial({ map: shaft(), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, opacity: .05, side: THREE.DoubleSide, fog: false }); for (let i = 0; i < 4; i += 1) air.add(new THREE.Mesh(new THREE.PlaneGeometry(1, 1), airM));
  room.add(floor, wall, skirt, patch, air);
  const lamp = new THREE.PointLight('#ffc98f', 0, 260, 1.6); scene.add(lamp);
  const st = { yaw: -.42, pitch: .13, zoom: 1, open: 0, openTo: 0, human: false, dims: false, things: true, design: null, hinges: [], slides: [], pick: [], alive: true, dirty: true, low: false };
  const look = createLook(r, scene, cam);
  const ray = new THREE.Raycaster();
  const wipe = () => { root.traverse(o => { if (o.geometry) o.geometry.dispose(); if (o.isSprite) { o.material.map.dispose(); o.material.dispose(); } }); root.clear(); };

  function place() {
    const d = st.design; if (!d) return;
    const side = st.human ? 70 : 0, right = st.things && !st.low ? 58 : 0, top = st.things && st.low ? 40 : 0, W = d.w + side + right, H = Math.max(d.h + top, st.human ? 176 : 0), fov = Math.tan((cam.fov * Math.PI) / 360);
    const dist = Math.max((H * 1.3) / (2 * fov), ((W * Math.cos(st.yaw) + d.d * Math.abs(Math.sin(st.yaw))) * 1.2) / (2 * fov * cam.aspect), 170) / st.zoom + d.d;
    const tx = (right - side) / 2, ty = H * .47, y = Math.max(8, ty + Math.sin(st.pitch) * dist);
    cam.position.set(tx + Math.sin(st.yaw) * Math.cos(st.pitch) * dist, y, Math.cos(st.yaw) * Math.cos(st.pitch) * dist); cam.lookAt(tx, ty, 0);
    const back = -d.d / 2; floor.position.set(0, 0, back + 750); wall.position.z = back - 1.8; skirt.position.z = back - 1.1; patch.position.set(d.w * .16, Math.min(150, d.h * .72) + 30, back - 1.5); patch.scale.set(330, 270, 1); wall.visible = skirt.visible = patch.visible = cam.position.z > back + 10;
    air.children.forEach((a, i) => { a.position.set(-d.w / 2 - 40 + i * 6, 128, back + 40 + i * 34); a.scale.set(330, 220, 1); a.rotation.set(0, .12 * i, 0); });
    win.position.set(-d.w / 2 - 190, 165, 120); if (win.isRectAreaLight) win.lookAt(d.w * .1, d.h * .45, 0);
    sun.position.set(-d.w * .5 - 160, d.h + 260, 330); sun.target.position.set(0, d.h * .35, 0); const e = Math.max(d.w, d.h) * .9 + 110; Object.assign(sun.shadow.camera, { left: -e, right: e, top: e, bottom: -e, near: 10, far: 1600 }); sun.shadow.camera.updateProjectionMatrix();
    look.focus(cam.position.distanceTo(new THREE.Vector3(0, ty, d.d / 2)), !st.dims);
  }
  const setOpen = () => { st.hinges.forEach(h => { h.g.rotation.y = h.s * st.open * 1.75; }); st.slides.forEach(s => { s.o.position.z = s.z + st.open * 16; }); };
  /* one board: soft edges, and the grain in centimetres along its longer side, cut from another place each time */
  let cut = 0; const gap = new THREE.LineBasicMaterial({ color: '#191713', transparent: true, opacity: .55 });
  const round = (w, h, dp, rad = .18, seg = 2) => { const g = new RoundedBoxGeometry(w, h, dp, seg, Math.min(rad, w * .3, h * .3, dp * .3)), p = g.attributes.position, n = g.attributes.normal, uv = g.attributes.uv, flat = w > h; cut += 1; const a = (cut * .377) % 1, b = (cut * .619) % 1;
    for (let i = 0; i < p.count; i += 1) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), nx = Math.abs(n.getX(i)), nz = Math.abs(n.getZ(i)), ny = Math.abs(n.getY(i)), along = flat ? x : y, across = flat ? (nz > ny ? y : z) : (nx > nz ? z : x); uv.setXY(i, across / 60 + a, along / 240 + b); } return g; };
  const box = (b, mat, shift = 0, rad) => { const m = new THREE.Mesh(round(b.w, b.h, b.d, rad), mat); m.position.set(b.x + b.w / 2 - shift, b.y + b.h / 2, b.z + b.d / 2); m.castShadow = m.receiveShadow = true; if (b.cell !== undefined) m.userData.cell = b.cell;
    if (b.role === 'door' || b.role === 'drawer') { const e = new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.PlaneGeometry(b.w + .24, b.h + .24)), gap); e.position.z = b.d / 2 - .5; m.add(e); } return m; };
  const bar = (b, mat, shift = 0) => { const g = new THREE.Group(), up = b.h > b.w, l = up ? b.h : b.w, c = new THREE.Mesh(new THREE.CapsuleGeometry(.55, l - 1.1, 4, 14), mat); if (!up) c.rotation.z = Math.PI / 2; c.position.z = .7; g.add(c); [-.38, .38].forEach(k => { const q = new THREE.Mesh(new THREE.CylinderGeometry(.4, .4, 2, 12), mat); q.rotation.x = Math.PI / 2; q.position.set(up ? 0 : l * k, up ? l * k : 0, -.3); g.add(q); }); g.children.forEach(x => { x.castShadow = true; }); g.position.set(b.x + b.w / 2 - shift, b.y + b.h / 2, b.z + b.d / 2); return g; };

  function build() {
    const d = st.design; if (!d) return; wipe(); st.hinges = []; st.slides = []; st.pick = []; cut = d.k.length; st.low = d.h < 135;
    const f = finish(d.q), body = once('f' + f.id, () => { const t = f.wood ? woodMaps(f.hex) : null; return std(t ? { map: t.map, bumpMap: t.bump, bumpScale: .35, roughnessMap: t.bump, roughness: .78 } : { color: f.hex, bumpMap: f.group === 'paint' ? pmaps.paint : pmaps.board, bumpScale: .12, roughnessMap: pmaps.rough, roughness: f.group === 'paint' ? .5 : .62, envMapIntensity: f.group === 'paint' ? .3   : .22 }); }); if (!body.userData.set) { body.userData.set = true; body.color.multiplyScalar(.93); }   // the room adds a little light: take it out first, so the screen matches the swatch
    const back = once('k' + f.id, () => { const m = body.clone(); m.color.multiplyScalar(.93); return m; }), dark = plain('#232221', .36, { metalness: .6, envMapIntensity: .7 }), steel = plain('#c3c6c8', .28, { metalness: .9, envMapIntensity: .9 });
    const g = new THREE.Group(); g.position.set(-d.w / 2, 0, -d.d / 2); root.add(g); const leaf = {};
    boards(d).forEach(b => {
      if (b.role === 'door' || (b.role === 'handle' && b.hinge)) {
        const [x, w] = b.role === 'door' ? [b.x, b.w] : b.of, k = `${x.toFixed(1)}|${b.cell}|${b.role === 'door' ? b.y.toFixed(0) : ''}`; let h;
        if (b.role === 'door') { h = new THREE.Group(); const px = b.hinge === 'l' ? x : x + w; h.position.set(px, 0, b.z); g.add(h); leaf[k] = leaf[`${x.toFixed(1)}|${b.cell}`] = { h, px, z: b.z }; st.hinges.push({ g: h, s: b.hinge === 'l' ? -1 : 1 }); const m = box({ ...b, z: 0 }, body, px, .26); h.add(m); st.pick.push(m); }
        else { const l = leaf[`${x.toFixed(1)}|${b.cell}`]; if (l) l.h.add(bar({ ...b, z: b.z - l.z }, dark, l.px)); }
        return;
      }
      // boards that cross never share a face, or the edges would flicker
      const inner = b.role === 'body' && ((b.x > .1 && b.x + b.w < d.w - .1) || (b.h < 2 && b.y > .5 && b.y < d.h - 2.5)), lying = b.h < 2 && b.w > d.w - .1, c = inner ? { ...b, d: b.d - .3, ...(lying ? { x: b.x + 1.7, w: b.w - 3.4 } : { h: b.h - .1 }) } : lying && b.role === 'body' ? { ...b, x: b.x + .06, w: b.w - .12, d: b.d - .05 } : b;
      const m = b.role === 'handle' ? bar(b, dark) : b.role === 'rail' ? new THREE.Mesh(new THREE.CylinderGeometry(1.2, 1.2, b.w, 20), steel) : box(c, b.role === 'back' ? back : b.role === 'leg' ? dark : body, 0, b.role === 'drawer' ? .26 : b.role === 'back' ? .01 : .14);
      if (b.role === 'rail') { m.rotation.z = Math.PI / 2; m.position.set(b.x + b.w / 2, b.y + 1, b.z + 1); m.castShadow = true; }
      g.add(m); if (b.role === 'drawer' || b.role === 'handle') { st.slides.push({ o: m, z: m.position.z }); if (b.role === 'drawer') st.pick.push(m); }
    });
    // an unseen target in every compartment, so an open one can be tapped too
    const unseen = once('unseen', () => new THREE.MeshBasicMaterial({ visible: false }));
    cells(d).forEach(c => { const m = new THREE.Mesh(new THREE.PlaneGeometry(c.w, c.h), unseen); m.position.set(c.x + c.w / 2, c.y + c.h / 2, d.d - 1); m.userData.cell = c.i; g.add(m); st.pick.push(m); });
    lamp.intensity = 0; if (st.things) { things(d, g); lampAt(d); }
    if (st.human) { const p = person(); p.position.set(-d.w / 2 - 46, 0, 0); root.add(p); }
    if (st.dims) { const k = Math.max(1, Math.max(d.w, d.h) / 190), a = label(`${d.w} cm`), b = label(`${d.h} cm`), c = label(`${d.d} cm`); a.position.set(0, d.h + 13, d.d / 2); b.position.set(d.w / 2 + 20, d.h / 2, d.d / 2); c.position.set(d.w / 2 + 16, 5, 0); [a, b, c].forEach(x => x.scale.multiplyScalar(k)); a.position.y += 6 * (k - 1); b.position.x += 14 * (k - 1); c.position.x += 14 * (k - 1); root.add(a, b, c); }
    setOpen(); place(); st.dirty = true;
  }
  /* a lamp of the room, never a part of the piece: a globe on a low one, a floor lamp beside a tall one */
  function lampAt(d) {
    const brass = plain('#b4935c', .3, { metalness: .85, envMapIntensity: .9 }), glow = once('glow', () => new THREE.MeshStandardMaterial({ color: '#fff3df', emissive: '#ffe3b8', emissiveIntensity: .62, roughness: .9 })), add = (geo, mat, x, y, z) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = mat !== glow; root.add(m); return m; };
    if (st.low) { const x = d.w / 2 - Math.min(18, d.w * .3), y = d.h; add(new THREE.CylinderGeometry(6.6, 7, 1.4, 40), brass, x, y + .7, 0); add(new THREE.CylinderGeometry(.9, .9, 17, 16), brass, x, y + 9.5, 0); add(new THREE.SphereGeometry(8.6, 40, 28), glow, x, y + 25, 0); lamp.position.set(x, y + 25, 9); lamp.intensity = 420; }
    else { const x = d.w / 2 + 36, z = 4; add(new THREE.CylinderGeometry(13, 13, 1.8, 48), brass, x, .9, z); add(new THREE.CylinderGeometry(.8, .8, 142, 16), brass, x, 72, z); add(new THREE.CylinderGeometry(12, 16.5, 23, 48, 1, true), glow, x, 151, z).material.side = THREE.DoubleSide; lamp.position.set(x, 150, z + 6); lamp.intensity = 1100; }
  }
  const turned = (pts, h) => new THREE.LatheGeometry(new THREE.SplineCurve(pts.map(([a, b]) => new THREE.Vector2(a * h, b * h))).getPoints(36), 40);
  function garment(ln, dp, t, seed) {
    const nu = 28, nv = 20, v = [], f = []; for (let j = 0; j <= nv; j += 1) { const q = j / nv, s = Math.min(1, (q * ln) / 16), half = (dp / 2) * (.16 + .84 * s ** .7); for (let i = 0; i < nu; i += 1) { const a = (2 * Math.PI * i) / nu, c = Math.cos(a), sn = Math.sin(a), z = half * Math.sign(c) * Math.abs(c) ** .7, th = t * (.35 + .65 * s) * (.75 + .5 * q); v.push(th * Math.sign(sn) * Math.abs(sn) ** .8 + Math.min(1, q * 2.2) * Math.sin(z * .46 + seed + q * 2.2), -q * ln - 5 * Math.abs(z / half) ** 2 * (1 - q) * .6, z); } }
    for (let j = 0; j < nv; j += 1) for (let i = 0; i < nu; i += 1) { const k = (i + 1) % nu, a = j * nu + i, b = j * nu + k, c = a + nu, e = b + nu; f.push(a, b, c, b, e, c); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); g.setIndex(f); g.computeVertexNormals(); return g;
  }
  function things(d, g) {
    const tones = ['#8d9aa3', '#e2dccf', '#a9745f', '#4d5a54', '#cbb995', '#6a7387'], linen = c => once('l' + c, () => std({ color: c, roughness: .95, side: THREE.DoubleSide, emissive: c, emissiveIntensity: .05, bumpMap: pmaps.board, bumpScale: .5, envMapIntensity: .08 })), put = (x, y, z, w, h, dp, c, rad = .5) => g.add(box({ x, y, z, w, h, d: dp }, linen(c), 0, rad));
    const page = plain('#ece4d0', .95), book = (x, y, z, w, h, dp, c) => { const m = plain(c, .72, { bumpMap: pmaps.board, bumpScale: .3 }); g.add(box({ x: x + .15, y: y + .2, z, w: w - .3, h: h - .5, d: dp - .5 }, page, 0, .05), box({ x, y, z, w: .22, h, d: dp }, m, 0, .05), box({ x: x + w - .22, y, z, w: .22, h, d: dp }, m, 0, .05), box({ x, y, z: z + dp - .3, w, h, d: .35 }, m, 0, .12)); };
    const VASE = [[.2, 0], [.33, .1], [.38, .34], [.3, .62], [.15, .82], [.14, .92], [.18, 1]], JAR = [[.24, 0], [.28, .05], [.25, .5], [.22, .95], [.23, 1]], pot = (x, y, z, h, i) => { const m = new THREE.Mesh(turned(i % 2 ? JAR : VASE, h), once('c' + (i % 3), () => std({ color: ['#ddd2bf', '#a9694c', '#5f6b62'][i % 3], roughness: .85, bumpMap: pmaps.plaster, bumpScale: 1, side: THREE.DoubleSide, envMapIntensity: .12 }))); m.position.set(x, y, z); m.castShadow = m.receiveShadow = true; g.add(m); };
    cells(d).forEach(c => {
      if (d.k === 'wardrobe') {
        if (d.n && !st.openTo && st.open < .02) return;
        const top = d.h - (d.h >= 220 ? d.h - 205 : 0);
        if (c.v !== 's') { const n = Math.max(2, Math.floor((c.w - 16) / 6.4)), len = c.v === 'm' ? 84 : 104; for (let i = 0; i < n; i += 1) { const l = len + ((i * 7 + c.i * 3) % 5) * 5 - 12, m = new THREE.Mesh(garment(l, d.d * .72, 2.4, i * 1.7), linen(tones[(i + c.i) % 6])), x = c.x + 9 + i * 6.4; m.position.set(x, top - 15, d.d * .5); m.rotation.y = (((i * 5) % 7) - 3) * .02; m.castShadow = m.receiveShadow = true; const h = new THREE.Mesh(new THREE.TorusGeometry(1.7, .16, 8, 20, 4.4), plain('#c3c6c8', .28)); h.position.set(x, top - 7.6, d.d * .5); h.rotation.y = Math.PI / 2; const w = new THREE.Mesh(new THREE.CylinderGeometry(.16, .16, 6, 8), plain('#c3c6c8', .28)); w.position.set(x, top - 12.2, d.d * .5); g.add(m, h, w); } }
        else for (let k = 0; k < 4; k += 1) { const n = Math.max(3, Math.round(top / 38)), y = ((k + 1) * top) / n + .1; if (y > top - 24) return; for (let j = 0; j < 4; j += 1) put(c.x + 10 + ((j * 3 + k) % 3) * .5, y + 1.8 + j * 3.4, d.d * .25, Math.min(34, c.w - 20), 3.3, d.d * .5, tones[(j + k) % 6], 1.3); }
      } else if (c.v === 'o' && c.w > 22 && c.h > 20) {
        const y = c.y + T0, m = (c.i * 7 + 3) % 5; if (m === 0 || m === 3) { const n = Math.min(7, Math.floor((c.w - 10) / 4)); let x = c.x + 3; for (let i = 0; i < n; i += 1) { const w = 2.2 + ((i * 5 + c.i) % 4) * .5; book(x, y, d.d * .3, w, Math.min(c.h - 5, 17 + ((i * 5 + c.i) % 7)), d.d * .5, ['#c9bfa9', '#7f3b3a', '#384a46', '#d8d2c4', '#9a7b52', '#54606c', '#b7694c'][(i * 3 + c.i) % 7]); x += w + .08; } }
        else if (m === 1) pot(c.x + c.w / 2, y, d.d * .5, Math.min(21, c.h - 7), c.i);
      }
    });
  }
  const T0 = .9;

  const size = () => { const w = host.clientWidth || 1, h = host.clientHeight || 1; r.setSize(w, h, false); look.size(w, h); cam.aspect = w / h; cam.updateProjectionMatrix(); place(); st.dirty = true; };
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
  let id = 0; const loop = () => { if (!st.alive) return; id = requestAnimationFrame(loop); if (Math.abs(st.openTo - st.open) > .002) { st.open = REDUCED() ? st.openTo : st.open + (st.openTo - st.open) * .16; setOpen(); st.dirty = true; } if (st.dirty) { st.dirty = false; look.draw(); } else look.settle(); };
  size(); loop();
  return {
    set(design, o = {}) { st.design = design; ['human', 'dims', 'things'].forEach(k => { if (k in o) st[k] = !!o[k]; }); if ('open' in o) st.openTo = o.open ? 1 : 0; build(); },
    view(yaw, pitch) { st.yaw = yaw; st.pitch = pitch; place(); st.dirty = true; },
    zoomBy, picture(type = 'image/png') { look.draw(true); return el.toDataURL(type, .9); },
    destroy() { st.alive = false; cancelAnimationFrame(id); if (ro) ro.disconnect(); wipe(); room.traverse(o => { if (o.geometry) o.geometry.dispose(); if (o.material) { Object.values(o.material).forEach(x => { if (x && x.isTexture) x.dispose(); }); o.material.dispose(); } }); cache.forEach(m => { Object.values(m).forEach(x => { if (x && x.isTexture) x.dispose(); }); m.dispose(); }); gap.dispose(); env.dispose(); look.destroy(); r.dispose(); try { r.forceContextLoss(); } catch (e) { /* already gone */ } el.remove(); },
  };
}
