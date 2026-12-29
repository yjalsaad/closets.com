// The lens of the designer: contact shadow (GTAO), depth of field, bloom and a light grade. A phone or a slow computer draws the plain picture while it moves and the full one when it stops,
// so turning a piece is always smooth. If the effects cannot run at all, the plain picture stays.
import * as THREE from 'three';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass';
import { ShaderPass } from 'three/examples/jsm/postprocessing/ShaderPass';
import { GTAOPass } from 'three/examples/jsm/postprocessing/GTAOPass';
import { BokehPass } from 'three/examples/jsm/postprocessing/BokehPass';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass';

const GRADE = { uniforms: { tDiffuse: { value: null } }, vertexShader: 'varying vec2 u; void main(){ u = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
  fragmentShader: `uniform sampler2D tDiffuse; varying vec2 u; void main(){ vec3 c = texture2D(tDiffuse, u).rgb; c = mix(c, .8 + .2 * (1. - exp(-(c - .8) / .2)), step(.8, c)); float l = clamp(dot(c, vec3(.2126, .7152, .0722)), 0., 1.);
    c *= mix(vec3(.985, .99, 1.025), vec3(1.01, 1., .988), l); vec2 q = u - .5; c *= 1. - .16 * smoothstep(.32, .8, length(q)); gl_FragColor = vec4(c, 1.); }` };

export function createLook(r, scene, cam) {
  const coarse = typeof window.matchMedia === 'function' && window.matchMedia('(pointer: coarse)').matches; let live = !coarse, slow = 0, full = false, at = 0, C = null, P = null, w = 1, h = 1, focus = 400, blur = true;
  try {
    C = new EffectComposer(r, new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType, samples: 4 })); P = { ao: new GTAOPass(scene, cam, 1, 1), dof: new BokehPass(scene, cam, { focus: 400, aperture: .00001, maxblur: .0035 }), glow: new UnrealBloomPass(new THREE.Vector2(1, 1), .16, .5, .95), grade: new ShaderPass(GRADE) };
    P.ao.updateGtaoMaterial({ radius: 26, distanceExponent: 1.2, thickness: 12, scale: 1.5, samples: 12, distanceFallOff: 1, screenSpaceRadius: false }); P.ao.updatePdMaterial({ lumaPhi: 10, depthPhi: 2, normalPhi: 3, radius: 6, radiusExponent: 1.5, rings: 2, samples: 12 }); P.ao.blendIntensity = 1;
    [new RenderPass(scene, cam), P.ao, P.dof, P.glow, P.grade, new OutputPass()].forEach(x => C.addPass(x));
  } catch (e) { C = null; }
  const rich = () => { P.dof.enabled = blur; P.dof.uniforms.focus.value = focus; P.dof.uniforms.aperture.value = .0042 / focus; try { C.render(); full = true; } catch (e) { C = null; r.render(scene, cam); } };
  return {
    size(a, b) { w = a; h = b; if (C) { C.setPixelRatio(Math.min(r.getPixelRatio(), coarse ? 1.5 : 2)); C.setSize(w, h); } },
    focus(f, on) { focus = f; blur = on; },
    draw(best) { const before = at; at = performance.now(); if (!C) { r.render(scene, cam); return; } if (best || live) { const gap = at - before; if (gap > 34 && gap < 250) slow += 1; else if (gap <= 34) slow = Math.max(0, slow - .5); if (slow > 6) live = false; rich(); } else { r.render(scene, cam); full = false; } },
    settle() { if (C && !full && performance.now() - at > 140) rich(); },
    destroy() { if (C) { C.passes.forEach(p => { if (p.dispose) p.dispose(); }); C.dispose(); } },
  };
}
