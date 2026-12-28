// Windows that look out on the real street, live. The village is drawn a second time from where the room would be, and the glass shows that picture.
// place: { x, y, z, ry }: the middle of the window wall at floor height out in the world, and which way it faces. z0: where that wall is in the room, looking out along -z.
import * as THREE from 'three';
import { ui } from './ui.js';

export function createOutlook(g, place, z0, out = 1.2) {
  const { renderer, scene } = g, size = new THREE.Vector2(), was = new THREE.Vector2(), rt = new THREE.WebGLRenderTarget(8, 8, { type: THREE.HalfFloatType, samples: g.input.touch ? 0 : 4 }), cam = new THREE.PerspectiveCamera(); cam.matrixAutoUpdate = cam.matrixWorldAutoUpdate = false;
  const M = new THREE.Matrix4().makeRotationY(place.ry + Math.PI).setPosition(place.x, place.y, place.z).multiply(new THREE.Matrix4().makeTranslation(0, 0, -z0)), N = new THREE.Vector3(Math.sin(place.ry), 0, Math.cos(place.ry)), P0 = new THREE.Vector3(place.x, place.y, place.z).addScaledVector(N, out), plane = new THREE.Plane(), q = new THREE.Vector4(), cp = new THREE.Vector4(), fw = new THREE.Vector3();
  const glass = new THREE.ShaderMaterial({ uniforms: { map: { value: rt.texture }, res: { value: new THREE.Vector2(1, 1) }, back: { value: 0 } }, vertexShader: 'void main(){ gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }', fragmentShader: 'uniform sampler2D map; uniform vec2 res; uniform float back; void main(){ vec2 u=gl_FragCoord.xy/res; gl_FragColor=back>0.5 ? vec4(mix(vec3(.2,.26,.13),mix(vec3(1.,.74,.5),vec3(.5,.66,.86),smoothstep(.5,1.,u.y)),smoothstep(.36,.42,u.y+sin(u.x*23.)*.02+sin(u.x*61.)*.008)),1.) : vec4(texture2D(map,u).rgb,1.);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}' });
  // The street carries on without you: cars and walkers go by as if someone were watching from the curb, and nobody can bump into you up here
  const R = g.street.road, on = R.project(place.x + N.x * 9, place.z + N.z * 9), curb = R.at(on.s, Math.sign(on.d || 1) * 13), at = new THREE.Vector3(curb.x, 40, curb.z), ghost = Object.create(g, { ghost: { value: true }, player: { value: { pos: at, group: new THREE.Group() } }, control: { value: false }, outside: { value: true }, world: { value: null }, camera: { value: cam }, ride: { value: null, writable: true }, petting: { value: null }, flat: { value: null }, flatten: { value() {} }, squashDog: { value() {} } });
  return {
    glass, M, back(on, w, h) { glass.uniforms.back.value = +on; if (on) { was.copy(glass.uniforms.res.value); glass.uniforms.res.value.set(w, h); } else glass.uniforms.res.value.copy(was); glass.uniformsNeedUpdate = true; }, // in a mirror the window is only a sky and some hedges
    open(room) { ui.inside = room.scene; g.sunAt = new THREE.Vector3(place.x, 0, place.z).addScaledVector(N, 14); },
    close() { ui.inside = null; g.sunAt = null; rt.dispose(); glass.dispose(); },
    update(dt) {
      g.npcs.update(dt, ghost); const c = g.camera; c.updateProjectionMatrix(); c.updateWorldMatrix(true, false); c.getWorldDirection(fw); if (fw.z > 0.72) return; // looking the other way: nothing to draw
      renderer.getDrawingBufferSize(size); glass.uniforms.res.value.copy(size); const w = Math.round(size.x * 0.8), h = Math.round(size.y * 0.8); if (rt.width !== w || rt.height !== h) rt.setSize(w, h);
      cam.matrixWorld.multiplyMatrices(M, c.matrixWorld); cam.matrixWorldInverse.copy(cam.matrixWorld).invert(); cam.projectionMatrix.copy(c.projectionMatrix); cam.position.setFromMatrixPosition(cam.matrixWorld); g.street.sky.position.set(cam.position.x, 0, cam.position.z);
      // Start drawing just outside the wall, so the back of the building's own trim stays out of the picture
      plane.setFromNormalAndCoplanarPoint(N, P0).applyMatrix4(cam.matrixWorldInverse); cp.set(plane.normal.x, plane.normal.y, plane.normal.z, plane.constant); const e = cam.projectionMatrix.elements; q.set((Math.sign(cp.x) + e[8]) / e[0], (Math.sign(cp.y) + e[9]) / e[5], -1, (1 + e[10]) / e[14]); cp.multiplyScalar(2 / cp.dot(q)); e[2] = cp.x; e[6] = cp.y; e[10] = cp.z + 1; e[14] = cp.w; cam.projectionMatrixInverse.copy(cam.projectionMatrix).invert();
      const was = renderer.getRenderTarget(); renderer.setRenderTarget(rt); renderer.clear(); renderer.render(scene, cam); renderer.setRenderTarget(was);
    },
  };
}
