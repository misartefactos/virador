import * as THREE from 'three';

/**
 * Motor de audio espacial 3D para Meta Quest 3 (Web Audio HRTF + PositionalAudio):
 * - Arco SAW (zumbido transformador + siseo granulado del fundente) anclado en el cabezal
 * - Motorreductor de la unidad motriz (rumor mecánico grave)
 * - Puente grúa 50 t (aviso acústico intermitente sutil desde lo alto)
 * - Tonos cortos de feedback UI / Reto / PRL
 * Silenciado por defecto para aulas con varios visores.
 */
export function createAudioEngine(state, camera, anchors = {}) {
  let listener = null;
  let audioCtx = null;
  let masterGain = null;
  let sawGain = null;
  let motorGain = null;
  let cranePanner = null;
  let initialized = false;
  let craneBeepAccum = 0;

  function createLoopBuffer(ctx, durationSec, generator) {
    const length = Math.floor(ctx.sampleRate * durationSec);
    const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
    const ch = buffer.getChannelData(0);
    generator(ch, ctx.sampleRate);
    return buffer;
  }

  function initAudioIfNeeded() {
    if (initialized) return;
    initialized = true;

    try {
      listener = new THREE.AudioListener();
      camera.add(listener);
      audioCtx = listener.context;

      masterGain = audioCtx.createGain();
      masterGain.gain.value = 0;
      masterGain.connect(listener.getInput());

      // 1. Fuente espacial: Arco SAW (anclado en el cabezal superior)
      if (anchors.sawHead) {
        const sawAudio = new THREE.PositionalAudio(listener);
        sawAudio.setRefDistance(2.2);
        sawAudio.setMaxDistance(22);
        sawAudio.setRolloffFactor(1.4);

        const sawBuf = createLoopBuffer(audioCtx, 2.0, (data, sr) => {
          for (let i = 0; i < data.length; i++) {
            const t = i / sr;
            const hum = Math.sin(2 * Math.PI * 100 * t) * 0.22 + Math.sin(2 * Math.PI * 200 * t) * 0.08;
            const hiss = (Math.random() * 2 - 1) * 0.24;
            data[i] = hum + hiss;
          }
        });
        sawAudio.setBuffer(sawBuf);
        sawAudio.setLoop(true);

        const bp = audioCtx.createBiquadFilter();
        bp.type = 'bandpass';
        bp.frequency.value = 680;
        bp.Q.value = 0.85;
        sawGain = audioCtx.createGain();
        sawGain.gain.value = 0.42;
        sawAudio.setFilters([bp, sawGain]);
        anchors.sawHead.add(sawAudio);
        sawAudio.play();
      }

      // 2. Fuente espacial: Motorreductor de la unidad motriz
      if (anchors.driveMotor) {
        const motorAudio = new THREE.PositionalAudio(listener);
        motorAudio.setRefDistance(1.8);
        motorAudio.setMaxDistance(16);
        motorAudio.setRolloffFactor(1.6);

        const motorBuf = createLoopBuffer(audioCtx, 1.5, (data, sr) => {
          for (let i = 0; i < data.length; i++) {
            const t = i / sr;
            data[i] =
              Math.sin(2 * Math.PI * 52 * t) * 0.30 +
              Math.sin(2 * Math.PI * 104 * t) * 0.14 +
              (Math.random() * 2 - 1) * 0.04;
          }
        });
        motorAudio.setBuffer(motorBuf);
        motorAudio.setLoop(true);

        const lp = audioCtx.createBiquadFilter();
        lp.type = 'lowpass';
        lp.frequency.value = 190;
        motorGain = audioCtx.createGain();
        motorGain.gain.value = 0.35;
        motorAudio.setFilters([lp, motorGain]);
        anchors.driveMotor.add(motorAudio);
        motorAudio.play();
      }

      // 3. Panner espacial en el puente grúa para pitido suave periódico
      if (anchors.crane) {
        cranePanner = new THREE.PositionalAudio(listener);
        cranePanner.setRefDistance(3.5);
        cranePanner.setMaxDistance(24);
        cranePanner.setRolloffFactor(1.3);
        anchors.crane.add(cranePanner);
      }
    } catch (err) {
      console.warn('Audio espacial no disponible:', err);
    }
  }

  function updateAudioVolume() {
    if (!listener || !audioCtx) return;
    const targetMaster = state.soundEnabled ? 0.55 : 0.0;
    listener.gain.gain.setTargetAtTime(targetMaster, audioCtx.currentTime, 0.08);

    const runFactor = state.running ? 1.0 : 0.0;
    if (sawGain) {
      sawGain.gain.setTargetAtTime(0.42 * runFactor, audioCtx.currentTime, 0.08);
    }
    if (motorGain) {
      const spdMult = state.speedMode === 'slow' ? 0.65 : 1.0;
      motorGain.gain.setTargetAtTime(0.32 * runFactor * spdMult, audioCtx.currentTime, 0.08);
    }
  }

  function toggleAudio() {
    state.soundEnabled = !state.soundEnabled;
    if (state.soundEnabled) {
      initAudioIfNeeded();
      if (audioCtx && audioCtx.state === 'suspended') {
        audioCtx.resume();
      }
    }
    updateAudioVolume();
  }

  function playCue(type) {
    if (!state.soundEnabled || !audioCtx || audioCtx.state !== 'running') return;
    try {
      const now = audioCtx.currentTime;
      const osc = audioCtx.createOscillator();
      const g = audioCtx.createGain();
      osc.connect(g);
      g.connect(listener.gain);

      if (type === 'success') {
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(587.3, now);
        osc.frequency.setValueAtTime(880.0, now + 0.09);
        g.gain.setValueAtTime(0.18, now);
        g.gain.exponentialRampToValueAtTime(0.001, now + 0.26);
        osc.start(now);
        osc.stop(now + 0.27);
      } else if (type === 'error') {
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(220, now);
        osc.frequency.linearRampToValueAtTime(160, now + 0.18);
        g.gain.setValueAtTime(0.12, now);
        g.gain.exponentialRampToValueAtTime(0.001, now + 0.20);
        osc.start(now);
        osc.stop(now + 0.21);
      } else if (type === 'prl') {
        osc.type = 'square';
        osc.frequency.setValueAtTime(740, now);
        g.gain.setValueAtTime(0.09, now);
        g.gain.exponentialRampToValueAtTime(0.001, now + 0.16);
        osc.start(now);
        osc.stop(now + 0.17);
      } else {
        osc.type = 'sine';
        osc.frequency.setValueAtTime(660, now);
        g.gain.setValueAtTime(0.07, now);
        g.gain.exponentialRampToValueAtTime(0.001, now + 0.055);
        osc.start(now);
        osc.stop(now + 0.06);
      }
    } catch (_) {
      // Ignorar si Web Audio no está listo
    }
  }

  function updateSpatialCues(dt) {
    if (!state.soundEnabled || !audioCtx || audioCtx.state !== 'running' || !cranePanner) return;
    craneBeepAccum += dt;
    if (craneBeepAccum >= 3.8) {
      craneBeepAccum = 0;
      try {
        const now = audioCtx.currentTime;
        const osc = audioCtx.createOscillator();
        const g = audioCtx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(920, now);
        g.gain.setValueAtTime(0.05, now);
        g.gain.exponentialRampToValueAtTime(0.001, now + 0.11);
        osc.connect(g);
        g.connect(cranePanner.getOutput());
        osc.start(now);
        osc.stop(now + 0.12);
      } catch (_) {
        // Silencioso
      }
    }
  }

  return { toggleAudio, updateAudioVolume, playCue, updateSpatialCues };
}
