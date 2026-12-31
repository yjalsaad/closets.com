// The 3D view of one Bloom design (three.js, loaded only when a designer opens). Drag turns, wheel or pinch zooms, a tap on a compartment reports it.
// [BLOOM-REAL 2026-12-29] rounded edges, grain that runs along each board, bump and roughness maps, an area light in a window, a lamp, haze in the light, and (look.js) contact shadow, lens blur, bloom and grade.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment';
import { boards, cells, finish } from './model';
import { createPiece } from './piece';
import { createBuild } from './build/draw';
import { createLook } from './look';
import { lines } from './measure';
import { woodMaps, paintMaps, floorMaps, windowLight, shaft, footShadow } from './surfaces';

const REDUCED = () => { try { return window.matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) { return false; } };
const INK = '#1d2823';
function label(text) {
  const c = document.createElement('canvas'); c.width = 288; c.height = 96; const g = c.getContext('2d');
  g.fillStyle = '#ffffff'; g.beginPath(); g.roundRect(6, 10, 276, 76, 38); g.fill(); g.fillStyle = INK; g.font = '600 46px system-ui, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; if (/[\u0600-\u06ff]/.test(text)) g.direction = 'rtl'; g.fillText(text, 144, 50);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.generateMipmaps = false; t.minFilter = THREE.LinearFilter; const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, depthTest: false, fog: false })); s.renderOrder = 9; s.layers.set(1); return s;
}
/* a measured line from a to b with a tick at both ends; `t` is the way the ticks lie */
function ruler(a, b, t, mat, k = 1) {
  const g = new THREE.Group(), v = (...q) => new THREE.Vector3(...q), A = v(...a), B = v(...b), T = v(...t).multiplyScalar(3.2 * k), rod = (p, q) => { const m = new THREE.Mesh(new THREE.CylinderGeometry(.34 * k, .34 * k, p.distanceTo(q), 8), mat); m.position.copy(p).add(q).multiplyScalar(.5); m.quaternion.setFromUnitVectors(v(0, 1, 0), q.clone().sub(p).normalize()); m.layers.set(1); g.add(m); };
  rod(A, B); [A, B].forEach(p => rod(p.clone().sub(T), p.clone().add(T))); return g;
}
/* The man beside the piece, 175 cm: pictures of one 3D figure every ten degrees (docs/design/bloom-3d/man.py). He always turns with the room. */
export const MAN = { cm: 175, step: 10, max: 80, src: a => `/bloom/man-${a < 0 ? 'm' : 'p'}${Math.abs(a)}.webp` };

export function createScene(host, { onCell, onModel } = {}) {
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
  const man = { x: 0, pics: new Map(), g: new THREE.Group(), all: false }; man.m = new THREE.Mesh(new THREE.PlaneGeometry(86.03, 186), new THREE.MeshBasicMaterial({ transparent: true, alphaTest: .02, fog: false, color: '#f6f3ee' })); man.m.position.y = 91.5; man.m.visible = false; man.m.layers.set(1);
  man.s = new THREE.Mesh(new THREE.PlaneGeometry(74, 40), new THREE.MeshBasicMaterial({ map: footShadow(), transparent: true, depthWrite: false, fog: false })); man.s.rotation.x = -Math.PI / 2; man.s.position.set(3, .25, -2); man.s.renderOrder = 1; man.g.add(man.m, man.s); man.g.visible = false; scene.add(man.g);
  const piece = createPiece({ once, std, pmaps, woodMaps, ready: m => { if (!st.alive) return; if (onModel) onModel(m); build(); } }); scene.add(piece.g); const built = createBuild({ look: piece.look }); scene.add(built.g);
  const st = { yaw: -.42, pitch: .13, zoom: 1, px: 0, py: 0, to: null, sel: null, say: null, open: 0, openTo: 0, unit: 'cm', human: false, dims: false, things: true, design: null, hinges: [], slides: [], pick: [], pad: [0, 0, 0], padTo: null, alive: true, dirty: true, low: false };
  const look = createLook(r, scene, cam);
  const ray = new THREE.Raycaster();
  const wipe = () => { root.traverse(o => { if (o.geometry) o.geometry.dispose(); if (o.isSprite) { o.material.map.dispose(); o.material.dispose(); } }); root.clear(); };

  const manPic = a => { if (man.pics.has(a)) return man.pics.get(a); const p = { ok: false }; man.pics.set(a, p); p.t = new THREE.TextureLoader().load(MAN.src(a), () => { if (!st.alive) return; p.ok = true; turnMan(); st.dirty = true; }); p.t.colorSpace = THREE.SRGBColorSpace; p.t.anisotropy = 4; return p; };
  function turnMan() {
    if (!st.human) return; const q = Math.atan2(cam.position.x - man.x, cam.position.z), want = Math.max(-MAN.max, Math.min(MAN.max, Math.round((-q * 180) / Math.PI / MAN.step) * MAN.step)) || 0; man.m.rotation.y = q; manPic(want);
    let best = null; man.pics.forEach((p, a) => { if (p.ok && (best === null || Math.abs(a - want) < Math.abs(best - want))) best = a; }); if (best === null) return;
    const t = man.pics.get(best).t; if (man.m.material.map !== t) { const first = !man.m.material.map; man.m.material.map = t; if (first) man.m.material.needsUpdate = true; } man.m.visible = man.s.visible = st.pitch < .75; if (man.l) man.l.visible = st.pitch < .75;
  }
  const allMan = () => { if (man.all || !st.human) return; man.all = true; for (let a = -MAN.max; a <= MAN.max; a += MAN.step) manPic(a); };        // the other sides load when somebody starts to turn the view

  function place() {
    const d = st.design; if (!d) return;
    const small = (host.clientHeight || 600) < 420, bar = small ? 1.16 : 1;                                                                     // on a phone the buttons lie over the foot of the picture: lift the piece above them
    const side = st.human ? 104 : 0, sm = d.url ? Math.max(.12, Math.min(1, Math.max(d.w, d.h, d.d) / 90)) : 1, right = Math.max(st.things && !st.low && !d.url ? 58 : 0, st.dims ? 34 * sm : 0), top = Math.max(st.things && st.low && !d.url ? 40 : 0, st.dims ? 20 * sm : 0), W = d.w + side + right, H = Math.max(d.h + top, st.human ? 194 : 0), fov = Math.tan((cam.fov * Math.PI) / 360);
    const tiny = d.url && !st.human && Math.max(d.w, d.h, d.d) < 70, near = tiny ? 1 : 10; if (cam.near !== near) { cam.near = near; cam.updateProjectionMatrix(); }
    let dist = Math.max((H * 1.3) / (2 * fov), ((W * Math.cos(st.yaw) + d.d * Math.abs(Math.sin(st.yaw))) * 1.2) / (2 * fov * cam.aspect), tiny ? 20 : 170) * bar / st.zoom + d.d + Math.sin(st.yaw) ** 2 * (d.w / 2 + (st.yaw < 0 ? side : right));
    const narrow = (host.clientWidth || 1000) < 700;
    scene.fog.near = Math.max(900, dist * 1.35); scene.fog.far = scene.fog.near + 1700; let tz = 0, tx = (right - side) / 2, ty = H * (small ? .36 : .47), y = Math.max(tiny ? 2 : 8, ty + Math.sin(st.pitch) * dist);
    if (narrow) {   // a phone: as near as it can be with every corner of the piece in the picture
      const sy = Math.sin(st.yaw), cy = Math.cos(st.yaw), sp = Math.sin(st.pitch), cp = Math.cos(st.pitch), X = [-d.w / 2 - side, d.w / 2 + right], fx = fov * cam.aspect * .92, fy = fov * .86, T = [(X[0] + X[1]) / 2, H / 2, 0]; let far = 0;
      const seen = (T0, D) => { const o = [9, -9, 9, -9]; let need = 0; X.forEach(x => [0, H].forEach(yy => [-d.d / 2, d.d / 2].forEach(z => { if (z > 0 && x < -d.w / 2 && !st.hollow) return; const p = x - T0[0], q = yy - T0[1], e = z - T0[2], a = p * cy - e * sy, b = -p * sy * sp + q * cp - e * cy * sp, n = p * sy * cp + q * sp + e * cy * cp; need = Math.max(need, Math.abs(a) / fx + n, Math.abs(b) / fy + n); if (D) { const k = 1 / Math.max(1, D - n); o[0] = Math.min(o[0], a * k); o[1] = Math.max(o[1], a * k); o[2] = Math.min(o[2], b * k); o[3] = Math.max(o[3], b * k); } }))); return [need, o]; };
      for (let i = 0; i < 4; i += 1) { [far] = seen(T); const [, o] = seen(T, far), a = ((o[0] + o[1]) / 2) * far, b = ((o[2] + o[3]) / 2) * far; T[0] += a * cy - b * sy * sp; T[1] += b * cp; T[2] += -a * sy - b * cy * sp; }   // move the middle of the picture to the middle of the piece
      [far] = seen(T); dist = Math.max(far, tiny ? 20 : 60) / st.zoom; scene.fog.near = Math.max(900, dist * 1.35); scene.fog.far = scene.fog.near + 1700; tx = T[0]; ty = T[1]; tz = T[2]; y = Math.max(tiny ? 2 : 8, ty + sp * dist);
    }
    { const k = dist * fov, cy = Math.cos(st.yaw), sy = Math.sin(st.yaw), sp = Math.sin(st.pitch); tx -= st.px * k * cy * cam.aspect; tz += st.px * k * sy * cam.aspect; const up = st.py * k; tx -= up * sy * sp; tz -= up * cy * sp; ty += up * Math.cos(st.pitch); y += up * Math.cos(st.pitch); }   // moved by hand
    cam.position.set(tx + Math.sin(st.yaw) * Math.cos(st.pitch) * dist, y, tz + Math.cos(st.yaw) * Math.cos(st.pitch) * dist); cam.lookAt(tx, ty, tz); turnMan();
    const px = (2 * fov * dist) / ((host.clientHeight || 600) - st.pad[2]), tall = Math.max(22, Math.min(32, (host.clientHeight || 600) * .045)) * px; root.children.forEach(o => { if (o.isSprite) o.scale.set(tall * 3, tall, 1); });         // a size is always readable, near or far
    const back = -d.d / 2; floor.position.set(0, 0, back + 750); wall.position.z = back - 1.8; skirt.position.z = back - 1.1; patch.position.set(d.w * .16, Math.min(150, d.h * .72) + 30, back - 1.5); patch.scale.set(330, 270, 1); wall.visible = skirt.visible = patch.visible = cam.position.z > back + 10;
    air.children.forEach((a, i) => { a.position.set(-d.w / 2 - 40 + i * 6, 128, back + 40 + i * 34); a.scale.set(330, 220, 1); a.rotation.set(0, .12 * i, 0); });
    win.position.set(-d.w / 2 - 190, 165, 120); if (win.isRectAreaLight) win.lookAt(d.w * .1, d.h * .45, 0);
    sun.position.set(-d.w * .5 - 160, d.h + 260, 330); sun.target.position.set(0, d.h * .35, 0); const e = tiny ? Math.max(d.w, d.h, d.d) * 1.3 + 12 : Math.max(d.w, d.h) * .9 + 110; sun.shadow.normalBias = tiny ? .08 : .6; Object.assign(sun.shadow.camera, { left: -e, right: e, top: e, bottom: -e, near: 10, far: 1600 }); sun.shadow.camera.updateProjectionMatrix();
    look.focus(cam.position.distanceTo(new THREE.Vector3(0, ty, d.d / 2)), !st.dims);
  }
  const setOpen = () => { st.hinges.forEach(h => { h.g.rotation.y = h.s * st.open * 1.75; }); st.slides.forEach(s => { s.o.position.z = s.z + st.open * 16; }); piece.open(st.open); };
  /* one board: soft edges, and the grain in centimetres along its longer side, cut from another place each time */
  let cut = 0; const gap = new THREE.LineBasicMaterial({ color: '#191713', transparent: true, opacity: .55 });
  const round = (w, h, dp, rad = .18, seg = 2) => { const g = new RoundedBoxGeometry(w, h, dp, seg, Math.min(rad, w * .3, h * .3, dp * .3)), p = g.attributes.position, n = g.attributes.normal, uv = g.attributes.uv, flat = w > h; cut += 1; const a = (cut * .377) % 1, b = (cut * .619) % 1;
    for (let i = 0; i < p.count; i += 1) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), nx = Math.abs(n.getX(i)), nz = Math.abs(n.getZ(i)), ny = Math.abs(n.getY(i)), along = flat ? x : y, across = flat ? (nz > ny ? y : z) : (nx > nz ? z : x); uv.setXY(i, across / 60 + a, along / 240 + b); } return g; };
  const box = (b, mat, shift = 0, rad) => { const m = new THREE.Mesh(round(b.w, b.h, b.d, rad), mat); m.position.set(b.x + b.w / 2 - shift, b.y + b.h / 2, b.z + b.d / 2); m.castShadow = m.receiveShadow = true; if (b.cell !== undefined) m.userData.cell = b.cell;
    if (b.role === 'door' || b.role === 'drawer') { const e = new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.PlaneGeometry(b.w + .24, b.h + .24)), gap); e.position.z = b.d / 2 - .5; m.add(e); } return m; };
  const bar = (b, mat, shift = 0) => { const g = new THREE.Group(), up = b.h > b.w, l = up ? b.h : b.w, c = new THREE.Mesh(new THREE.CapsuleGeometry(.55, l - 1.1, 4, 14), mat); if (!up) c.rotation.z = Math.PI / 2; c.position.z = .7; g.add(c); [-.38, .38].forEach(k => { const q = new THREE.Mesh(new THREE.CylinderGeometry(.4, .4, 2, 12), mat); q.rotation.x = Math.PI / 2; q.position.set(up ? 0 : l * k, up ? l * k : 0, -.3); g.add(q); }); g.children.forEach(x => { x.castShadow = true; }); g.position.set(b.x + b.w / 2 - shift, b.y + b.h / 2, b.z + b.d / 2); return g; };

  function build() {
    const d = st.design; if (!d) return; piece.g.visible = !!d.url && !d.blocks; built.g.visible = !!d.blocks; look.near(d.url ? Math.max(.03, Math.min(1, (Math.max(d.w, d.h, d.d) / 200) ** 1.6)) : 1); if (d.url) { buildPiece(d); return; } wipe(); st.hinges = []; st.slides = []; st.pick = []; cut = d.k.length; st.low = d.h < 135;
    const f = finish(d.q), body = once('f' + f.id + (f.img || f.hex), () => { if (f.img) { const t = new THREE.TextureLoader().setCrossOrigin('anonymous').load(f.img, i => { const g = i.image; if (g && g.width && g.height) i.repeat.y = (240 / f.cm) * (g.width / g.height); st.dirty = true; }); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.MirroredRepeatWrapping; t.repeat.set(60 / f.cm, 240 / f.cm); t.anisotropy = 8; return std({ map: t, roughness: .6 }); } const t = f.wood ? woodMaps(f.hex) : null; return std(t ? { map: t.map, bumpMap: t.bump, bumpScale: .35, roughnessMap: t.bump, roughness: .78 } : { color: f.hex, bumpMap: f.group === 'paint' ? pmaps.paint : pmaps.board, bumpScale: .12, roughnessMap: pmaps.rough, roughness: f.group === 'paint' ? .5 : .62, envMapIntensity: f.group === 'paint' ? .3   : .22 }); }); if (!body.userData.set) { body.userData.set = true; body.color.multiplyScalar(.93); }   // the room adds a little light: take it out first, so the screen matches the swatch
    const back = once('k' + f.id + (f.img || f.hex), () => { const m = body.clone(); m.color.multiplyScalar(.93); return m; }), dark = plain('#232221', .36, { metalness: .6, envMapIntensity: .7 }), steel = plain('#c3c6c8', .28, { metalness: .9, envMapIntensity: .9 });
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
    cells(d).forEach(c => target(g, { c: [c.x + c.w / 2, c.y + c.h / 2, d.d - 1], w: c.w, h: c.h }, c.i)); chosen();
    lamp.intensity = 0; if (st.things) { things(d, g); lampAt(d); }
    measures(d);
  }
  const target = (g, c, i) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(c.w, c.h), once('unseen', () => new THREE.MeshBasicMaterial({ visible: false }))); m.position.set(...c.c); if (c.ry) m.rotation.y = (c.ry * Math.PI) / 180; m.userData.cell = i; m.userData.size = [c.w, c.h]; g.add(m); st.pick.push(m); };
  /* a frame round the part that is being changed */
  const chosen = () => { st.pick.forEach(m => { if (m.userData.frame) { m.remove(m.userData.frame); m.userData.frame.children.forEach(x => x.geometry.dispose()); m.userData.frame = null; } }); const m = st.sel === null ? null : st.pick.find(x => x.userData.cell === st.sel && x.userData.size); if (!m) return;
    const [w, h] = m.userData.size, ink = once('frame', () => new THREE.MeshBasicMaterial({ color: '#9b2743', fog: false, depthTest: false })), f = new THREE.Group(), e = Math.max(.9, Math.max(w, h) / 90); [[w, e, 0, h / 2], [w, e, 0, -h / 2], [e, h, w / 2, 0], [e, h, -w / 2, 0]].forEach(([a, b, x, y]) => { const q = new THREE.Mesh(new THREE.BoxGeometry(a, b, e), ink); q.position.set(x, y, 1); q.renderOrder = 8; q.layers.set(1); f.add(q); }); m.userData.frame = f; m.add(f); };
  /* a catalogue product: its 3D file, stretched to the chosen size, every part in its chosen material */
  function buildPiece(d) {
    wipe(); st.hinges = []; st.slides = []; st.pick = []; st.low = d.h < 135; lamp.intensity = 0; const at = d.view ? JSON.stringify(d.view) : d.url; if (d.view && st.seen !== at) { st.seen = at; st.to = null; st.px = st.py = 0; st.yaw = d.view.yaw; st.pitch = d.view.pitch; } else if (st.seen !== at) { st.seen = d.url; st.pitch = st.human ? .13 : d.h < Math.max(d.w, d.d) * .3 ? .55 : .22; }   // something that lies flat is seen from above
    if (d.blocks) { built.show(d); (d.cells || []).forEach((c, i) => target(root, c, i)); } else piece.show(d, st.things); chosen(); measures(d);
  }
  function measures(d) {
    const ink = once('ink', () => new THREE.MeshBasicMaterial({ color: INK, fog: false })), cm = (n, fine) => (st.say ? st.say(n, fine) : `${Math.round(n)} ${st.unit}`), add = (o, x, y, z) => { o.position.set(x, y, z); root.add(o); }, own = d.blocks && d.it && !d.rule ? lines(d.blocks, d.it, d.at || [0, 0]) : null; st.hollow = !!(own && own.hollow);
    man.g.visible = st.human; if (st.human) { man.x = -d.w / 2 - 54 - (own && own.hollow ? 26 : d.blocks && d.w < 90 ? 24 : 0); const mz = own && own.hollow ? d.d / 2 - 14 : d.blocks && d.d < 60 ? d.d / 2 + 16 : 0; man.g.position.x = man.x; man.g.position.z = mz; root.add(ruler([man.x - 44, 0, mz], [man.x - 44, MAN.cm, mz], [1, 0, 0], ink)); const mine = label(cm(MAN.cm)); mine.material.depthTest = true; man.l = mine; add(mine, man.x, MAN.cm + 11, mz); }
    if (st.dims && own && own.hollow) {   // a corner, or a room: every line lies on the wood it measures
      const [w, h, dp] = d.it, k = Math.max(1, Math.max(w, h) / 210), up = 6 * k, W = own.w, H = own.h, D = own.d, x = H[0][0] + 9 * k;
      root.add(ruler([W[0][0], W[0][1] + up, W[0][2]], [W[1][0], W[1][1] + up, W[1][2]], [0, 1, 0], ink, k), ruler([x, 0, H[0][2]], [x, h, H[1][2]], [1, 0, 0], ink, k), ruler([D[0][0], D[0][1] + up, D[0][2]], [D[1][0], D[1][1] + up, D[1][2]], [0, 1, 0], ink, k));
      add(label(cm(w)), W[0][0] + w * .62, h + up, W[0][2]); add(label(cm(h)), x + 4 * k, h * .5, H[0][2]); add(label(cm(dp)), D[0][0], h + up, D[0][2] + dp * .66);
    } else if (st.dims && d.rule !== '') {                                                                                                             // `rule` = the measures of a component that mean something: w, h, d; furniture shows all three
      const [w, h, dp] = d.it || [d.w, d.h, d.d], [ax, az, ay = 0] = d.at || [0, 0], on = m => !d.rule || d.rule.includes(m), say = n => cm(n, !!d.rule), k = d.url ? Math.max(.09, Math.max(d.w, d.h) / 210) : Math.max(1, Math.max(d.w, d.h) / 210), z = az + dp / 2, x = w / 2, y = ay + h + 7 * k, r2 = ax + x + 9 * k, f = ay + .6 * Math.min(1, k);
      if (on('w')) { root.add(ruler([ax - x, y, z], [ax + x, y, z], [0, 1, 0], ink, k)); add(label(say(w)), ax, y, z); }
      if (on('h')) { root.add(ruler([r2, ay, z], [r2, ay + h, z], [1, 0, 0], ink, k)); add(label(say(h)), r2 + 4 * k, d.rule ? ay + h * .5 + (h < 14 * k ? 12 * k : 0) : d.view ? h * .5 : h * .56, z); }
      if (on('d')) { root.add(ruler([r2, f, az - dp / 2], [r2, f, z], [1, 0, 0], ink, k)); add(label(say(dp)), r2 + 16 * k, ay + 4 * Math.min(1, k), az + (d.rule ? -dp * .3 : d.view ? dp * .26 : 0)); }
    }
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

  /* the panel of a chosen part covers a piece of the picture: the design moves into what is left beside it, or above it on a narrow screen */
  const room4 = () => { const w = host.clientWidth || 1, h = host.clientHeight || 1, q = st.sel !== null && host.parentElement && host.parentElement.querySelector(':scope > .bl-part'); if (!q) return [0, 0, 0]; const l = q.offsetLeft, e = w - l - q.offsetWidth; if (w >= 700) return l < e ? [l + q.offsetWidth, 0, 0] : [0, w - l, 0]; return [0, 0, Math.min(h * .62, h - q.offsetTop)]; };
  const lens = () => { const w = host.clientWidth || 1, h = host.clientHeight || 1, [a, b, c] = st.pad; if (a + b + c < .5) { if (cam.view) cam.clearViewOffset(); cam.aspect = w / h; cam.updateProjectionMatrix(); } else cam.setViewOffset(w - a - b, h - c, -a, 0, w, h); place(); st.dirty = true; };
  const size = () => { const w = host.clientWidth || 1, h = host.clientHeight || 1; r.setPixelRatio(Math.max(1, Math.min(phone ? 3 : 2, window.devicePixelRatio || 1, Math.sqrt((phone ? 1.8e6 : 6e6) / (w * h))))); r.setSize(w, h, false); look.size(w, h); st.pad = room4(); lens(); };
  const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(size) : null; if (ro) ro.observe(host);
  const el = r.domElement, ptr = new Map(); let moved = 0, pinch = 0, mid = null, right = false;
  const zoomBy = k => { st.zoom = Math.min(4, Math.max(.6, st.zoom * k)); place(); st.dirty = true; }, shift = (dx, dy) => { const w = el.clientWidth || 1, h = el.clientHeight || 1, lim = v => Math.max(-1.2, Math.min(1.2, v)); st.px = lim(st.px + (2 * dx) / w); st.py = lim(st.py + (2 * dy) / h); place(); st.dirty = true; };
  const down = e => { ptr.set(e.pointerId, [e.clientX, e.clientY]); moved = 0; pinch = 0; mid = null; right = e.button === 2 || e.shiftKey; st.to = null; allMan(); try { el.setPointerCapture(e.pointerId); } catch (x) { /* older browsers */ } el.style.cursor = 'grabbing'; };
  const move = e => { const p = ptr.get(e.pointerId); if (!p) return; const dx = e.clientX - p[0], dy = e.clientY - p[1]; ptr.set(e.pointerId, [e.clientX, e.clientY]);
    if (ptr.size === 2) { const [a, b] = [...ptr.values()], q = Math.hypot(a[0] - b[0], a[1] - b[1]), c = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]; if (pinch) zoomBy(q / pinch); if (mid) shift(c[0] - mid[0], c[1] - mid[1]); pinch = q; mid = c; moved = 99; return; }
    if (right) { moved = 99; shift(dx, dy); return; }
    moved += Math.abs(dx) + Math.abs(dy); st.yaw = Math.min(1.35, Math.max(-1.35, st.yaw - dx * .006)); st.pitch = Math.min(1.45, Math.max(-.02, st.pitch + dy * .004)); place(); st.dirty = true; };
  const up = e => { const was = ptr.has(e.pointerId); ptr.delete(e.pointerId); pinch = 0; mid = null; el.style.cursor = 'grab'; if (!was || e.type === 'pointercancel' || moved > 7 || !onCell) return;
    const b = el.getBoundingClientRect(); ray.setFromCamera(new THREE.Vector2(((e.clientX - b.left) / b.width) * 2 - 1, -((e.clientY - b.top) / b.height) * 2 + 1), cam); const hit = ray.intersectObjects(st.pick, false)[0]; if (hit) onCell(hit.object.userData.cell); };
  const wheel = e => { if (!e.ctrlKey && !e.metaKey && !host.dataset.wheel) return; e.preventDefault(); zoomBy(e.deltaY > 0 ? .94 : 1.06); };
  const menu = e => e.preventDefault(); el.addEventListener('contextmenu', menu); el.addEventListener('pointerdown', down); el.addEventListener('pointermove', move); el.addEventListener('pointerup', up); el.addEventListener('pointercancel', up); el.addEventListener('wheel', wheel, { passive: false });
  let id = 0; const loop = () => { if (!st.alive) return; id = requestAnimationFrame(loop); if (Math.abs(st.openTo - st.open) > .002) { st.open = REDUCED() ? st.openTo : st.open + (st.openTo - st.open) * .16; setOpen(); st.dirty = true; } if (st.padTo) { const q = REDUCED() ? 1 : .2; st.pad = st.pad.map((v, i) => v + (st.padTo[i] - v) * q); if (st.pad.every((v, i) => Math.abs(v - st.padTo[i]) < 1)) { st.pad = st.padTo; st.padTo = null; lens(); if (st.design) build(); } else lens(); } if (st.to) { const q = REDUCED() ? 1 : .18, near = Math.abs(st.to[0] - st.yaw) + Math.abs(st.to[1] - st.pitch) + Math.abs(st.to[2] - st.zoom) + Math.abs(st.px) + Math.abs(st.py) < .004; st.yaw += (st.to[0] - st.yaw) * q; st.pitch += (st.to[1] - st.pitch) * q; st.zoom += (st.to[2] - st.zoom) * q; st.px *= 1 - q; st.py *= 1 - q; if (near) { [st.yaw, st.pitch, st.zoom] = st.to; st.px = st.py = 0; st.to = null; } place(); st.dirty = true; } if (st.dirty) { st.dirty = false; look.draw(); } else look.settle(); };
  size(); loop();
  return {
    set(design, o = {}) { st.design = design; ['human', 'dims', 'things'].forEach(k => { if (k in o) st[k] = !!o[k]; }); if (o.unit) st.unit = o.unit; if (o.say) st.say = o.say; if ('sel' in o) st.sel = o.sel; if ('open' in o) st.openTo = o.open ? 1 : 0; build(); const f = room4(); if (f.some((v, i) => Math.abs(v - (st.padTo || st.pad)[i]) > 1)) st.padTo = f; },
    /** front, left, right, top, or the corner it starts from; the view glides there */
    look(name) { const s = (st.design && st.design.view) || { yaw: -.42, pitch: .13 }; allMan(); st.to = [...({ front: [0, .05], left: [-1.25, .12], right: [1.25, .12], top: [0, 1.45] }[name] || [s.yaw, s.pitch]), 1]; },
    /** the arrow keys of a computer */
    turn(dx, dy) { st.to = null; allMan(); st.yaw = Math.min(1.35, Math.max(-1.35, st.yaw + dx)); st.pitch = Math.min(1.45, Math.max(-.02, st.pitch + dy)); place(); st.dirty = true; },
    state: () => ({ yaw: st.yaw, pitch: st.pitch, zoom: st.zoom, px: st.px, py: st.py, sel: st.sel, picks: st.pick.length }),
    view(yaw, pitch) { st.yaw = yaw; st.pitch = pitch; place(); st.dirty = true; },
    zoomBy, picture(type = 'image/png') { const was = st.pad; st.pad = [0, 0, 0]; lens(); look.draw(true); const url = el.toDataURL(type, .9); st.pad = was; lens(); return url; },
    destroy() { st.alive = false; cancelAnimationFrame(id); if (ro) ro.disconnect(); wipe(); piece.destroy(); built.destroy(); man.pics.forEach(p => p.t.dispose()); scene.remove(man.g); room.add(man.g); room.traverse(o => { if (o.geometry) o.geometry.dispose(); if (o.material) { Object.values(o.material).forEach(x => { if (x && x.isTexture) x.dispose(); }); o.material.dispose(); } }); cache.forEach(m => { Object.values(m).forEach(x => { if (x && x.isTexture) x.dispose(); }); m.dispose(); }); gap.dispose(); env.dispose(); look.destroy(); r.dispose(); try { r.forceContextLoss(); } catch (e) { /* already gone */ } el.remove(); },
  };
}
