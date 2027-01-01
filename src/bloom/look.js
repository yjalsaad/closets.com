// The lens of the designer: contact shadow (GTAO), depth of field, bloom and a light grade. A phone or a slow computer draws the plain picture while it moves and the full one when it stops,
// so turning a piece is always smooth. If the effects cannot run at all, the plain picture stays.
import * as THREE from 'three';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass';
import { ShaderPass } from 'three/examples/jsm/postprocessing/ShaderPass';
import { GTAOPass } from 'three/examples/jsm/postprocessing/GTAOPass';
import { BokehPass } from 'three/examples/jsm/postprocessing/BokehPass';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass';
import { Pass } from 'three/examples/jsm/postprocessing/Pass';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass';

const GRADE = { uniforms: { tDiffuse: { value: null } }, vertexShader: 'varying vec2 u; void main(){ u = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
  fragmentShader: `uniform sampler2D tDiffuse; varying vec2 u; void main(){ vec3 c = texture2D(tDiffuse, u).rgb; c = mix(c, .8 + .2 * (1. - exp(-(c - .8) / .2)), step(.8, c)); float l = clamp(dot(c, vec3(.2126, .7152, .0722)), 0., 1.);
    c *= mix(vec3(.985, .99, 1.025), vec3(1.01, 1., .988), l); vec2 q = u - .5; c *= 1. - .16 * smoothstep(.32, .8, length(q)); gl_FragColor = vec4(c, 1.); }` };

/* light in the air and painted shadows have no body: the passes that measure depth must not see them */
const hideSoft = s => { const l = []; s.traverse(o => { if (o.isMesh && o.visible && o.layers.isEnabled(0) && (o.material.transparent || !o.material.visible)) l.push(o); }); l.forEach(o => { o.visible = false; }); return () => l.forEach(o => { o.visible = true; }); };
/* The man and the size labels are flat pictures (layer 1): they come after the shadow and the lens, which would treat them as solid cards. What stands in front still covers them. */
class Flat extends Pass {
  constructor(scene, cam) { super(); this.needsSwap = false; this.o = [scene, cam]; this.blind = new THREE.MeshBasicMaterial({ colorWrite: false, side: THREE.DoubleSide }); }
  render(r, w, read) {
    const [s, c] = this.o, bg = s.background, auto = r.autoClear, sh = r.shadowMap.autoUpdate; r.autoClear = false; r.shadowMap.autoUpdate = false; s.background = null; r.setRenderTarget(read); r.clearDepth();
    const back = hideSoft(s);
    s.overrideMaterial = this.blind; c.layers.set(0); r.render(s, c); s.overrideMaterial = null; back(); c.layers.set(1); r.render(s, c); c.layers.set(0); s.background = bg; r.autoClear = auto; r.shadowMap.autoUpdate = sh;
  }
  dispose() { this.blind.dispose(); }
}

/** `o` changes the lens for a scene of its own: bloom [strength, radius, threshold], ap the opening of the lens, soft how wide a blur may be, grade another shader, steady keeps the light and the colours of the lens while a slow machine moves */
export function createLook(r, scene, cam, o = {}) {
  const coarse = typeof window.matchMedia === 'function' && window.matchMedia('(pointer: coarse)').matches; let live = !coarse, slow = 0, full = false, at = 0, C = null, P = null, w = 1, h = 1, focus = 400, blur = true;
  try {
    C = new EffectComposer(r, new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType, samples: 4 })); P = { ao: new GTAOPass(scene, cam, 1, 1), dof: new BokehPass(scene, cam, { focus: 400, aperture: .00001, maxblur: o.soft || .0035 }), flat: new Flat(scene, cam), glow: new UnrealBloomPass(new THREE.Vector2(1, 1), ...(o.bloom || [.16, .5, .95])), grade: new ShaderPass(o.grade || GRADE) };
    P.ao.updateGtaoMaterial({ radius: 26, distanceExponent: 1.2, thickness: 12, scale: 1.5, samples: 12, distanceFallOff: 1, screenSpaceRadius: false }); P.ao.updatePdMaterial({ lumaPhi: 10, depthPhi: 2, normalPhi: 3, radius: 6, radiusExponent: 1.5, rings: 2, samples: 12 }); P.ao.blendIntensity = 1;
    [P.ao, P.dof].forEach(x => { const draw = x.render.bind(x); x.render = (...a) => { const back = hideSoft(scene); try { draw(...a); } finally { back(); } }; });
    [new RenderPass(scene, cam), P.ao, P.dof, P.flat, P.glow, P.grade, new OutputPass()].forEach(x => C.addPass(x));
  } catch (e) { C = null; }
  cam.layers.enable(1);
  const rich = light => { P.ao.enabled = !light; P.dof.enabled = blur && !light; P.dof.uniforms.focus.value = focus; P.dof.uniforms.aperture.value = (o.ap || .0042) / focus; cam.layers.set(0); try { C.render(); full = !light; } catch (e) { C = null; } cam.layers.enable(1); if (!C) { r.setRenderTarget(null); r.render(scene, cam); } };
  return {
    size(a, b) { w = a; h = b; if (C) { C.setPixelRatio(r.getPixelRatio()); C.setSize(w, h); } },
    focus(f, on) { focus = f; blur = on; },
    /** a number the grade or the bloom follows: night, for one */
    set(k, v) { if (!P) return; if (k === 'live') live = v; else if (k === 'bloom') P.glow.strength = v; else if (P.grade.uniforms[k]) P.grade.uniforms[k].value = v; },
    /** the contact shadow of a wardrobe is 26 cm wide; round a hinge or a roll of fabric it has to be as small as they are */
    near(k) { if (P) P.ao.updateGtaoMaterial({ radius: 26 * k, thickness: 12 * k }); },
    draw(best) { const before = at; at = performance.now(); if (!C) { r.render(scene, cam); return; } if (best || live) { const gap = at - before; if (gap > 34 && gap < 250) slow += 1; else if (gap <= 34) slow = Math.max(0, slow - .5); if (slow > 6) live = false; rich(); } else if (o.steady) rich(true); else { r.render(scene, cam); full = false; } },
    settle() { if (C && !full && performance.now() - at > 140) rich(); },
    destroy() { if (C) { C.passes.forEach(p => { if (p.dispose) p.dispose(); }); C.dispose(); } },
  };
}
