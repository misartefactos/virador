import * as THREE from 'three';
import { HALL } from '../config.js';

export function createDesktopControls({
  renderer,
  camera,
  playerRig,
  raycaster,
  infoHitTargets,
  robotHitMesh,
  utScreenHit,
  state,
  onInfoSelect,
  onRobotSelect,
  onUtToggle
}) {
  const orbit = {
    target: new THREE.Vector3(0, 2.2, 0),
    radius: 10.6,
    theta: 0.42,
    phi: 1.24,
    dragging: false,
    lastX: 0,
    lastY: 0,
    movedDist: 0
  };

  const keysPressed = Object.create(null);
  const pointerNDC = new THREE.Vector2(-99, -99);
  const _forward = new THREE.Vector3();
  const _right = new THREE.Vector3();

  function updateDesktopCamera() {
    if (renderer.xr.isPresenting) return;
    playerRig.position.set(0, 0, 0);
    playerRig.rotation.set(0, 0, 0);
    const sinPhi = Math.sin(orbit.phi);
    camera.position.set(
      orbit.target.x + orbit.radius * sinPhi * Math.sin(orbit.theta),
      Math.max(0.35, orbit.target.y + orbit.radius * Math.cos(orbit.phi)),
      orbit.target.z + orbit.radius * sinPhi * Math.cos(orbit.theta)
    );
    camera.lookAt(orbit.target);
  }

  function updatePointerNDC(e) {
    const rect = renderer.domElement.getBoundingClientRect();
    pointerNDC.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    pointerNDC.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
  }

  renderer.domElement.addEventListener('pointerdown', (e) => {
    if (renderer.xr.isPresenting) return;
    updatePointerNDC(e);
    orbit.dragging = true;
    orbit.lastX = e.clientX;
    orbit.lastY = e.clientY;
    orbit.movedDist = 0;
  });

  window.addEventListener('pointermove', (e) => {
    if (renderer.xr.isPresenting) return;
    updatePointerNDC(e);
    if (!orbit.dragging) return;
    const dx = e.clientX - orbit.lastX;
    const dy = e.clientY - orbit.lastY;
    orbit.lastX = e.clientX;
    orbit.lastY = e.clientY;
    orbit.movedDist += Math.hypot(dx, dy);
    orbit.theta -= dx * 0.0065;
    orbit.phi = THREE.MathUtils.clamp(orbit.phi - dy * 0.0065, 0.18, Math.PI * 0.49);
    updateDesktopCamera();
  });

  window.addEventListener('pointerup', () => {
    if (orbit.dragging && orbit.movedDist < 8 && !renderer.xr.isPresenting) {
      raycaster.setFromCamera(pointerNDC, camera);
      if (robotHitMesh && state.robotVisible && !state.arMode) {
        const rHits = raycaster.intersectObject(robotHitMesh, false);
        if (rHits.length > 0 && onRobotSelect) {
          onRobotSelect();
          orbit.dragging = false;
          return;
        }
      }
      if (utScreenHit && !state.arMode) {
        const uHits = raycaster.intersectObject(utScreenHit, false);
        if (uHits.length > 0 && onUtToggle) {
          onUtToggle();
          orbit.dragging = false;
          return;
        }
      }
      const hits = raycaster.intersectObjects(infoHitTargets, false);
      if (hits.length > 0) {
        onInfoSelect(hits[0].object.userData.infoId);
      } else {
        state.pinnedInfoId = null;
      }
    }
    orbit.dragging = false;
  });

  renderer.domElement.addEventListener('wheel', (e) => {
    if (renderer.xr.isPresenting) return;
    e.preventDefault();
    orbit.radius = Math.max(2.0, Math.min(26.0, orbit.radius + e.deltaY * 0.008));
    updateDesktopCamera();
  }, { passive: false });

  window.addEventListener('keydown', (e) => { keysPressed[e.code] = true; });
  window.addEventListener('keyup', (e) => { keysPressed[e.code] = false; });

  function updateDesktopFrame(dt) {
    camera.getWorldDirection(_forward);
    _forward.y = 0;
    if (_forward.lengthSq() > 0.0001) _forward.normalize();
    _right.set(-_forward.z, 0, _forward.x);

    const moveStep = 5.5 * dt;
    let moved = false;
    if (keysPressed.KeyW || keysPressed.ArrowUp) { orbit.target.addScaledVector(_forward, moveStep); moved = true; }
    if (keysPressed.KeyS || keysPressed.ArrowDown) { orbit.target.addScaledVector(_forward, -moveStep); moved = true; }
    if (keysPressed.KeyD || keysPressed.ArrowRight) { orbit.target.addScaledVector(_right, moveStep); moved = true; }
    if (keysPressed.KeyA || keysPressed.ArrowLeft) { orbit.target.addScaledVector(_right, -moveStep); moved = true; }

    if (moved) {
      orbit.target.x = THREE.MathUtils.clamp(orbit.target.x, -HALL.width / 2 + 2, HALL.width / 2 - 2);
      orbit.target.z = THREE.MathUtils.clamp(orbit.target.z, -HALL.depth / 2 + 2, HALL.depth / 2 - 2);
      updateDesktopCamera();
    }

    raycaster.setFromCamera(pointerNDC, camera);
    const hits = raycaster.intersectObjects(infoHitTargets, false);
    state.hoveredInfoId = hits.length > 0 ? hits[0].object.userData.infoId : null;
  }

  updateDesktopCamera();

  return {
    orbit,
    updateDesktopCamera,
    updateDesktopFrame
  };
}
