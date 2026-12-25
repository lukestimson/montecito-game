// Soft cuts: keep the picture that was just drawn and let it melt into whatever comes next.
import * as THREE from 'three';
import { smooth, clamp } from './geo.js';

export function createDissolve(renderer) {
  const u = { t: { value: null }, a: { value: 0 }, z: { value: 1 } }, size = new THREE.Vector2(), cam = new THREE.Camera(), scene = new THREE.Scene(); let tex = null, left = 0, dur = 1;
  const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ uniforms: u, transparent: true, depthTest: false, depthWrite: false, vertexShader: 'varying vec2 v; void main() { v = uv; gl_Position = vec4(position.xy, 0., 1.); }', fragmentShader: 'varying vec2 v; uniform sampler2D t; uniform float a, z; void main() { gl_FragColor = vec4(texture2D(t, (v - .5) * z + .5).rgb, a); }' })); quad.frustumCulled = false; scene.add(quad);
  const fit = () => { renderer.getDrawingBufferSize(size); if (tex && tex.image.width === size.x && tex.image.height === size.y) return; tex?.dispose(); tex = new THREE.FramebufferTexture(size.x, size.y); tex.minFilter = tex.magFilter = THREE.LinearFilter; u.t.value = tex; };
  const paint = () => { const auto = renderer.autoClear; renderer.autoClear = false; renderer.render(scene, cam); renderer.autoClear = auto; };
  return {
    // Build the shader and texture ahead of time, so the first cut costs nothing
    warm() { fit(); renderer.copyFramebufferToTexture(tex); u.a.value = 0; paint(); },
    hold(seconds) { fit(); renderer.copyFramebufferToTexture(tex); dur = left = seconds; },
    draw(dt) { if (left <= 0) return; left -= dt; const k = clamp(left / dur, 0, 1); u.a.value = smooth(k); u.z.value = 1 - 0.05 * (1 - k); if (k > 0) paint(); },
  };
}
