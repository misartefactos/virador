import * as THREE from 'three';
import { XRControllerModelFactory } from 'three/addons/webxr/XRControllerModelFactory.js';
import { XRHandModelFactory } from 'three/addons/webxr/XRHandModelFactory.js';
import { HALL, walkwayY } from '../config.js';

export function createXRManager({
  scene,
  renderer,
  camera,
  playerRig,
  machineRoot,
  raycaster,
  vrPanelButtons,
  wristBtnMesh,
  robotHitMesh,
  utScreenHit,
  infoHitTargets,
  state,
  onAction,
  onInfoSelect,
  onRobotSelect,
  onUtToggle,
  onTogglePanel,
  onHoverButton,
  onHoverWrist,
  onSessionStart,
  onARSessionStart,
  onSessionEnd,
  onToast
}) {
  const xrControllers = [];
  const xrHoveredInfoIds = new Set();
  const controllerModelFactory = new XRControllerModelFactory();
  const handModelFactory = new XRHandModelFactory();

  // Objetos temporales reutilizables (cero GC en bucle XR)
  const _rayMatrix = new THREE.Matrix4();
  const _forward = new THREE.Vector3();
  const _right = new THREE.Vector3();
  const _headBefore = new THREE.Vector3();
  const _headAfter = new THREE.Vector3();
  const _ctrlPosA = new THREE.Vector3();
  const _ctrlPosB = new THREE.Vector3();
  const _midpoint = new THREE.Vector3();
  const _grabMat = new THREE.Matrix4();
  const _invCtrlMat = new THREE.Matrix4();
  const _tmpPos = new THREE.Vector3();
  const _tmpQuat = new THREE.Quaternion();
  const _tmpScale = new THREE.Vector3();

  // Estado de confort, giro, invocación y agarre Maqueta
  let snapTurnReady = true;
  let summonBtnReady = true;
  let lastHoveredInfoKey = '';

  const activeGrips = [];
  const singleGrabOffset = new THREE.Matrix4();
  let twoHandInitDist = 0.25;
  let twoHandInitScale = 0.24;
  const twoHandOffset = new THREE.Vector3();

  // Activar Fixed Foveated Rendering en Meta Quest 3
  if (typeof renderer.xr.setFoveation === 'function') {
    renderer.xr.setFoveation(1.0);
  }

  // =========================================================================
  // 1. VIÑETA DE CONFORT (SE ATENÚA SOLO DURANTE LOCOMOCIÓN SUAVE)
  // =========================================================================
  const vignetteCanvas = document.createElement('canvas');
  vignetteCanvas.width = 256;
  vignetteCanvas.height = 256;
  const vCtx = vignetteCanvas.getContext('2d');
  const vGrad = vCtx.createRadialGradient(128, 128, 52, 128, 128, 128);
  vGrad.addColorStop(0.0, 'rgba(2, 6, 23, 0.0)');
  vGrad.addColorStop(0.65, 'rgba(2, 6, 23, 0.0)');
  vGrad.addColorStop(1.0, 'rgba(2, 6, 23, 0.92)');
  vCtx.fillStyle = vGrad;
  vCtx.fillRect(0, 0, 256, 256);

  const vignetteTex = new THREE.CanvasTexture(vignetteCanvas);
  const vignetteMat = new THREE.MeshBasicMaterial({
    map: vignetteTex,
    transparent: true,
    opacity: 0,
    depthTest: false,
    depthWrite: false
  });
  const vignetteMesh = new THREE.Mesh(new THREE.PlaneGeometry(1.15, 1.15), vignetteMat);
  vignetteMesh.position.set(0, 0, -0.34);
  vignetteMesh.renderOrder = 50;
  vignetteMesh.visible = false;
  camera.add(vignetteMesh);

  // =========================================================================
  // 2. SISTEMA DE HÁPTICA (META QUEST TOUCH PLUS)
  // =========================================================================
  function pulseHaptic(inputSource, intensity = 0.35, durationMs = 28) {
    try {
      const actuators = inputSource?.gamepad?.hapticActuators;
      if (actuators && actuators.length > 0 && typeof actuators[0].pulse === 'function') {
        actuators[0].pulse(intensity, durationMs);
      }
    } catch (_) {
      // Silencioso en dispositivos sin háptica o con Hand Tracking
    }
  }

  function pulseAllHaptics(intensity = 0.45, durationMs = 40) {
    for (let i = 0; i < xrControllers.length; i++) {
      pulseHaptic(xrControllers[i].inputSource, intensity, durationMs);
    }
  }

  // =========================================================================
  // 3. COLISIONES BÁSICAS Y ALTURA DE RAMPA / PASARELA INTERIOR
  // =========================================================================
  function isBlockedByObstacle(x, z, currentY) {
    // Límites de la nave
    if (x < -HALL.width / 2 + 1.15 || x > HALL.width / 2 - 1.15) return true;
    if (z < -HALL.depth / 2 + 1.15 || z > HALL.depth / 2 - 1.15) return true;

    // Si el visitante está en el modo Maqueta no hay obstáculos del virador 1:1
    if (state.vrScaleMode !== 'real') return false;

    // Zona de acopio V3–V6 + probeta + carro UT
    if (x < -8.6 && z > -15.4 && z < 1.8) return true;

    // Planchas apiladas con bisel doble U
    if (x < -9.5 && z > 4.0 && z < 11.2) return true;

    // Plinto de la maqueta TE-01 y atril
    if (x > 12.1 && x < 15.9 && z > 9.5 && z < 13.3) return true;
    if (x > 10.4 && x < 12.2 && z > 8.8 && z < 10.4) return true;

    // Columna SAW + fuente de potencia 1000 A
    if (x > -2.55 && x < 1.10 && z > -4.85 && z < -2.95) return true;

    // Pupitre físico de operario
    if (x > -3.55 && x < -2.25 && z > 3.85 && z < 4.95) return true;

    // Virador y cuerpo exterior de la virola (permitiendo el paso por la pasarela interior)
    const onInnerDeck = currentY >= walkwayY * 0.55 && Math.abs(z) < 0.56 && x >= -1.95 && x <= 4.55;
    if (!onInnerDeck && x > -3.45 && x < 3.40 && Math.abs(z) < 2.25) {
      return true;
    }

    return false;
  }

  function computeTargetFloorHeight(x, z, currentY) {
    if (state.vrScaleMode !== 'real') return 0;

    // Rampa inclinada (x = 4.55 → 6.95, |z| < 0.68)
    if (Math.abs(z) < 0.68 && x > 4.55 && x <= 7.05) {
      const t = 1 - (x - 4.55) / 2.40;
      return walkwayY * THREE.MathUtils.clamp(t, 0, 1);
    }

    // Rellano y pasarela interior (solo accesible si ya estás elevado o en la zona del rellano)
    if (Math.abs(z) < 0.62 && x >= -1.95 && x <= 4.55) {
      if (currentY >= walkwayY * 0.55 || x >= 3.35) {
        return walkwayY;
      }
    }

    return 0;
  }

  // =========================================================================
  // 4. TELETRANSPORTE PARABÓLICO (STICK DERECHO HACIA ADELANTE)
  // =========================================================================
  const TP_STEPS = 24;
  const tpPositions = new Float32Array((TP_STEPS + 1) * 3);
  const tpArcGeo = new THREE.BufferGeometry();
  tpArcGeo.setAttribute('position', new THREE.BufferAttribute(tpPositions, 3));
  const tpArcMat = new THREE.LineBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.9 });
  const tpArcLine = new THREE.Line(tpArcGeo, tpArcMat);
  tpArcLine.visible = false;
  tpArcLine.frustumCulled = false;
  scene.add(tpArcLine);

  const tpMarkerGroup = new THREE.Group();
  tpMarkerGroup.visible = false;
  scene.add(tpMarkerGroup);

  const tpRingMat = new THREE.MeshBasicMaterial({ color: 0x38bdf8, side: THREE.DoubleSide, transparent: true, opacity: 0.85 });
  const tpRing = new THREE.Mesh(new THREE.RingGeometry(0.24, 0.34, 28), tpRingMat);
  tpRing.rotation.x = -Math.PI / 2;
  tpRing.position.y = 0.025;
  tpMarkerGroup.add(tpRing);

  const tpDiscMat = new THREE.MeshBasicMaterial({ color: 0x38bdf8, side: THREE.DoubleSide, transparent: true, opacity: 0.22 });
  const tpDisc = new THREE.Mesh(new THREE.CircleGeometry(0.24, 24), tpDiscMat);
  tpDisc.rotation.x = -Math.PI / 2;
  tpDisc.position.y = 0.022;
  tpMarkerGroup.add(tpDisc);

  let tpAiming = false;
  let tpValid = false;
  const tpTargetPos = new THREE.Vector3();
  const _tpOrigin = new THREE.Vector3();
  const _tpVel = new THREE.Vector3();
  const _tpPoint = new THREE.Vector3();

  function updateTeleportArc(rightCtrl) {
    if (!rightCtrl) return;
    _rayMatrix.identity().extractRotation(rightCtrl.matrixWorld);
    _tpOrigin.setFromMatrixPosition(rightCtrl.matrixWorld);
    _tpVel.set(0, 0, -1).applyMatrix4(_rayMatrix).multiplyScalar(7.2);

    const gravity = -9.8;
    const stepDt = 0.075;
    let landed = false;
    let landX = _tpOrigin.x;
    let landY = 0;
    let landZ = _tpOrigin.z;

    for (let i = 0; i <= TP_STEPS; i++) {
      const t = i * stepDt;
      if (!landed) {
        _tpPoint.set(
          _tpOrigin.x + _tpVel.x * t,
          _tpOrigin.y + _tpVel.y * t + 0.5 * gravity * t * t,
          _tpOrigin.z + _tpVel.z * t
        );

        // Comprobar superficie de pasarela/rampa elevada primero
        let surfaceY = 0;
        if (state.vrScaleMode === 'real' && Math.abs(_tpPoint.z) < 0.62) {
          if (_tpPoint.x >= -1.85 && _tpPoint.x <= 4.55) {
            surfaceY = walkwayY;
          } else if (_tpPoint.x > 4.55 && _tpPoint.x <= 6.95) {
            surfaceY = walkwayY * (1 - (_tpPoint.x - 4.55) / 2.40);
          }
        }

        if (_tpPoint.y <= surfaceY) {
          _tpPoint.y = surfaceY;
          landX = _tpPoint.x;
          landY = surfaceY;
          landZ = _tpPoint.z;
          landed = true;
        }
      }
      tpPositions[i * 3] = _tpPoint.x;
      tpPositions[i * 3 + 1] = _tpPoint.y;
      tpPositions[i * 3 + 2] = _tpPoint.z;
    }

    tpArcGeo.attributes.position.needsUpdate = true;
    tpArcLine.visible = true;

    tpValid = landed && !isBlockedByObstacle(landX, landZ, landY);
    tpTargetPos.set(landX, landY, landZ);

    const colorHex = tpValid ? 0x38bdf8 : 0xef4444;
    tpArcMat.color.setHex(colorHex);
    tpRingMat.color.setHex(colorHex);
    tpDiscMat.color.setHex(colorHex);

    tpMarkerGroup.visible = landed;
    tpMarkerGroup.position.copy(tpTargetPos);
  }

  function executeTeleport(inputSource) {
    tpArcLine.visible = false;
    tpMarkerGroup.visible = false;
    if (!tpValid) return;

    camera.getWorldPosition(_headBefore);
    playerRig.position.x += tpTargetPos.x - _headBefore.x;
    playerRig.position.z += tpTargetPos.z - _headBefore.z;
    playerRig.position.y = tpTargetPos.y;
    pulseHaptic(inputSource, 0.45, 32);
  }

  // =========================================================================
  // 5. AGARRE, ROTACIÓN Y ESCALADO DE MAQUETA (GATILLO LATERAL / GRIP)
  // =========================================================================
  function startSingleGrab(ctrl) {
    ctrl.updateMatrixWorld(true);
    machineRoot.updateMatrixWorld(true);
    _invCtrlMat.copy(ctrl.matrixWorld).invert();
    singleGrabOffset.multiplyMatrices(_invCtrlMat, machineRoot.matrixWorld);
  }

  function startTwoHandGrab() {
    if (activeGrips.length < 2) return;
    activeGrips[0].controller.getWorldPosition(_ctrlPosA);
    activeGrips[1].controller.getWorldPosition(_ctrlPosB);
    twoHandInitDist = Math.max(0.08, _ctrlPosA.distanceTo(_ctrlPosB));
    twoHandInitScale = machineRoot.scale.x;
    _midpoint.addVectors(_ctrlPosA, _ctrlPosB).multiplyScalar(0.5);
    twoHandOffset.subVectors(machineRoot.position, _midpoint);
  }

  function updateMaquetaGrab() {
    if (state.vrScaleMode !== 'model' || activeGrips.length === 0) return;

    if (activeGrips.length === 1) {
      const ctrl = activeGrips[0].controller;
      ctrl.updateMatrixWorld(true);
      _grabMat.multiplyMatrices(ctrl.matrixWorld, singleGrabOffset);
      _grabMat.decompose(_tmpPos, _tmpQuat, _tmpScale);
      machineRoot.position.set(_tmpPos.x, Math.max(0.35, _tmpPos.y), _tmpPos.z);
      machineRoot.quaternion.copy(_tmpQuat);
    } else if (activeGrips.length >= 2) {
      activeGrips[0].controller.getWorldPosition(_ctrlPosA);
      activeGrips[1].controller.getWorldPosition(_ctrlPosB);
      const dist = Math.max(0.08, _ctrlPosA.distanceTo(_ctrlPosB));
      const newScale = THREE.MathUtils.clamp(twoHandInitScale * (dist / twoHandInitDist), 0.12, 0.52);
      machineRoot.scale.setScalar(newScale);

      _midpoint.addVectors(_ctrlPosA, _ctrlPosB).multiplyScalar(0.5);
      machineRoot.position.copy(_midpoint).add(twoHandOffset);
      machineRoot.position.y = Math.max(0.35, machineRoot.position.y);
    }
  }

  // =========================================================================
  // 6. CONFIGURACIÓN DE MANDOS TOUCH PLUS + HAND TRACKING + RETÍCULAS
  // =========================================================================
  for (let i = 0; i < 2; i++) {
    const ctrl = renderer.xr.getController(i);
    playerRig.add(ctrl);

    // Modelo visual de mando Meta Quest Touch Plus
    const grip = renderer.xr.getControllerGrip(i);
    grip.add(controllerModelFactory.createControllerModel(grip));
    playerRig.add(grip);

    // Modelo visual de mano para Hand Tracking (se muestra automáticamente al soltar los mandos)
    const hand = renderer.xr.getHand(i);
    hand.add(handModelFactory.createHandModel(hand, 'mesh'));
    playerRig.add(hand);

    // Rayo dinámico de longitud unitaria (escalado en Z hasta el punto exacto de impacto)
    const lineGeo = new THREE.BufferGeometry().setFromPoints([
      new THREE.Vector3(0, 0, 0),
      new THREE.Vector3(0, 0, -1)
    ]);
    const lineMat = new THREE.LineBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.55 });
    const rayLine = new THREE.Line(lineGeo, lineMat);
    rayLine.scale.z = 3.2;
    ctrl.add(rayLine);

    // Retícula 3D en el punto exacto de impacto
    const reticle = new THREE.Group();
    const retRing = new THREE.Mesh(
      new THREE.RingGeometry(0.011, 0.020, 20),
      new THREE.MeshBasicMaterial({ color: 0xffffff, side: THREE.DoubleSide, depthTest: false })
    );
    const retDot = new THREE.Mesh(
      new THREE.CircleGeometry(0.007, 14),
      new THREE.MeshBasicMaterial({ color: 0x38bdf8, side: THREE.DoubleSide, depthTest: false })
    );
    reticle.add(retRing);
    reticle.add(retDot);
    reticle.visible = false;
    reticle.renderOrder = 35;
    scene.add(reticle);

    const item = {
      index: i,
      controller: ctrl,
      grip,
      hand,
      rayLine,
      lineMat,
      reticle,
      inputSource: null,
      handedness: ''
    };

    ctrl.addEventListener('connected', (e) => {
      item.inputSource = e.data;
      item.handedness = e.data.handedness || '';
      // Colocar acceso rápido de muñeca en el mando/mano izquierda (compatible con Hand Tracking)
      if (item.handedness === 'left' && wristBtnMesh) {
        grip.add(wristBtnMesh);
        wristBtnMesh.position.set(0.0, 0.065, 0.03);
        wristBtnMesh.rotation.set(-0.65, 0.25, 0);
        wristBtnMesh.visible = true;
      }
    });

    ctrl.addEventListener('disconnected', () => {
      if (item.handedness === 'left' && wristBtnMesh && wristBtnMesh.parent === grip) {
        grip.remove(wristBtnMesh);
      }
      item.inputSource = null;
      item.handedness = '';
      item.reticle.visible = false;
      const gIdx = activeGrips.indexOf(item);
      if (gIdx !== -1) activeGrips.splice(gIdx, 1);
    });

    // Selección (gatillo índice o gesto de pinza en Hand Tracking)
    ctrl.addEventListener('selectstart', () => {
      _rayMatrix.identity().extractRotation(ctrl.matrixWorld);
      raycaster.ray.origin.setFromMatrixPosition(ctrl.matrixWorld);
      raycaster.ray.direction.set(0, 0, -1).applyMatrix4(_rayMatrix);

      // 1. Acceso rápido en muñeca izquierda (solo clicable por la otra mano)
      if (wristBtnMesh && wristBtnMesh.visible && item.handedness !== 'left') {
        const wristHits = raycaster.intersectObject(wristBtnMesh, false);
        if (wristHits.length > 0 && wristHits[0].distance < 2.2) {
          pulseHaptic(item.inputSource, 0.45, 30);
          onTogglePanel();
          return;
        }
      }

      // 2. Botones de la consola VR
      const btnHits = raycaster.intersectObjects(vrPanelButtons, false);
      if (btnHits.length > 0) {
        pulseHaptic(item.inputSource, 0.45, 32);
        onAction(btnHits[0].object.userData.vrBtnId);
        return;
      }

      // 3. Robot Guía (pulsar sobre el robot inicia o avanza el recorrido)
      if (robotHitMesh && state.robotVisible && !state.arMode && state.vrScaleMode === 'real') {
        const robotHits = raycaster.intersectObject(robotHitMesh, false);
        if (robotHits.length > 0) {
          pulseHaptic(item.inputSource, 0.42, 30);
          if (onRobotSelect) onRobotSelect();
          return;
        }
      }

      // 3b. Pantalla de Ultrasonidos UT interactiva (alternar Conforme / Falta de fusión)
      if (utScreenHit && !state.arMode && state.vrScaleMode === 'real') {
        const utHits = raycaster.intersectObject(utScreenHit, false);
        if (utHits.length > 0) {
          pulseHaptic(item.inputSource, 0.42, 30);
          if (onUtToggle) onUtToggle();
          return;
        }
      }

      // 4. Marcadores informativos 3D
      const infoHits = raycaster.intersectObjects(infoHitTargets, false);
      if (infoHits.length > 0) {
        pulseHaptic(item.inputSource, 0.40, 28);
        onInfoSelect(infoHits[0].object.userData.infoId);
        return;
      }

      state.pinnedInfoId = null;
    });

    // Agarre con gatillo lateral (Grip) para manipular la Maqueta
    ctrl.addEventListener('squeezestart', () => {
      if (state.vrScaleMode !== 'model') return;
      if (!activeGrips.includes(item)) {
        activeGrips.push(item);
      }
      pulseHaptic(item.inputSource, 0.35, 25);
      if (activeGrips.length === 1) {
        startSingleGrab(ctrl);
      } else if (activeGrips.length >= 2) {
        startTwoHandGrab();
      }
    });

    ctrl.addEventListener('squeezeend', () => {
      const idx = activeGrips.indexOf(item);
      if (idx !== -1) activeGrips.splice(idx, 1);
      if (activeGrips.length === 1 && state.vrScaleMode === 'model') {
        startSingleGrab(activeGrips[0].controller);
      }
    });

    xrControllers.push(item);
  }

  // =========================================================================
  // 7. ACTUALIZACIÓN POR FOTOGRAMA: LOCOMOCIÓN, GIRO, TELETRANSPORTE Y RAYOS
  // =========================================================================
  function updateXRLocomotion(dt) {
    const session = renderer.xr.getSession();
    if (!session) return;

    let moveX = 0;
    let moveY = 0;
    let turnX = 0;
    let tpAxisY = 0;
    let summonPressed = false;
    let rightItem = null;

    for (let i = 0; i < xrControllers.length; i++) {
      if (xrControllers[i].handedness === 'right') {
        rightItem = xrControllers[i];
      }
    }

    for (const source of session.inputSources) {
      if (!source.gamepad) continue;
      const axes = source.gamepad.axes;
      const buttons = source.gamepad.buttons;
      const axX = axes.length >= 4 ? axes[2] : (axes[0] || 0);
      const axY = axes.length >= 4 ? axes[3] : (axes[1] || 0);

      if (source.handedness === 'left') {
        moveX = axX;
        moveY = axY;
      } else if (source.handedness === 'right') {
        turnX = axX;
        tpAxisY = axY;
      }
      if (buttons.length > 5 && buttons[5].pressed) {
        summonPressed = true;
      }
    }

    // Invocar/guardar consola VR con botón B/Y
    if (summonPressed && summonBtnReady) {
      summonBtnReady = false;
      pulseAllHaptics(0.35, 25);
      onTogglePanel();
    } else if (!summonPressed) {
      summonBtnReady = true;
    }

    // Teletransporte parabólico con stick derecho hacia adelante (solo modo 1:1)
    if (state.vrScaleMode === 'real' && rightItem && tpAxisY < -0.55) {
      tpAiming = true;
      updateTeleportArc(rightItem.controller);
    } else if (tpAiming) {
      tpAiming = false;
      executeTeleport(rightItem?.inputSource);
    }

    // Giro por pasos 30° centrado en la posición REAL de la cabeza (sin balanceo)
    if (!tpAiming && Math.abs(turnX) > 0.65 && snapTurnReady) {
      snapTurnReady = false;
      camera.getWorldPosition(_headBefore);
      playerRig.rotation.y += (turnX > 0 ? -1 : 1) * THREE.MathUtils.degToRad(30);
      playerRig.updateMatrixWorld(true);
      camera.getWorldPosition(_headAfter);
      playerRig.position.x += _headBefore.x - _headAfter.x;
      playerRig.position.z += _headBefore.z - _headAfter.z;
      pulseHaptic(rightItem?.inputSource, 0.22, 18);
    } else if (Math.abs(turnX) < 0.25) {
      snapTurnReady = true;
    }

    // Locomoción suave con joystick izquierdo + colisiones + viñeta de confort
    const moveMag = Math.hypot(moveX, moveY);
    const isMoving = moveMag > 0.14;
    if (isMoving) {
      camera.getWorldDirection(_forward);
      _forward.y = 0;
      if (_forward.lengthSq() > 0.0001) _forward.normalize();
      _right.set(-_forward.z, 0, _forward.x);

      const speed = 2.25 * dt;
      const dx = (_forward.x * -moveY + _right.x * moveX) * speed;
      const dz = (_forward.z * -moveY + _right.z * moveX) * speed;

      camera.getWorldPosition(_headBefore);
      const nextHeadX = _headBefore.x + dx;
      const nextHeadZ = _headBefore.z + dz;

      // Deslizamiento separado por eje para resbalar suavemente junto a obstáculos
      if (!isBlockedByObstacle(nextHeadX, _headBefore.z, playerRig.position.y)) {
        playerRig.position.x += dx;
      }
      if (!isBlockedByObstacle(_headBefore.x, nextHeadZ, playerRig.position.y)) {
        playerRig.position.z += dz;
      }

      // Elevación suave al caminar por la rampa/pasarela interior
      camera.getWorldPosition(_headAfter);
      const targetY = computeTargetFloorHeight(_headAfter.x, _headAfter.z, playerRig.position.y);
      playerRig.position.y += (targetY - playerRig.position.y) * Math.min(1, dt * 14);
    }

    // Viñeta periférica de confort durante movimiento continuo
    const targetVig = isMoving ? 0.44 : 0.0;
    vignetteMat.opacity += (targetVig - vignetteMat.opacity) * Math.min(1, dt * 9);
    vignetteMesh.visible = vignetteMat.opacity > 0.015;

    // Manipulación directa de la Maqueta si se pulsa grip
    updateMaquetaGrab();
  }

  function updateXRInteraction() {
    xrHoveredInfoIds.clear();
    let hoveredBtnId = null;
    let hoveredWrist = false;

    for (let i = 0; i < xrControllers.length; i++) {
      const item = xrControllers[i];
      const ctrl = item.controller;

      _rayMatrix.identity().extractRotation(ctrl.matrixWorld);
      raycaster.ray.origin.setFromMatrixPosition(ctrl.matrixWorld);
      raycaster.ray.direction.set(0, 0, -1).applyMatrix4(_rayMatrix);

      let closestHit = null;
      let hitType = '';

      // 1. Comprobar botón de muñeca (con la mano contraria)
      if (wristBtnMesh && wristBtnMesh.visible && item.handedness !== 'left') {
        const wHits = raycaster.intersectObject(wristBtnMesh, false);
        if (wHits.length > 0 && wHits[0].distance < 2.2) {
          closestHit = wHits[0];
          hitType = 'wrist';
          hoveredWrist = true;
        }
      }

      // 2. Comprobar botones de la consola VR
      const btnHits = raycaster.intersectObjects(vrPanelButtons, false);
      if (btnHits.length > 0 && (!closestHit || btnHits[0].distance < closestHit.distance)) {
        closestHit = btnHits[0];
        hitType = 'button';
        hoveredBtnId = btnHits[0].object.userData.vrBtnId;
      }

      // 3. Comprobar Robot Guía y pantalla UT
      if (robotHitMesh && state.robotVisible && !state.arMode && state.vrScaleMode === 'real') {
        const rHits = raycaster.intersectObject(robotHitMesh, false);
        if (rHits.length > 0 && (!closestHit || rHits[0].distance < closestHit.distance)) {
          closestHit = rHits[0];
          hitType = 'button';
        }
      }
      if (utScreenHit && !state.arMode && state.vrScaleMode === 'real') {
        const uHits = raycaster.intersectObject(utScreenHit, false);
        if (uHits.length > 0 && (!closestHit || uHits[0].distance < closestHit.distance)) {
          closestHit = uHits[0];
          hitType = 'button';
        }
      }

      // 4. Comprobar marcadores informativos
      const infoHits = raycaster.intersectObjects(infoHitTargets, false);
      if (infoHits.length > 0 && (!closestHit || infoHits[0].distance < closestHit.distance)) {
        closestHit = infoHits[0];
        hitType = 'info';
        xrHoveredInfoIds.add(infoHits[0].object.userData.infoId);
      }

      if (closestHit) {
        item.rayLine.scale.z = closestHit.distance;
        item.lineMat.opacity = 0.92;
        item.lineMat.color.setHex(hitType === 'button' || hitType === 'wrist' ? 0x34d399 : 0x38bdf8);
        item.reticle.visible = true;
        item.reticle.position.copy(closestHit.point);
        item.reticle.lookAt(camera.getWorldPosition(_tmpPos));
      } else {
        item.rayLine.scale.z = tpAiming && item.handedness === 'right' ? 0.01 : 3.2;
        item.lineMat.opacity = 0.42;
        item.lineMat.color.setHex(0x38bdf8);
        item.reticle.visible = false;
      }
    }

    // Hover visual + tick háptico sutil al cambiar de botón o marcador
    if (onHoverButton && onHoverButton(hoveredBtnId) && hoveredBtnId) {
      pulseAllHaptics(0.16, 15);
    }
    if (onHoverWrist) {
      onHoverWrist(hoveredWrist);
    }

    const infoKey = xrHoveredInfoIds.size > 0 ? Array.from(xrHoveredInfoIds).join(',') : '';
    if (infoKey !== lastHoveredInfoKey) {
      lastHoveredInfoKey = infoKey;
      if (infoKey) pulseAllHaptics(0.14, 14);
    }
  }

  async function launchXRSession(mode) {
    if (!navigator.xr) {
      onToast('Abre este enlace en el navegador de Meta Quest 3 para entrar en VR o Realidad Mixta');
      return;
    }
    try {
      const session = await navigator.xr.requestSession(mode, {
        optionalFeatures: ['local-floor', 'bounded-floor', 'hand-tracking']
      });

      if (typeof session.updateTargetFrameRate === 'function' && session.supportedFrameRates) {
        const rates = Array.from(session.supportedFrameRates);
        const preferred = rates.includes(90) ? 90 : (rates.includes(72) ? 72 : null);
        if (preferred) {
          session.updateTargetFrameRate(preferred).catch(() => {});
        }
      }

      if (typeof renderer.xr.setFoveation === 'function') {
        renderer.xr.setFoveation(1.0);
      }

      await renderer.xr.setSession(session);
      if (mode === 'immersive-ar') {
        playerRig.position.set(0, 0, 0);
        playerRig.rotation.y = 0;
        if (onARSessionStart) onARSessionStart();
      } else {
        playerRig.position.set(0.4, 0, 6.9);
        playerRig.rotation.y = 0;
        onSessionStart();
      }

      session.addEventListener('end', () => {
        tpAiming = false;
        tpArcLine.visible = false;
        tpMarkerGroup.visible = false;
        vignetteMesh.visible = false;
        vignetteMat.opacity = 0;
        activeGrips.length = 0;
        for (let i = 0; i < xrControllers.length; i++) {
          xrControllers[i].reticle.visible = false;
        }
        onSessionEnd();
      });
    } catch (err) {
      onToast(
        mode === 'immersive-ar'
          ? 'Realidad Mixta disponible en Meta Quest 3 (Passthrough WebXR)'
          : 'No se pudo iniciar la sesión WebXR en este dispositivo'
      );
    }
  }

  return {
    xrHoveredInfoIds,
    updateXRLocomotion,
    updateXRInteraction,
    pulseAllHaptics,
    startVRSession: () => launchXRSession('immersive-vr'),
    startARSession: () => launchXRSession('immersive-ar')
  };
}
