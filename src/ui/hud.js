import {
  QUIZ_TASKS,
  shellCenterY,
  walkwayY,
  storageZoneCenter,
  platesZoneCenter
} from '../config.js';
import { ROBOT_TOUR_STOPS } from '../scene/guideRobot.js';

export function createHUDController({
  renderer,
  playerRig,
  machineRoot,
  state,
  orbit,
  updateDesktopCamera,
  redrawVRPanel,
  showVRToast,
  pulseHaptics,
  audioEngine,
  guideRobot,
  onPowerDisplaySync
}) {
  // Referencias DOM cacheadas una sola vez (cero búsquedas por fotograma)
  const dom = {
    entryOverlay: document.getElementById('entry-overlay'),
    hudTop: document.getElementById('hud-top'),
    hudBottom: document.getElementById('hud-bottom'),
    vrStatusMsg: document.getElementById('vr-status-msg'),
    btnEnterVR: document.getElementById('btn-enter-vr'),
    btnEnterAR: document.getElementById('btn-enter-ar'),
    btnEnter3D: document.getElementById('btn-enter-3d'),
    hudVrShortcut: document.getElementById('hud-vr-shortcut'),
    robotTourBtn: document.getElementById('hud-robot-tour'),
    robotStaticBtn: document.getElementById('hud-robot-static'),
    robotMuteBtn: document.getElementById('hud-robot-mute'),
    robotHideBtn: document.getElementById('hud-robot-hide'),
    runBtn: document.getElementById('btn-toggle-run'),
    dirBtn: document.getElementById('btn-dir'),
    spdBtn: document.getElementById('btn-speed'),
    sndBtn: document.getElementById('btn-sound'),
    guideBtn: document.getElementById('hud-guide'),
    quizBtn: document.getElementById('hud-quiz'),
    quizBanner: document.getElementById('quiz-banner'),
    quizPromptText: document.getElementById('quiz-prompt-text'),
    focusBtn: document.getElementById('hud-focus'),
    statusDot: document.getElementById('status-dot'),
    prlBanner: document.getElementById('prl-banner'),
    prlAlertText: document.getElementById('prl-alert-text'),
    toastBox: document.getElementById('toast-box'),
    toastText: document.getElementById('toast-text'),
    btnInside: document.getElementById('btn-inside'),
    btnStorage: document.getElementById('btn-storage'),
    btnModel: document.getElementById('btn-model'),
    btnReset: document.getElementById('btn-reset')
  };

  let toastTimer = null;
  let lastPrlVisible = false;
  let lastPrlText = '';

  function showToast(msg, durationMs = 3200) {
    if (renderer.xr.isPresenting && showVRToast) {
      showVRToast(msg, durationMs);
      return;
    }
    if (!dom.toastBox || !dom.toastText) return;
    dom.toastText.textContent = msg;
    dom.toastBox.classList.add('visible');
    if (toastTimer) clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      dom.toastBox.classList.remove('visible');
    }, durationMs);
  }

  function setDesktopPrlBanner(visible, message = '') {
    if (!dom.prlBanner || !dom.prlAlertText) return;
    if (visible !== lastPrlVisible) {
      lastPrlVisible = visible;
      dom.prlBanner.classList.toggle('hidden', !visible);
    }
    if (visible && message !== lastPrlText) {
      lastPrlText = message;
      dom.prlAlertText.textContent = message;
    }
  }

  function syncHUD() {
    dom.runBtn.textContent = state.running ? '⏸ Parar' : '▶ Marcha';
    dom.runBtn.className = state.running
      ? 'hud-btn dock-btn dock-btn-run'
      : 'hud-btn dock-btn dock-btn-paused';

    dom.statusDot.className = state.running ? 'status-dot running' : 'status-dot paused';

    dom.dirBtn.textContent = state.direction > 0 ? '↻ Horario' : '↺ Antihorario';
    dom.spdBtn.textContent = state.speedMode === 'normal' ? 'Vel: Normal' : 'Vel: Lenta';
    dom.sndBtn.textContent = state.soundEnabled ? '🔊 Audio' : '🔇 Audio';
    dom.guideBtn.textContent = state.guideStep === 0 ? 'Guía: Libre' : `Guía: Paso ${state.guideStep}/7`;

    // Controles del Robot Guía (siempre claros y mínimos)
    if (dom.robotTourBtn) {
      dom.robotTourBtn.textContent = state.robotTourActive
        ? `🤖 Sig. (${state.robotStopIndex + 1}/${ROBOT_TOUR_STOPS.length})`
        : '🤖 Robot Guía';
      dom.robotTourBtn.className = state.robotTourActive
        ? 'hud-btn hud-pill hud-pill-sky-on'
        : 'hud-btn glass-panel hud-pill hud-pill-sky';
    }
    if (dom.robotStaticBtn) {
      dom.robotStaticBtn.textContent = state.robotStatic ? '📍 Estático' : '🛸 Móvil';
      dom.robotStaticBtn.classList.toggle('hidden', !state.robotVisible);
    }
    if (dom.robotMuteBtn) {
      dom.robotMuteBtn.textContent = state.robotMuted ? '🔇 Voz OFF' : '🗣️ Voz ON';
      dom.robotMuteBtn.className = state.robotMuted
        ? 'hud-btn glass-panel hud-pill hud-pill-muted'
        : 'hud-btn glass-panel hud-pill';
      dom.robotMuteBtn.classList.toggle('hidden', !state.robotVisible);
    }
    if (dom.robotHideBtn) {
      dom.robotHideBtn.textContent = state.robotVisible ? '👁️ Ocultar' : '👁️ Mostrar Robot';
      dom.robotHideBtn.className = state.robotVisible
        ? 'hud-btn glass-panel hud-pill'
        : 'hud-btn glass-panel hud-pill hud-pill-muted';
    }

    dom.quizBtn.textContent = state.quizActive
      ? (state.quizCompleted ? '🏆 Reto 5/5' : `🎯 Reto ${state.quizIndex + 1}/${QUIZ_TASKS.length}`)
      : '🎯 Reto: OFF';
    dom.quizBtn.className = state.quizActive
      ? 'hud-btn hud-pill hud-pill-quiz-on'
      : 'hud-btn glass-panel hud-pill hud-pill-emerald';

    if (state.quizActive && !renderer.xr.isPresenting) {
      dom.quizBanner.classList.remove('hidden');
      dom.quizPromptText.textContent = state.quizCompleted
        ? '🏆 ¡Reto completado (5/5)! Pulsa "🏆 Reto 5/5" para salir o reiniciar.'
        : `🎯 Reto ${state.quizIndex + 1}/${QUIZ_TASKS.length}: ${QUIZ_TASKS[state.quizIndex].prompt}`;
    } else {
      dom.quizBanner.classList.add('hidden');
    }

    dom.focusBtn.textContent = state.focusMode ? 'Enfoque: ON' : 'Enfoque: OFF';
    dom.focusBtn.className = state.focusMode
      ? 'hud-btn hud-pill hud-pill-focus-on'
      : 'hud-btn glass-panel hud-pill';

    if (onPowerDisplaySync) {
      onPowerDisplaySync(state.running, state.speedMode);
    }

    redrawVRPanel();
  }

  function setCameraPreset(preset, silent = false) {
    if (renderer.xr.isPresenting) {
      if (preset === 'inside') {
        playerRig.position.set(2.1, walkwayY, 0);
        playerRig.rotation.y = Math.PI / 2;
        if (!silent) showToast('Interior de la virola · Observa la raíz y costuras 1A/1B');
      } else if (preset === 'storage') {
        playerRig.position.set(storageZoneCenter.x + 5.2, 0, storageZoneCenter.z + 4.8);
        playerRig.rotation.y = 0.85;
        if (!silent) showToast('Acopio TE-01 (V3–V6), ultrasonidos UT y planchas doble U');
      } else if (preset === 'model') {
        playerRig.position.set(9.8, 0, 8.2);
        playerRig.rotation.y = -2.35;
        if (!silent) showToast('Rincón Proyecto TE-01 · Maqueta y atril con plano');
      } else if (preset === 'exit') {
        playerRig.position.set(-2.5, 0, 17.5);
        playerRig.rotation.y = Math.PI;
        if (!silent) showToast('Zona de salida y señalización de evacuación');
      } else {
        playerRig.position.set(0.4, 0, 6.9);
        playerRig.rotation.y = 0;
        if (!silent) showToast('Vista principal del virador SAW · PA / 1G');
      }
      return;
    }

    if (preset === 'inside') {
      orbit.target.set(-0.4, shellCenterY, 0);
      orbit.radius = 2.6;
      orbit.theta = Math.PI / 2;
      orbit.phi = 1.48;
      if (!silent) showToast('Interior de la virola · Observa la raíz y las costuras 1A y 1B');
    } else if (preset === 'storage') {
      orbit.target.set(storageZoneCenter.x + 1.2, 1.9, storageZoneCenter.z + 6.5);
      orbit.radius = 10.2;
      orbit.theta = 0.92;
      orbit.phi = 1.24;
      if (!silent) showToast('Zona de acopio TE-01 (V3–V5), troncocónica V6 y planchas con bisel doble U');
    } else if (preset === 'plates') {
      orbit.target.set(platesZoneCenter.x + 0.8, 0.9, platesZoneCenter.z);
      orbit.radius = 6.2;
      orbit.theta = 1.05;
      orbit.phi = 1.22;
      if (!silent) showToast('Planchas pre-conformado sobre tacos · Bisel en doble U (tulipa)');
    } else if (preset === 'model') {
      orbit.target.set(12.6, 2.1, 10.4);
      orbit.radius = 6.4;
      orbit.theta = -2.32;
      orbit.phi = 1.28;
      if (!silent) showToast('Rincón Proyecto TE-01 · Maqueta de torre eólica y atril con plano técnico');
    } else {
      orbit.target.set(0, 2.2, 0);
      orbit.radius = 10.6;
      orbit.theta = 0.42;
      orbit.phi = 1.24;
    }
    updateDesktopCamera();
  }

  function applyVRScaleMode() {
    if (state.vrScaleMode === 'model') {
      machineRoot.scale.setScalar(0.24);
      machineRoot.position.set(0, 0.92, -1.45);
      machineRoot.rotation.set(0, 0, 0);
      if (renderer.xr.isPresenting && !state.arMode) {
        playerRig.position.set(0, 0, 0.5);
        playerRig.rotation.y = 0;
      }
      showToast('Modo Maqueta: usa el gatillo lateral (Grip) para mover, rotar o escalar', 4200);
    } else {
      machineRoot.scale.setScalar(1.0);
      machineRoot.position.set(0, 0, 0);
      machineRoot.rotation.set(0, 0, 0);
      if (renderer.xr.isPresenting) {
        playerRig.position.set(0.4, 0, 6.9);
        playerRig.rotation.y = 0;
      }
      showToast('Modo 1:1 Real: camina (stick izq.) o teletranspórtate (stick der.)', 3800);
    }
    redrawVRPanel();
  }

  function handleInfoSelection(id) {
    if (state.quizActive) {
      if (state.quizCompleted) {
        state.quizIndex = 0;
        state.quizCompleted = false;
        syncHUD();
        return;
      }
      const currentTask = QUIZ_TASKS[state.quizIndex];
      if (currentTask && currentTask.ids.includes(id)) {
        state.pinnedInfoId = id;
        state.quizIndex += 1;
        if (pulseHaptics) pulseHaptics(0.55, 45);
        audioEngine.playCue('success');
        if (state.quizIndex >= QUIZ_TASKS.length) {
          state.quizCompleted = true;
          showToast('🏆 ¡Enhorabuena! Has superado las 5 pruebas del taller', 4500);
        } else {
          showToast(`✅ ¡Correcto! Siguiente (${state.quizIndex + 1}/${QUIZ_TASKS.length}): ${QUIZ_TASKS[state.quizIndex].prompt}`, 3800);
        }
        syncHUD();
      } else if (currentTask) {
        if (pulseHaptics) pulseHaptics(0.75, 95);
        audioEngine.playCue('error');
        showToast(`❌ Ese no es. ${currentTask.prompt}`, 2800);
      }
      return;
    }
    audioEngine.playCue('click');
    state.pinnedInfoId = (state.pinnedInfoId === id) ? null : id;
  }

  function executeAction(actionId) {
    audioEngine.playCue('click');

    if (actionId === 'run') {
      state.running = !state.running;
      audioEngine.updateAudioVolume();
      if (renderer.xr.isPresenting) {
        showToast(state.running ? '▶ Virador en marcha (SAW 1G)' : '⏸ Virador detenido');
      }
    } else if (actionId === 'dir') {
      state.direction *= -1;
    } else if (actionId === 'speed') {
      state.speedMode = (state.speedMode === 'normal') ? 'slow' : 'normal';
      audioEngine.updateAudioVolume();
    } else if (actionId === 'guide') {
      state.quizActive = false;
      if (guideRobot && state.robotTourActive) guideRobot.stopTour();
      state.guideStep = (state.guideStep + 1) % 8;
      state.pinnedInfoId = null;
      if (!renderer.xr.isPresenting) {
        if (state.guideStep === 1) setCameraPreset('home');
        else if (state.guideStep === 5) setCameraPreset('storage');
        else if (state.guideStep === 6) setCameraPreset('plates');
        else if (state.guideStep === 7) setCameraPreset('model');
      } else {
        showToast(state.guideStep === 0 ? 'Modo Guía: Exploración libre' : `Modo Guía · Paso ${state.guideStep} de 7`);
      }
    } else if (actionId === 'quiz') {
      state.quizActive = !state.quizActive;
      state.quizIndex = 0;
      state.quizCompleted = false;
      state.guideStep = 0;
      state.pinnedInfoId = null;
      if (state.quizActive && guideRobot) {
        guideRobot.stopTour();
      }
      if (state.quizActive) {
        showToast(`🎯 Mini-reto iniciado: ${QUIZ_TASKS[0].prompt}`, 4200);
      } else {
        showToast('Mini-reto finalizado · Modo exploración libre');
      }
    } else if (actionId === 'focus') {
      state.focusMode = !state.focusMode;
      showToast(
        state.focusMode
          ? 'Modo Enfoque ON: atenúa la nave para destacar el equipo'
          : 'Modo Enfoque OFF: iluminación completa del taller'
      );
    } else if (actionId === 'sound') {
      audioEngine.toggleAudio();
    } else if (actionId === 'scale') {
      if (state.arMode) {
        showToast('En Realidad Mixta la maqueta permanece a escala de mesa');
      } else {
        state.vrScaleMode = (state.vrScaleMode === 'real') ? 'model' : 'real';
        applyVRScaleMode();
      }
    } else if (actionId === 'robot_tour') {
      if (state.arMode || state.vrScaleMode === 'model') {
        showToast('El Robot Guía recorre el taller en modo 1:1 Real');
      } else if (guideRobot) {
        state.quizActive = false;
        state.guideStep = 0;
        guideRobot.startOrAdvanceTour();
      }
    } else if (actionId === 'robot_static') {
      if (guideRobot) {
        guideRobot.setStatic(!state.robotStatic);
        showToast(state.robotStatic ? '📍 Robot Guía en modo estático (no se desplazará)' : '🛸 Robot Guía en modo móvil por el taller');
      }
    } else if (actionId === 'robot_mute') {
      if (guideRobot) {
        guideRobot.setMuted(!state.robotMuted);
        showToast(state.robotMuted ? '🔇 Voz del robot silenciada (mantiene subtítulos 3D)' : '🗣️ Voz del robot activada');
      }
    } else if (actionId === 'robot_hide') {
      if (guideRobot) {
        guideRobot.setVisible(!state.robotVisible);
        showToast(state.robotVisible ? '👁️ Robot Guía visible en el taller' : '👁️ Robot Guía ocultado');
      }
    } else if (actionId === 'tp_home') {
      setCameraPreset('home');
    } else if (actionId === 'tp_inside') {
      setCameraPreset('inside');
    } else if (actionId === 'tp_storage') {
      setCameraPreset('storage');
    } else if (actionId === 'tp_model') {
      setCameraPreset('model');
    } else if (actionId === 'tp_exit') {
      setCameraPreset('exit');
    } else if (actionId === 'reset') {
      state.guideStep = 0;
      state.quizActive = false;
      state.quizIndex = 0;
      state.quizCompleted = false;
      state.pinnedInfoId = null;
      if (guideRobot) guideRobot.stopTour();
      if (!state.arMode) {
        state.vrScaleMode = 'real';
        machineRoot.scale.setScalar(1.0);
        machineRoot.position.set(0, 0, 0);
        machineRoot.rotation.set(0, 0, 0);
        setCameraPreset('home');
      } else {
        machineRoot.scale.setScalar(0.22);
        machineRoot.position.set(0, 0.98, -0.95);
        machineRoot.rotation.set(0, 0, 0);
      }
    }
    syncHUD();
  }

  function showDesktopHUD() {
    dom.entryOverlay.classList.add('hidden');
    dom.hudTop.classList.remove('hidden');
    dom.hudBottom.classList.remove('hidden');
  }

  function hideAllDesktopUIForVR() {
    dom.entryOverlay.classList.add('hidden');
    dom.hudTop.classList.add('hidden');
    dom.hudBottom.classList.add('hidden');
    dom.quizBanner.classList.add('hidden');
    setDesktopPrlBanner(false);
  }

  function bindEvents(startVRSession, startARSession) {
    dom.runBtn.addEventListener('click', () => executeAction('run'));
    dom.dirBtn.addEventListener('click', () => executeAction('dir'));
    dom.spdBtn.addEventListener('click', () => executeAction('speed'));
    dom.sndBtn.addEventListener('click', () => executeAction('sound'));
    dom.guideBtn.addEventListener('click', () => executeAction('guide'));
    dom.quizBtn.addEventListener('click', () => executeAction('quiz'));
    dom.focusBtn.addEventListener('click', () => executeAction('focus'));
    dom.robotTourBtn?.addEventListener('click', () => executeAction('robot_tour'));
    dom.robotStaticBtn?.addEventListener('click', () => executeAction('robot_static'));
    dom.robotMuteBtn?.addEventListener('click', () => executeAction('robot_mute'));
    dom.robotHideBtn?.addEventListener('click', () => executeAction('robot_hide'));
    dom.btnInside.addEventListener('click', () => setCameraPreset('inside'));
    dom.btnStorage.addEventListener('click', () => setCameraPreset('storage'));
    dom.btnModel.addEventListener('click', () => setCameraPreset('model'));
    dom.btnReset.addEventListener('click', () => executeAction('reset'));

    dom.btnEnter3D.addEventListener('click', () => {
      showDesktopHUD();
      showToast('Pulsa "🤖 Robot Guía" para el paseo explicado o señala cualquier marcador');
    });

    dom.btnEnterVR.addEventListener('click', startVRSession);
    dom.btnEnterAR?.addEventListener('click', startARSession);
    dom.hudVrShortcut.addEventListener('click', startVRSession);

    if (navigator.xr && navigator.xr.isSessionSupported) {
      Promise.all([
        navigator.xr.isSessionSupported('immersive-vr').catch(() => false),
        navigator.xr.isSessionSupported('immersive-ar').catch(() => false)
      ]).then(([vrOk, arOk]) => {
        if (vrOk && arOk) {
          dom.vrStatusMsg.textContent = 'Meta Quest 3 detectado · VR inmersiva y Realidad Mixta listas.';
          dom.hudVrShortcut.classList.remove('hidden');
        } else if (vrOk) {
          dom.vrStatusMsg.textContent = 'Meta Quest / WebXR detectado y listo para iniciar.';
          dom.hudVrShortcut.classList.remove('hidden');
        } else {
          dom.vrStatusMsg.textContent = 'Modo pantalla listo · Abre este enlace en Meta Quest 3 para VR / AR.';
        }
      });
    } else {
      dom.vrStatusMsg.textContent = 'Modo pantalla listo · Abre este enlace en Meta Quest 3 para VR / AR.';
    }
  }

  return {
    showToast,
    setDesktopPrlBanner,
    setCameraPreset,
    syncHUD,
    executeAction,
    handleInfoSelection,
    showDesktopHUD,
    hideAllDesktopUIForVR,
    bindEvents
  };
}
