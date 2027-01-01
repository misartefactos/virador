import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { HALL, SHELL, createInitialState } from './config.js';
import { createMaterials } from './materials.js';
import { buildIndustrialHall } from './scene/hall.js';
import { buildViradorMachine } from './scene/virador.js';
import { buildInfoPoints } from './scene/infoPoints.js';
import { createGuideRobot } from './scene/guideRobot.js';
import { createVRPanel } from './xr/vrPanel.js';
import { createXRManager } from './xr/session.js';
import { createAudioEngine } from './audio.js';
import { createDesktopControls } from './controls/desktop.js';
import { createHUDController } from './ui/hud.js';

function init() {
  const state = createInitialState();
  const safetyBeaconMats = [];

  // =========================================================================
  // 1. ESCENA, CÁMARA, RENDERIZADOR PBR + IBL (META QUEST 3)
  // =========================================================================
  const container = document.getElementById('canvas-container');
  const scene = new THREE.Scene();
  const bgNormalColor = new THREE.Color(0xcbd5e1);
  const bgFocusColor = new THREE.Color(0x334155);
  const normalFog = new THREE.Fog(0xcbd5e1, 34, 72);
  scene.background = bgNormalColor.clone();
  scene.fog = normalFog;

  const camera = new THREE.PerspectiveCamera(58, window.innerWidth / window.innerHeight, 0.08, 120);
  const playerRig = new THREE.Group();
  playerRig.position.set(0.4, 0, 6.9);
  playerRig.add(camera);
  scene.add(playerRig);

  const renderer = new THREE.WebGLRenderer({
    antialias: true,
    alpha: true,
    powerPreference: 'high-performance'
  });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.setSize(window.innerWidth, window.innerHeight);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;

  // Sombras optimizadas: PCFShadowMap 1024×1024 ajustado al área activa del virador
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  renderer.xr.enabled = true;
  container.appendChild(renderer.domElement);

  // Entorno PBR procedural ligero (reflejos metálicos reales en acero S355 y biseles doble U)
  const pmremGenerator = new THREE.PMREMGenerator(renderer);
  const roomEnv = new RoomEnvironment();
  const envRT = pmremGenerator.fromScene(roomEnv, 0.04);
  scene.environment = envRT.texture;
  scene.environmentIntensity = 0.65;
  roomEnv.dispose();
  pmremGenerator.dispose();

  // Iluminación industrial balanceada con el mapa de entorno IBL
  const hemiLight = new THREE.HemisphereLight(0xf8fafc, 0x64748b, 1.15);
  hemiLight.position.set(0, HALL.height, 0);
  scene.add(hemiLight);

  const dirLight = new THREE.DirectionalLight(0xfffbeb, 2.1);
  dirLight.position.set(9, 13, 10);
  dirLight.castShadow = true;
  dirLight.shadow.mapSize.width = 1024;
  dirLight.shadow.mapSize.height = 1024;
  dirLight.shadow.camera.near = 2;
  dirLight.shadow.camera.far = 34;
  dirLight.shadow.camera.left = -7.5;
  dirLight.shadow.camera.right = 7.5;
  dirLight.shadow.camera.top = 7.5;
  dirLight.shadow.camera.bottom = -7.5;
  dirLight.shadow.bias = -0.0005;
  scene.add(dirLight);

  const fillLight = new THREE.DirectionalLight(0xe0f2fe, 0.55);
  fillLight.position.set(-14, 9, -10);
  scene.add(fillLight);

  // =========================================================================
  // 2. CONSTRUCCIÓN MODULAR DE NAVE, VIRADOR, MARCADORES Y ROBOT GUÍA
  // =========================================================================
  const materials = createMaterials();
  const hall = buildIndustrialHall(scene, materials, safetyBeaconMats);
  const virador = buildViradorMachine(scene, materials, safetyBeaconMats);
  const info = buildInfoPoints(scene, {
    machineRoot: virador.machineRoot,
    virolaGroup: virador.virolaGroup,
    boomY: virador.boomY,
    colZ: virador.colZ
  });

  // =========================================================================
  // 3. PANEL VR, AUDIO ESPACIAL, ROBOT GUÍA, CONTROLES, HUD Y WEBXR / AR
  // =========================================================================
  const vrPanel = createVRPanel({
    scene,
    camera,
    pedestalPanelAnchor: hall.pedestalPanelAnchor,
    state
  });

  const audioEngine = createAudioEngine(state, camera, {
    sawHead: virador.sawHeadAnchor,
    driveMotor: virador.driveMotorAnchor,
    crane: hall.craneGroup
  });

  const raycaster = new THREE.Raycaster();
  let hud = null;
  let xr = null;

  const guideRobot = createGuideRobot({
    scene,
    camera,
    state,
    onStopReached: (stop) => {
      state.pinnedInfoId = stop.pinId || null;
      if (!renderer.xr.isPresenting && hud && stop.desktopPreset && !state.robotStatic) {
        hud.setCameraPreset(stop.desktopPreset, true);
      }
      if (hud) {
        if (renderer.xr.isPresenting) {
          hud.showToast(`🤖 ${stop.title}`, 3200);
        }
        hud.syncHUD();
      }
    }
  });

  function toggleUtDemo() {
    state.utDefectMode = !state.utDefectMode;
    hall.utDisplay.redraw(state.utDefectMode);
    audioEngine.playCue(state.utDefectMode ? 'error' : 'success');
    if (hud) {
      hud.showToast(
        state.utDefectMode
          ? '⚠ Osciloscopio UT: ejemplo de FALTA DE FUSIÓN superando la curva DAC'
          : '✅ Osciloscopio UT: unión CONFORME (sin defectos relevantes bajo curva DAC)',
        3800
      );
    }
  }

  const desktop = createDesktopControls({
    renderer,
    camera,
    playerRig,
    raycaster,
    infoHitTargets: info.infoHitTargets,
    robotHitMesh: guideRobot.hitMesh,
    utScreenHit: hall.utScreenHit,
    state,
    onInfoSelect: (id) => hud.handleInfoSelection(id),
    onRobotSelect: () => hud.executeAction('robot_tour'),
    onUtToggle: toggleUtDemo
  });

  hud = createHUDController({
    renderer,
    playerRig,
    machineRoot: virador.machineRoot,
    state,
    orbit: desktop.orbit,
    updateDesktopCamera: desktop.updateDesktopCamera,
    redrawVRPanel: vrPanel.redrawVRPanel,
    showVRToast: vrPanel.showVRToast,
    pulseHaptics: (intensity, ms) => xr && xr.pulseAllHaptics(intensity, ms),
    audioEngine,
    guideRobot,
    onPowerDisplaySync: (running, speedMode) => virador.updatePowerDisplay(running, speedMode)
  });

  function enterPassthroughAR() {
    state.arMode = true;
    state.vrScaleMode = 'model';
    guideRobot.stopTour();
    hall.hallGroup.visible = false;
    scene.background = null;
    scene.fog = null;
    renderer.setClearAlpha(0);

    // Colocamos la maqueta del virador a altura de mesa frente al visitante
    virador.machineRoot.scale.setScalar(0.22);
    virador.machineRoot.position.set(0, 0.98, -0.95);
    virador.machineRoot.rotation.set(0, 0, 0);

    // Consola VR flotando a la derecha de la maqueta
    vrPanel.summonPanelAt(
      new THREE.Vector3(0.95, 1.25, -1.05),
      new THREE.Vector3(0, 1.25, 0)
    );
    hud.hideAllDesktopUIForVR();
    hud.syncHUD();
    vrPanel.showVRToast('🪟 Realidad Mixta activa · Usa Grip para mover, rotar o escalar la maqueta', 5000);
  }

  function restoreFullHallAfterXR() {
    if (state.arMode) {
      state.arMode = false;
      state.vrScaleMode = 'real';
      hall.hallGroup.visible = true;
      scene.background = bgNormalColor.clone();
      scene.fog = normalFog;
      renderer.setClearAlpha(1);
      virador.machineRoot.scale.setScalar(1.0);
      virador.machineRoot.position.set(0, 0, 0);
      virador.machineRoot.rotation.set(0, 0, 0);
      vrPanel.dockPanelToPedestal();
    }
    hud.showDesktopHUD();
    hud.syncHUD();
    desktop.updateDesktopCamera();
  }

  xr = createXRManager({
    scene,
    renderer,
    camera,
    playerRig,
    machineRoot: virador.machineRoot,
    raycaster,
    vrPanelButtons: vrPanel.vrPanelButtons,
    wristBtnMesh: vrPanel.wristBtnMesh,
    robotHitMesh: guideRobot.hitMesh,
    utScreenHit: hall.utScreenHit,
    infoHitTargets: info.infoHitTargets,
    state,
    onAction: (actionId) => hud.executeAction(actionId),
    onInfoSelect: (id) => hud.handleInfoSelection(id),
    onRobotSelect: () => hud.executeAction('robot_tour'),
    onUtToggle: toggleUtDemo,
    onTogglePanel: () => vrPanel.toggleSummonVRPanel(),
    onHoverButton: (btnId) => vrPanel.setHoveredButton(btnId),
    onHoverWrist: (hovered) => vrPanel.setWristHovered(hovered),
    onSessionStart: () => {
      hud.hideAllDesktopUIForVR();
      vrPanel.showVRToast('Stick izq: caminar · Stick der: teletransporte/giro · Pulsa 🤖 para visita guiada', 5200);
    },
    onARSessionStart: enterPassthroughAR,
    onSessionEnd: restoreFullHallAfterXR,
    onToast: (msg, ms) => hud.showToast(msg, ms)
  });

  hud.bindEvents(xr.startVRSession, xr.startARSession);
  hud.syncHUD();

  window.addEventListener('resize', () => {
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(window.innerWidth, window.innerHeight);
  });

  // =========================================================================
  // 4. BUCLE DE ANIMACIÓN PRINCIPAL (CERO ASIGNACIONES / CERO DOM QUERIES)
  // =========================================================================
  const clock = new THREE.Clock();
  const _headWorldPos = new THREE.Vector3();
  let elapsedTotal = 0;
  let wasInHazard = false;

  window.__VIRADOR_STATS__ = {
    threeVersion: THREE.REVISION,
    hallMerge: hall.mergeStats,
    getRenderInfo: () => ({
      calls: renderer.info.render.calls,
      triangles: renderer.info.render.triangles,
      geometries: renderer.info.memory.geometries,
      textures: renderer.info.memory.textures
    })
  };

  renderer.setAnimationLoop(() => {
    const dt = Math.min(clock.getDelta(), 0.05);
    elapsedTotal += dt;

    const isXR = renderer.xr.isPresenting;

    if (!isXR) {
      desktop.updateDesktopFrame(dt);
    } else {
      xr.updateXRLocomotion(dt);
      xr.updateXRInteraction();
    }

    // Sentido visual de flechas por fricción
    virador.virolaTurnArrow.scale.x = state.direction > 0 ? 1 : -1;
    virador.rollerTurnArrow.scale.x = state.direction > 0 ? -1 : 1;

    // Giro suave del rotor de la maqueta eólica
    if (hall.turbineRotor && !state.arMode) {
      hall.turbineRotor.rotation.z -= 0.55 * dt;
    }

    // Cinemática sincronizada y avance sin asignaciones del cordón SAW
    if (state.running) {
      const omegaVirola = (state.speedMode === 'normal' ? 0.36 : 0.14) * state.direction;
      const omegaRoller = -omegaVirola * (SHELL.radius / SHELL.rollerRadius);

      state.virolaAngle += omegaVirola * dt;
      virador.virolaGroup.rotation.x = state.virolaAngle;

      for (let i = 0; i < virador.rollerMeshes.length; i++) {
        virador.rollerMeshes[i].rotation.x += omegaRoller * dt;
      }

      state.weldProgress = (state.weldProgress + Math.abs(omegaVirola) * dt / (Math.PI * 2)) % 1.0;
      virador.updateWeldBeadProgress(state.weldProgress);

      const flicker = 0.85 + Math.sin(elapsedTotal * 28) * 0.15;
      virador.arcLight.intensity = 5.8 * flicker;
      virador.arcGlowMat.opacity = 0.78 * flicker;
      virador.arcGlowMesh.scale.setScalar(0.92 + 0.12 * flicker);

      virador.hotBeadMesh.rotation.x = state.direction > 0 ? (-Math.PI / 2 - 0.30) : (-Math.PI / 2 + 0.02);
      virador.hotBeadMat.opacity = 0.65 + 0.25 * flicker;
      virador.slagCrustMesh.visible = true;
      virador.slagCrustMesh.rotation.x = state.direction > 0 ? (-Math.PI / 2 - 0.64) : (-Math.PI / 2 + 0.30);
    } else {
      virador.arcLight.intensity = 0.0;
      virador.arcGlowMat.opacity = 0.0;
      virador.hotBeadMat.opacity = Math.max(0, virador.hotBeadMat.opacity - dt * 0.8);
      virador.slagCrustMesh.visible = false;
    }

    // Pulso en la unión V1-V2 de la maqueta sincronizado con el virador
    materials.modelActiveSeam.emissiveIntensity = state.running
      ? (0.55 + 0.55 * Math.abs(Math.sin(elapsedTotal * 3.8)))
      : 0.25;

    // Balizas de seguridad
    const beaconOn = state.running ? (0.25 + 0.75 * Math.abs(Math.sin(elapsedTotal * 4.5))) : 0.05;
    for (let i = 0; i < safetyBeaconMats.length; i++) {
      safetyBeaconMats[i].emissiveIntensity = beaconOn;
    }

    // Desplazamiento lento del puente grúa 50 t + aviso acústico espacial
    if (!state.arMode) {
      const craneZ = -10.5 + Math.sin(elapsedTotal * 0.22) * 5.8;
      hall.craneGroup.position.z = craneZ;
      hall.craneHazardRing.position.set(3.4, 0.022, craneZ);
      hall.craneHazardMat.opacity = 0.26 + 0.24 * Math.abs(Math.sin(elapsedTotal * 4.2));
      audioEngine.updateSpatialCues(dt);
    }

    // Sensor de concienciación PRL usando la posición REAL de la cabeza en VR
    camera.getWorldPosition(_headWorldPos);
    const prlPos = _headWorldPos;
    const distToCraneLoad = Math.hypot(
      prlPos.x - hall.craneHazardRing.position.x,
      prlPos.z - hall.craneHazardRing.position.z
    );
    const onSafeRamp = (Math.abs(prlPos.z) < 0.85 && prlPos.x >= -2.4 && prlPos.x <= 7.2);
    const inViradorHazard = (
      !state.arMode &&
      state.running &&
      state.vrScaleMode === 'real' &&
      !onSafeRamp &&
      Math.abs(prlPos.x) < 4.9 &&
      Math.abs(prlPos.z) < 3.4
    );
    const inCraneHazard = (!state.arMode && distToCraneLoad < 2.35 && prlPos.y < 3.8);
    const isInHazard = inCraneHazard || inViradorHazard;

    if (isInHazard) {
      const mode = inCraneHazard ? 'crane' : 'virador';
      const desktopMsg = inCraneHazard
        ? '⚠ RIESGO PRL: Has salido del pasillo seguro · ¡Nunca permanezcas bajo carga suspendida!'
        : '⚠ RIESGO PRL: Perímetro de atrapamiento del virador en rotación · Regresa al pasillo amarillo';
      const vrSub = inCraneHazard
        ? '¡Nunca permanezcas bajo la virola suspendida del puente grúa!'
        : 'Regresa al pasillo peatonal amarillo fuera del perímetro del virador';

      if (isXR) {
        vrPanel.setVRPrlWarning(true, mode, vrSub);
        hud.setDesktopPrlBanner(false);
        if (!wasInHazard) {
          xr.pulseAllHaptics(0.75, 110);
          audioEngine.playCue('prl');
        }
      } else {
        vrPanel.setVRPrlWarning(false);
        hud.setDesktopPrlBanner(true, desktopMsg);
      }
    } else {
      vrPanel.setVRPrlWarning(false);
      hud.setDesktopPrlBanner(false);
    }
    wasInHazard = isInHazard;

    // Robot Guía + avisos 3D VR
    guideRobot.update(dt, elapsedTotal);
    vrPanel.updateVRHUD(dt, isXR);

    // Marcadores informativos + vista corte SAW bajo el fundente al abrir marcador 2
    const { anyCardOpen, dimVisible, supportAngleVisible, sawCutawayActive } = info.updateInfoPoints(
      dt,
      state,
      xr.xrHoveredInfoIds,
      camera
    );
    virador.dimGroup.visible = dimVisible;
    virador.supportAngleGroup.visible = supportAngleVisible;
    virador.updateSawParticles(elapsedTotal, state.running, sawCutawayActive, dt);

    // Modo Enfoque: transición suave de iluminación y ambiente (solo en modo nave completa)
    if (!state.arMode) {
      const focusActive = state.focusMode;
      const targetHemi = focusActive ? (anyCardOpen ? 0.35 : 0.52) : 1.15;
      const targetDir = focusActive ? (anyCardOpen ? 0.72 : 1.05) : 2.10;
      const targetFill = focusActive ? 0.14 : 0.55;
      const targetEnv = focusActive ? 0.25 : 0.65;
      const lerpFactor = Math.min(1, dt * 6);
      hemiLight.intensity += (targetHemi - hemiLight.intensity) * lerpFactor;
      dirLight.intensity += (targetDir - dirLight.intensity) * lerpFactor;
      fillLight.intensity += (targetFill - fillLight.intensity) * lerpFactor;
      scene.environmentIntensity += (targetEnv - scene.environmentIntensity) * lerpFactor;
      if (scene.background) {
        scene.background.lerp(focusActive ? bgFocusColor : bgNormalColor, lerpFactor);
        if (scene.fog) scene.fog.color.copy(scene.background);
      }
    }

    renderer.render(scene, camera);
  });
}

try {
  init();
} catch (err) {
  console.error('Error al inicializar el simulador 3D:', err);
}
