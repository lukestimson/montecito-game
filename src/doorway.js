// What you see through an open door. The real room behind it is pictured once from just inside, all the way round, then laid onto the walls of a box behind the opening,
// so it slides past correctly as you walk by and it's exactly the room you'd step into.
import * as THREE from 'three';
export function makeDoorway(renderer, room, { eye, min, max, door, size = 512 }, w, h) {
  const rt = new THREE.WebGLCubeRenderTarget(size, { type: THREE.HalfFloatType, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter }), cam = new THREE.CubeCamera(0.05, 60, rt); cam.position.set(...eye); room.scene.add(cam); cam.update(renderer, room.scene); room.scene.remove(cam);
  const V = (a) => new THREE.Vector3(...a), m = new THREE.ShaderMaterial({ uniforms: { t: { value: rt.texture }, eye: { value: V(eye) }, lo: { value: V(min) }, hi: { value: V(max) }, at: { value: V(door) } },
    vertexShader: 'varying vec3 p, c; void main() { p = position; c = (inverse(modelMatrix) * vec4(cameraPosition, 1.)).xyz; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
    fragmentShader: `uniform samplerCube t; uniform vec3 eye, lo, hi, at; varying vec3 p, c;
      void main() { vec3 d = normalize(p - c), o = p + at, s = mix(lo, hi, step(0., d)); vec3 k = (s - o) / (d + 1e-5 * (step(0., d) * 2. - 1.)); float q = min(k.x, min(k.y, k.z)); gl_FragColor = vec4(textureCube(t, o + d * max(q, 0.) - eye).rgb, 1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }` });
  return new THREE.Mesh(new THREE.PlaneGeometry(w, h), m);
}
// Warm light falling out of the doorway onto the ground
export function spill(w, d, color = '#ffc77a', a = 0.5) {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, d).rotateX(-Math.PI / 2), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { c: { value: new THREE.Color(color) }, a: { value: a } },
    vertexShader: 'varying vec2 u; void main() { u = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }', fragmentShader: 'uniform vec3 c; uniform float a; varying vec2 u; void main() { float y = u.y, x = abs(u.x - .5) * 2. / mix(1., .55, y); gl_FragColor = vec4(c, a * y * y * (1. - smoothstep(.45, 1., x))); }' })); m.renderOrder = 1; return m;
}
