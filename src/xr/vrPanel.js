import * as THREE from 'three';
import { QUIZ_TASKS } from '../config.js';
import { drawRoundRect } from '../textures.js';

const FONT_STACK = "'Segoe UI', system-ui, -apple-system, Roboto, sans-serif";

export function createVRPanel({ scene, camera, pedestalPanelAnchor, state }) {
  const vrPanelGroup = new THREE.Group();
  const vrPanelButtons = [];
  let hoveredBtnId = null;

  // =========================================================================
  // 1. CONSOLA FLOTANTE 3D CON HOVER REAL + CONTROLES DEL ROBOT GUÍA
  // =========================================================================
  const vrPanelCanvas = document.createElement('canvas');
  vrPanelCanvas.width = 768;
  vrPanelCanvas.height = 576;
  const vrPanelCtx = vrPanelCanvas.getContext('2d');
  const vrPanelTex = new THREE.CanvasTexture(vrPanelCanvas);
  vrPanelTex.colorSpace = THREE.SRGBColorSpace;
  vrPanelTex.anisotropy = 4;

  const panelW = 1.12;
  const panelH = panelW * (576 / 768);
  const mesh = new THREE.Mesh(
    new THREE.PlaneGeometry(panelW, panelH),
    new THREE.MeshBasicMaterial({ map: vrPanelTex, transparent: true, toneMapped: false })
  );
  vrPanelGroup.add(mesh);

  const specs = [
    // Fila 0: Operación del virador
    { id: 'run', col: 0, row: 0, colsInRow: 4 },
    { id: 'dir', col: 1, row: 0, colsInRow: 4 },
    { id: 'speed', col: 2, row: 0, colsInRow: 4 },
    { id: 'guide', col: 3, row: 0, colsInRow: 4 },
    // Fila 1: Modos y audio
    { id: 'scale', col: 0, row: 1, colsInRow: 5 },
    { id: 'focus', col: 1, row: 1, colsInRow: 5 },
    { id: 'quiz',  col: 2, row: 1, colsInRow: 5 },
    { id: 'sound', col: 3, row: 1, colsInRow: 5 },
    { id: 'reset', col: 4, row: 1, colsInRow: 5 },
    // Fila 2: Robot Guía (Paseo, Estático, Voz, Ocultar)
    { id: 'robot_tour', col: 0, row: 2, colsInRow: 4 },
    { id: 'robot_static', col: 1, row: 2, colsInRow: 4 },
    { id: 'robot_mute', col: 2, row: 2, colsInRow: 4 },
    { id: 'robot_hide', col: 3, row: 2, colsInRow: 4 },
    // Fila 3: Teletransporte rápido
    { id: 'tp_home', col: 0, row: 3, colsInRow: 5 },
    { id: 'tp_inside', col: 1, row: 3, colsInRow: 5 },
    { id: 'tp_storage', col: 2, row: 3, colsInRow: 5 },
    { id: 'tp_model', col: 3, row: 3, colsInRow: 5 },
    { id: 'tp_exit', col: 4, row: 3, colsInRow: 5 }
  ];

  const rowTops = [74, 194, 322, 444];
  const rowHeights = [104, 104, 104, 102];
  const hitMat = new THREE.MeshBasicMaterial({ visible: false });

  specs.forEach((s) => {
    const isFive = s.colsInRow === 5;
    const btnW = isFive ? 136 : 168;
    const stepX = isFive ? 148 : 184;
    const startX = isFive ? 20 : 24;
    const cx = startX + s.col * stepX + btnW / 2;
    const cy = rowTops[s.row] + rowHeights[s.row] / 2;

    const bx = ((cx / 768) - 0.5) * panelW;
    const by = (0.5 - (cy / 576)) * panelH;
    const cellW = (btnW / 768) * panelW;
    const cellH = (rowHeights[s.row] / 576) * panelH;

    const hit = new THREE.Mesh(new THREE.PlaneGeometry(cellW, cellH), hitMat);
    hit.position.set(bx, by, 0.012);
    hit.userData.vrBtnId = s.id;
    vrPanelGroup.add(hit);
    vrPanelButtons.push(hit);
  });

  pedestalPanelAnchor.add(vrPanelGroup);

  function redrawVRPanel() {
    const ctx = vrPanelCtx;
    ctx.clearRect(0, 0, 768, 576);

    ctx.fillStyle = 'rgba(15, 23, 42, 0.96)';
    drawRoundRect(ctx, 8, 8, 752, 560, 24);
    ctx.fill();
    ctx.lineWidth = 5;
    ctx.strokeStyle = '#38bdf8';
    ctx.stroke();

    ctx.fillStyle = '#f8fafc';
    ctx.font = `800 20px ${FONT_STACK}`;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    if (state.quizActive) {
      ctx.fillStyle = '#34d399';
      const headerTxt = state.quizCompleted
        ? '🏆 ¡RETO COMPLETADO (5/5)! Pulsa RETO para reiniciar'
        : `🎯 RETO ${state.quizIndex + 1}/${QUIZ_TASKS.length}: ${QUIZ_TASKS[state.quizIndex].prompt}`;
      ctx.fillText(headerTxt, 24, 42);
    } else if (state.arMode) {
      ctx.fillStyle = '#6ee7b7';
      ctx.fillText('🪟 REALIDAD MIXTA · Usa Grip para mover, rotar y escalar la maqueta', 24, 42);
    } else {
      ctx.fillText('CONSOLA VR · B/Y o muñeca izq. para mover · Stick der. teletransporte', 24, 42);
    }

    const labels = {
      run: { txt: state.running ? '⏸ PARAR' : '▶ MARCHA', bg: state.running ? '#10b981' : '#334155', fg: state.running ? '#020617' : '#f8fafc' },
      dir: { txt: state.direction > 0 ? '↻ HORARIO' : '↺ ANTIHOR.', bg: '#1e293b', fg: '#f8fafc' },
      speed: { txt: state.speedMode === 'normal' ? '⚡ NORMAL' : '🐢 LENTA', bg: '#1e293b', fg: '#f8fafc' },
      guide: { txt: state.guideStep === 0 ? 'GUÍA: LIBRE' : `PASO ${state.guideStep}/7`, bg: state.guideStep > 0 ? '#f59e0b' : '#1e293b', fg: state.guideStep > 0 ? '#020617' : '#fde68a' },
      scale: { txt: state.vrScaleMode === 'real' ? '📐 1:1 REAL' : '🧊 MAQUETA', bg: '#0284c7', fg: '#ffffff' },
      focus: { txt: state.focusMode ? 'ENFOQUE ON' : 'ENFOQUE OFF', bg: state.focusMode ? '#6366f1' : '#1e293b', fg: '#f8fafc' },
      quiz:  { txt: state.quizActive ? '🎯 RETO ON' : '🎯 RETO', bg: state.quizActive ? '#10b981' : '#1e293b', fg: state.quizActive ? '#020617' : '#6ee7b7' },
      sound: { txt: state.soundEnabled ? '🔊 AUDIO' : '🔇 SILENCIO', bg: '#1e293b', fg: '#cbd5e1' },
      reset: { txt: '⟲ CENTRAR', bg: '#334155', fg: '#ffffff' },
      robot_tour: { txt: state.robotTourActive ? `🤖 SIG. (${state.robotStopIndex + 1}/8)` : '🤖 TOUR GUÍA', bg: state.robotTourActive ? '#0ea5e9' : '#0f2942', fg: state.robotTourActive ? '#020617' : '#7dd3fc' },
      robot_static: { txt: state.robotStatic ? '📍 ESTÁTICO' : '🛸 MÓVIL', bg: state.robotStatic ? '#f59e0b' : '#1e293b', fg: state.robotStatic ? '#020617' : '#f8fafc' },
      robot_mute: { txt: state.robotMuted ? '🔇 VOZ OFF' : '🗣️ VOZ ON', bg: '#1e293b', fg: state.robotMuted ? '#94a3b8' : '#a7f3d0' },
      robot_hide: { txt: state.robotVisible ? '👁️ OCULTAR' : '👁️ MOSTRAR', bg: '#1e293b', fg: state.robotVisible ? '#f8fafc' : '#94a3b8' },
      tp_home: { txt: '📍 VIRADOR', bg: '#0f172a', fg: '#38bdf8' },
      tp_inside: { txt: '🚶 INTERIOR', bg: '#0f172a', fg: '#fcd34d' },
      tp_storage: { txt: '📦 ACOPIO', bg: '#0f172a', fg: '#7dd3fc' },
      tp_model: { txt: '🌬️ MAQUETA', bg: '#0f172a', fg: '#34d399' },
      tp_exit: { txt: '🚪 SALIDA', bg: '#0f172a', fg: '#4ade80' }
    };

    const order = [
      ['run', 'dir', 'speed', 'guide'],
      ['scale', 'focus', 'quiz', 'sound', 'reset'],
      ['robot_tour', 'robot_static', 'robot_mute', 'robot_hide'],
      ['tp_home', 'tp_inside', 'tp_storage', 'tp_model', 'tp_exit']
    ];

    order.forEach((rowArr, r) => {
      const isFive = rowArr.length === 5;
      const btnW = isFive ? 136 : 168;
      const stepX = isFive ? 148 : 184;
      const startX = isFive ? 20 : 24;
      rowArr.forEach((key, c) => {
        const item = labels[key];
        const isHovered = (hoveredBtnId === key);
        const x = startX + c * stepX;
        const y = rowTops[r];
        const h = rowHeights[r];

        ctx.fillStyle = item.bg;
        drawRoundRect(ctx, x, y, btnW, h, 18);
        ctx.fill();

        if (isHovered) {
          ctx.fillStyle = 'rgba(255, 255, 255, 0.16)';
          drawRoundRect(ctx, x, y, btnW, h, 18);
          ctx.fill();
        }

        ctx.lineWidth = isHovered ? 6 : 3;
        ctx.strokeStyle = isHovered
          ? '#ffffff'
          : (r === 2 ? 'rgba(56,189,248,0.65)' : (r === 3 ? 'rgba(56,189,248,0.45)' : 'rgba(148,163,184,0.35)'));
        ctx.stroke();

        ctx.fillStyle = item.fg;
        ctx.font = isFive ? `800 18px ${FONT_STACK}` : `800 20px ${FONT_STACK}`;
        ctx.textAlign = 'center';
        ctx.fillText(item.txt, x + btnW / 2, y + h / 2 + 2);
      });
    });

    vrPanelTex.needsUpdate = true;
  }

  function setHoveredButton(btnId) {
    if (hoveredBtnId === btnId) return false;
    hoveredBtnId = btnId;
    redrawVRPanel();
    return true;
  }

  redrawVRPanel();

  const _camPos = new THREE.Vector3();
  const _camDir = new THREE.Vector3();

  function summonPanelAt(pos, lookTarget) {
    state.vrPanelSummoned = true;
    scene.add(vrPanelGroup);
    vrPanelGroup.position.copy(pos);
    vrPanelGroup.lookAt(lookTarget);
  }

  function dockPanelToPedestal() {
    state.vrPanelSummoned = false;
    pedestalPanelAnchor.add(vrPanelGroup);
    vrPanelGroup.position.set(0, 0, 0);
    vrPanelGroup.rotation.set(0, 0, 0);
  }

  function toggleSummonVRPanel() {
    if (!state.vrPanelSummoned) {
      camera.getWorldPosition(_camPos);
      camera.getWorldDirection(_camDir);
      _camDir.y = 0;
      if (_camDir.lengthSq() < 0.001) _camDir.set(0, 0, -1);
      _camDir.normalize();
      const targetPos = _camPos.clone().addScaledVector(_camDir, 1.32);
      targetPos.y = Math.max(1.12, _camPos.y - 0.18);
      summonPanelAt(targetPos, new THREE.Vector3(_camPos.x, targetPos.y, _camPos.z));
    } else if (!state.arMode) {
      dockPanelToPedestal();
    }
  }

  // =========================================================================
  // 2. BOTÓN DE ACCESO RÁPIDO EN MUÑECA IZQUIERDA (MANDOS + HAND TRACKING)
  // =========================================================================
  const wristCanvas = document.createElement('canvas');
  wristCanvas.width = 256;
  wristCanvas.height = 96;
  const wristCtx = wristCanvas.getContext('2d');
  const wristTex = new THREE.CanvasTexture(wristCanvas);
  wristTex.colorSpace = THREE.SRGBColorSpace;

  function drawWristBadge(hovered) {
    wristCtx.clearRect(0, 0, 256, 96);
    wristCtx.fillStyle = hovered ? 'rgba(14, 165, 233, 0.96)' : 'rgba(15, 23, 42, 0.92)';
    drawRoundRect(wristCtx, 6, 6, 244, 84, 24);
    wristCtx.fill();
    wristCtx.lineWidth = 5;
    wristCtx.strokeStyle = hovered ? '#ffffff' : '#38bdf8';
    wristCtx.stroke();
    wristCtx.fillStyle = hovered ? '#020617' : '#f8fafc';
    wristCtx.font = `900 30px ${FONT_STACK}`;
    wristCtx.textAlign = 'center';
    wristCtx.textBaseline = 'middle';
    wristCtx.fillText('⚙ PANEL VR', 128, 49);
    wristTex.needsUpdate = true;
  }
  drawWristBadge(false);

  const wristBtnMesh = new THREE.Mesh(
    new THREE.PlaneGeometry(0.115, 0.044),
    new THREE.MeshBasicMaterial({ map: wristTex, transparent: true, side: THREE.DoubleSide, toneMapped: false })
  );
  wristBtnMesh.userData.vrWristToggle = true;
  let wristHovered = false;
  function setWristHovered(isHov) {
    if (wristHovered === isHov) return;
    wristHovered = isHov;
    drawWristBadge(isHov);
  }

  // =========================================================================
  // 3. AVISOS TOAST 3D EN VR CON SEGUIMIENTO SUAVE (LAZY-FOLLOW)
  // =========================================================================
  const toastCanvas = document.createElement('canvas');
  toastCanvas.width = 768;
  toastCanvas.height = 140;
  const toastCtx = toastCanvas.getContext('2d');
  const toastTex = new THREE.CanvasTexture(toastCanvas);
  toastTex.colorSpace = THREE.SRGBColorSpace;

  const vrToastMesh = new THREE.Mesh(
    new THREE.PlaneGeometry(0.88, 0.16),
    new THREE.MeshBasicMaterial({ map: toastTex, transparent: true, opacity: 0, depthTest: false, toneMapped: false })
  );
  vrToastMesh.visible = false;
  vrToastMesh.renderOrder = 38;
  scene.add(vrToastMesh);

  let vrToastRemaining = 0;
  let vrToastInitialized = false;

  function showVRToast(msg, durationMs = 3200) {
    toastCtx.clearRect(0, 0, 768, 140);
    const isSuccess = msg.includes('✅') || msg.includes('🏆');
    const isError = msg.includes('❌');
    const borderCol = isSuccess ? '#34d399' : (isError ? '#f87171' : '#38bdf8');

    toastCtx.fillStyle = 'rgba(15, 23, 42, 0.94)';
    drawRoundRect(toastCtx, 8, 8, 752, 124, 24);
    toastCtx.fill();
    toastCtx.lineWidth = 5;
    toastCtx.strokeStyle = borderCol;
    toastCtx.stroke();

    toastCtx.fillStyle = '#f8fafc';
    toastCtx.font = `800 26px ${FONT_STACK}`;
    toastCtx.textAlign = 'center';
    toastCtx.textBaseline = 'middle';
    const text = msg.length > 56 ? `${msg.slice(0, 55)}…` : msg;
    toastCtx.fillText(text, 384, 72);
    toastTex.needsUpdate = true;

    vrToastRemaining = durationMs / 1000;
    vrToastInitialized = false;
  }

  // =========================================================================
  // 4. ALERTA PRL 3D CONTEXTUAL EN VR (LAZY-FOLLOW SUAVE, SIN MAREO)
  // =========================================================================
  const vrPrlCanvas = document.createElement('canvas');
  vrPrlCanvas.width = 768;
  vrPrlCanvas.height = 170;
  const vrPrlCtx = vrPrlCanvas.getContext('2d');
  const vrPrlTex = new THREE.CanvasTexture(vrPrlCanvas);
  vrPrlTex.colorSpace = THREE.SRGBColorSpace;

  const vrPrlMesh = new THREE.Mesh(
    new THREE.PlaneGeometry(0.92, 0.205),
    new THREE.MeshBasicMaterial({ map: vrPrlTex, transparent: true, depthTest: false, toneMapped: false })
  );
  vrPrlMesh.visible = false;
  vrPrlMesh.renderOrder = 40;
  scene.add(vrPrlMesh);

  let lastPrlMode = '';
  let prlInitialized = false;

  function setVRPrlWarning(visible, mode = '', subtitle = '') {
    if (!visible) {
      vrPrlMesh.visible = false;
      prlInitialized = false;
      return;
    }
    if (mode !== lastPrlMode) {
      lastPrlMode = mode;
      vrPrlCtx.clearRect(0, 0, 768, 170);
      vrPrlCtx.fillStyle = 'rgba(127, 29, 29, 0.95)';
      drawRoundRect(vrPrlCtx, 8, 8, 752, 154, 22);
      vrPrlCtx.fill();
      vrPrlCtx.lineWidth = 6;
      vrPrlCtx.strokeStyle = '#ef4444';
      vrPrlCtx.stroke();
      vrPrlCtx.fillStyle = '#fef08a';
      vrPrlCtx.font = `900 30px ${FONT_STACK}`;
      vrPrlCtx.textAlign = 'center';
      vrPrlCtx.textBaseline = 'middle';
      const title = mode === 'crane'
        ? '⚠ RIESGO PRL · CARGA SUSPENDIDA (50 t)'
        : '⚠ RIESGO PRL · ZONA DE ATRAPAMIENTO';
      vrPrlCtx.fillText(title, 384, 56);
      vrPrlCtx.fillStyle = '#ffffff';
      vrPrlCtx.font = `700 23px ${FONT_STACK}`;
      vrPrlCtx.fillText(subtitle, 384, 118);
      vrPrlTex.needsUpdate = true;
    }
    vrPrlMesh.visible = true;
  }

  const _targetPos = new THREE.Vector3();

  function updateVRHUD(dt, isXR) {
    if (!isXR) {
      vrToastMesh.visible = false;
      vrPrlMesh.visible = false;
      return;
    }

    camera.getWorldPosition(_camPos);
    camera.getWorldDirection(_camDir);
    _camDir.y = 0;
    if (_camDir.lengthSq() < 0.0001) _camDir.set(0, 0, -1);
    _camDir.normalize();

    const followLerp = Math.min(1, dt * 5.5);

    if (vrToastRemaining > 0) {
      vrToastRemaining = Math.max(0, vrToastRemaining - dt);
      vrToastMesh.visible = true;
      vrToastMesh.material.opacity = Math.min(1, vrToastRemaining * 3.0);

      _targetPos.copy(_camPos).addScaledVector(_camDir, 1.48);
      _targetPos.y = _camPos.y + 0.24;
      if (!vrToastInitialized) {
        vrToastMesh.position.copy(_targetPos);
        vrToastInitialized = true;
      } else {
        vrToastMesh.position.lerp(_targetPos, followLerp);
      }
      vrToastMesh.lookAt(_camPos);
    } else {
      vrToastMesh.visible = false;
    }

    if (vrPrlMesh.visible) {
      _targetPos.copy(_camPos).addScaledVector(_camDir, 1.32);
      _targetPos.y = _camPos.y - 0.28;
      if (!prlInitialized) {
        vrPrlMesh.position.copy(_targetPos);
        prlInitialized = true;
      } else {
        vrPrlMesh.position.lerp(_targetPos, followLerp);
      }
      vrPrlMesh.lookAt(_camPos);
    }
  }

  return {
    vrPanelGroup,
    vrPanelButtons,
    wristBtnMesh,
    setWristHovered,
    setHoveredButton,
    redrawVRPanel,
    summonPanelAt,
    dockPanelToPedestal,
    toggleSummonVRPanel,
    showVRToast,
    setVRPrlWarning,
    updateVRHUD
  };
}
