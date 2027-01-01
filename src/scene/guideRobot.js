import * as THREE from 'three';
import {
  SHELL,
  shellCenterY,
  storageZoneCenter,
  platesZoneCenter,
  modelZoneCenter
} from '../config.js';
import { drawRoundRect } from '../textures.js';

const FONT_STACK = "'Segoe UI', system-ui, -apple-system, Roboto, sans-serif";

export const ROBOT_TOUR_STOPS = [
  {
    title: 'Bienvenida · Seguridad PRL',
    subtitle: [
      'Bienvenido al taller de calderería pesada del CIFP Cerdeño.',
      'Camina por los pasillos verdes/amarillos y evita la carga del puente grúa.'
    ],
    speech: 'Bienvenido al taller de calderería pesada del CIFP Cerdeño. Recuerda circular siempre por los pasillos peatonales verdes y amarillos, y no permanecer nunca bajo la carga suspendida del puente grúa de cincuenta toneladas.',
    pos: new THREE.Vector3(3.4, 1.58, 5.2),
    pointTarget: new THREE.Vector3(0.0, shellCenterY, 0.0),
    pinId: null,
    desktopPreset: 'home'
  },
  {
    title: 'Virador: Unidad Motriz y Loca (48°)',
    subtitle: [
      'La unidad motriz acciona los rodillos por fricción; la loca acompaña el giro.',
      'El ángulo óptimo de apoyo en rodillos es de 45° a 60° (aquí 48°).'
    ],
    speech: 'Aquí tienes el virador de soldadura. La unidad motriz a la izquierda gira los rodillos y arrastra la virola por fricción, mientras la unidad loca soporta el peso. Fíjate en el ángulo de apoyo de cuarenta y ocho grados, dentro del rango óptimo entre cuarenta y cinco y sesenta grados.',
    pos: new THREE.Vector3(-2.6, 1.48, 5.8),
    pointTarget: new THREE.Vector3(SHELL.unitX, 1.0, 1.45),
    pinId: 'unit_idle',
    desktopPreset: 'home'
  },
  {
    title: 'Costuras Longitudinales Contrapeadas (1A y 1B)',
    subtitle: [
      'Cada chapa cilindrada se suelda primero longitudinalmente.',
      'Se contrapean 180° entre V1 y V2 para evitar crucetas y tensiones.'
    ],
    speech: 'Antes de unir dos virolas, cada tramo lleva su costura longitudinal, uno A y uno B. Siempre se colocan contrapeadas ciento ochenta grados entre sí para evitar cruces de cordones y concentraciones de tensiones residuales.',
    pos: new THREE.Vector3(0.4, 1.55, 5.8),
    pointTarget: new THREE.Vector3(-1.4, shellCenterY, SHELL.radius),
    pinId: 'long_1a',
    desktopPreset: 'home'
  },
  {
    title: 'Arco Sumergido SAW (PA / 1G) y La Columna',
    subtitle: [
      'La Columna mantiene el cabezal fijo arriba; el virador gira la pieza.',
      'El fundente tapa el arco: observa en corte el baño fundido sin salpicaduras.'
    ],
    speech: 'Arriba trabaja La Columna con el cabezal de arco sumergido. Al girar la virola, el baño de fusión se mantiene siempre en posición plana uno G. Hemos hecho translúcido el fundente para que veas el arco protegido debajo: alta deposición y cero proyecciones.',
    pos: new THREE.Vector3(2.3, 2.25, 4.4),
    pointTarget: new THREE.Vector3(0.0, shellCenterY + SHELL.radius + 0.08, 0.0),
    pinId: 'circ_2',
    desktopPreset: 'home'
  },
  {
    title: 'Inspección Interior por Pasarela Segura',
    subtitle: [
      'La rampa permite entrar dentro de la virola de Ø 3,30 m.',
      'Desde dentro se revisa la penetración de raíz y las costuras 1A y 1B.'
    ],
    speech: 'Si subes por esta rampa lateral puedes entrar con seguridad dentro de la virola de tres coma tres metros de diámetro. En el interior se inspecciona la pasada de raíz de la costura circunferencial y el contrapeo de las costuras longitudinales.',
    pos: new THREE.Vector3(6.2, 1.65, 1.35),
    pointTarget: new THREE.Vector3(1.2, shellCenterY - 0.2, 0.0),
    pinId: 'dim_4',
    desktopPreset: 'inside'
  },
  {
    title: 'Acopio TE-01 (V3–V5), Doble U y Ultrasonidos',
    subtitle: [
      'Chapas S355 de 60 mm mecanizadas con bisel en doble U (tulipa).',
      'Cada unión pasa ensayos END 100 % por Ultrasonidos (UT) y Radiografía.'
    ],
    speech: 'En la zona de acopio esperan las virolas V3, V4 y V5 del proyecto TE cero uno. Por su gran espesor de sesenta milímetros llevan bisel en doble U o tulipa, que reduce el metal de aporte. Junto a ellas está el equipo portátil de ultrasonidos para el control de calidad al cien por cien.',
    pos: new THREE.Vector3(-6.4, 1.62, -4.6),
    pointTarget: new THREE.Vector3(storageZoneCenter.x + 1.5, 1.5, storageZoneCenter.z + 4.4),
    pinId: 'bevel_u',
    desktopPreset: 'storage'
  },
  {
    title: 'Virola Troncocónica V6 y Planchas Previas',
    subtitle: [
      'V6 reduce el diámetro de 3,30 m a 1,96 m mediante desarrollo en abanico.',
      'Las chapas planas se biselan en tulipa antes de pasar por la cilindradora.'
    ],
    speech: 'Aquí vemos la virola troncocónica V6, que reduce el diámetro hacia la cima de la torre, y las planchas planas apiladas sobre tacos con sus cantos ya fresados en doble U antes de cilindrar.',
    pos: new THREE.Vector3(-6.4, 1.58, 3.8),
    pointTarget: new THREE.Vector3(platesZoneCenter.x + 1.4, 1.0, platesZoneCenter.z),
    pinId: 'plates_bevel',
    desktopPreset: 'plates'
  },
  {
    title: 'Maqueta Torre Eólica TE-01 y Plano de Taller',
    subtitle: [
      'Las 6 virolas (V1–V6) conforman la torre completa a escala 1:15.',
      'Consulta el atril para ver cotas, trazabilidad y el detalle del bisel.'
    ],
    speech: 'Terminamos el recorrido en el rincón del proyecto TE cero uno. Esta maqueta a escala uno quince muestra cómo encajan las seis virolas en la torre eólica final, con V1 y V2 resaltadas en amarillo. En el atril puedes consultar el plano de fabricación. Cuando quieras, prueba el Mini-reto.',
    pos: new THREE.Vector3(9.2, 1.68, 9.5),
    pointTarget: new THREE.Vector3(modelZoneCenter.x, 2.5, modelZoneCenter.z),
    pinId: 'project_model',
    desktopPreset: 'model'
  }
];

export function createGuideRobot({ scene, camera, state, onStopReached }) {
  const root = new THREE.Group();
  root.position.copy(ROBOT_TOUR_STOPS[0].pos);
  scene.add(root);

  // =========================================================================
  // 1. CHASIS MINIMALISTA DEL ROBOT GUÍA INDUSTRIAL ("GUÍA TE-01")
  // =========================================================================
  const bodyGroup = new THREE.Group();
  root.add(bodyGroup);

  const matBodyWhite = new THREE.MeshStandardMaterial({ color: 0xf1f5f9, roughness: 0.28, metalness: 0.25 });
  const matCollarBlue = new THREE.MeshStandardMaterial({ color: 0x1d4ed8, roughness: 0.34, metalness: 0.55 });
  const matAmberTrim = new THREE.MeshStandardMaterial({ color: 0xf59e0b, roughness: 0.32, metalness: 0.45 });
  const matVisor = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.14, metalness: 0.85 });
  const matEyeGlow = new THREE.MeshBasicMaterial({ color: 0x38bdf8, toneMapped: false });
  const matThruster = new THREE.MeshBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.55, side: THREE.DoubleSide, toneMapped: false });

  // Torso compacto
  const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.19, 0.13, 0.34, 24), matBodyWhite);
  bodyGroup.add(torso);

  const collar = new THREE.Mesh(new THREE.TorusGeometry(0.185, 0.024, 10, 24), matCollarBlue);
  collar.rotation.x = Math.PI / 2;
  collar.position.y = 0.16;
  bodyGroup.add(collar);

  const belt = new THREE.Mesh(new THREE.TorusGeometry(0.158, 0.015, 8, 24), matAmberTrim);
  belt.rotation.x = Math.PI / 2;
  belt.position.y = -0.08;
  bodyGroup.add(belt);

  // Cabeza redondeada con visor frontal y ojos LED expresivos
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.195, 24, 18), matBodyWhite);
  head.position.y = 0.31;
  bodyGroup.add(head);

  const visor = new THREE.Mesh(
    new THREE.SphereGeometry(0.175, 20, 14, -Math.PI * 0.34, Math.PI * 0.68, Math.PI * 0.28, Math.PI * 0.44),
    matVisor
  );
  visor.position.set(0, 0.31, 0.036);
  visor.rotation.y = -Math.PI / 2;
  bodyGroup.add(visor);

  const leftEye = new THREE.Mesh(new THREE.SphereGeometry(0.024, 10, 10), matEyeGlow);
  leftEye.position.set(-0.056, 0.32, 0.195);
  leftEye.scale.set(1.1, 0.85, 0.5);
  bodyGroup.add(leftEye);

  const rightEye = new THREE.Mesh(new THREE.SphereGeometry(0.024, 10, 10), matEyeGlow);
  rightEye.position.set(0.056, 0.32, 0.195);
  rightEye.scale.set(1.1, 0.85, 0.5);
  bodyGroup.add(rightEye);

  // Antena superior con baliza LED
  const antenna = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.010, 0.14, 8), matCollarBlue);
  antenna.position.set(0, 0.56, 0);
  bodyGroup.add(antenna);

  const antennaTipMat = new THREE.MeshBasicMaterial({ color: 0xfacc15, toneMapped: false });
  const antennaTip = new THREE.Mesh(new THREE.SphereGeometry(0.022, 10, 10), antennaTipMat);
  antennaTip.position.set(0, 0.635, 0);
  bodyGroup.add(antennaTip);

  // Anillo levitador inferior
  const thrusterRing = new THREE.Mesh(new THREE.RingGeometry(0.07, 0.13, 24), matThruster);
  thrusterRing.rotation.x = Math.PI / 2;
  thrusterRing.position.y = -0.21;
  bodyGroup.add(thrusterRing);

  // Esfera invisible para pulsar directamente sobre el robot (avanza parada o inicia tour)
  const hitMesh = new THREE.Mesh(
    new THREE.SphereGeometry(0.42, 10, 10),
    new THREE.MeshBasicMaterial({ visible: false })
  );
  hitMesh.position.y = 0.22;
  hitMesh.userData.robotInteract = true;
  root.add(hitMesh);

  // =========================================================================
  // 2. PUNTERO LUMINOSO HACIA LA ESTACIÓN EXPLICADA
  // =========================================================================
  const pointerPositions = new Float32Array(6);
  const pointerGeo = new THREE.BufferGeometry();
  pointerGeo.setAttribute('position', new THREE.BufferAttribute(pointerPositions, 3));
  const pointerMat = new THREE.LineBasicMaterial({
    color: 0x38bdf8,
    transparent: true,
    opacity: 0.62
  });
  const pointerLine = new THREE.Line(pointerGeo, pointerMat);
  pointerLine.visible = false;
  pointerLine.frustumCulled = false;
  scene.add(pointerLine);

  const pointerDot = new THREE.Mesh(
    new THREE.SphereGeometry(0.055, 12, 12),
    new THREE.MeshBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.85, toneMapped: false })
  );
  pointerDot.visible = false;
  scene.add(pointerDot);

  // =========================================================================
  // 3. SUBTÍTULO 3D FLOTANTE SOBRE EL ROBOT (LEGIBLE INCLUSO SILENCIADO)
  // =========================================================================
  const subCanvas = document.createElement('canvas');
  subCanvas.width = 768;
  subCanvas.height = 224;
  const subCtx = subCanvas.getContext('2d');
  const subTex = new THREE.CanvasTexture(subCanvas);
  subTex.colorSpace = THREE.SRGBColorSpace;
  subTex.anisotropy = 4;

  const subtitleSprite = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: subTex,
      transparent: true,
      depthTest: true,
      depthWrite: false,
      toneMapped: false
    })
  );
  subtitleSprite.scale.set(1.85, 0.54, 1);
  subtitleSprite.position.set(0, 1.05, 0);
  subtitleSprite.renderOrder = 22;
  root.add(subtitleSprite);

  function redrawSubtitle() {
    const ctx = subCtx;
    ctx.clearRect(0, 0, 768, 224);

    const stop = ROBOT_TOUR_STOPS[state.robotStopIndex] || ROBOT_TOUR_STOPS[0];
    const isTour = state.robotTourActive;

    ctx.fillStyle = 'rgba(15, 23, 42, 0.94)';
    drawRoundRect(ctx, 8, 8, 752, 208, 22);
    ctx.fill();
    ctx.lineWidth = 5;
    ctx.strokeStyle = isTour ? '#38bdf8' : '#64748b';
    ctx.stroke();

    // Cabecera
    ctx.fillStyle = isTour ? '#38bdf8' : '#334155';
    drawRoundRect(ctx, 22, 22, 724, 48, 12);
    ctx.fill();

    ctx.fillStyle = isTour ? '#020617' : '#e2e8f0';
    ctx.font = `900 23px ${FONT_STACK}`;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    const statusTag = state.robotStatic ? ' · ESTÁTICO' : (state.robotMuted ? ' · SILENCIADO' : '');
    const header = isTour
      ? `🤖 GUÍA TE-01 (${state.robotStopIndex + 1}/${ROBOT_TOUR_STOPS.length}): ${stop.title}`
      : `🤖 GUÍA TE-01 · EN ESPERA${statusTag}`;
    ctx.fillText(header, 38, 47);

    // Cuerpo de subtítulo
    ctx.fillStyle = '#f1f5f9';
    ctx.font = `600 22px ${FONT_STACK}`;
    if (isTour) {
      ctx.fillText(stop.subtitle[0], 34, 114);
      ctx.fillText(stop.subtitle[1], 34, 158);
    } else {
      ctx.fillText('Pulsa sobre mí o en "🤖 Guía" para iniciar el recorrido por el taller.', 34, 118);
      ctx.fillStyle = '#94a3b8';
      ctx.font = `600 20px ${FONT_STACK}`;
      ctx.fillText('Puedes silenciar mi voz, dejarme estático u ocultarme cuando quieras.', 34, 162);
    }

    subTex.needsUpdate = true;
  }

  // =========================================================================
  // 4. LOCUCIÓN EN ESPAÑOL (WEB SPEECH API) CON CONTROL LIMPIO
  // =========================================================================
  let isSpeaking = false;
  let autoAdvanceTimer = -1;
  let preferredSpanishVoice = null;

  function pickSpanishVoice() {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return null;
    const voices = window.speechSynthesis.getVoices() || [];
    preferredSpanishVoice =
      voices.find((v) => v.lang && v.lang.toLowerCase().startsWith('es-es')) ||
      voices.find((v) => v.lang && v.lang.toLowerCase().startsWith('es')) ||
      null;
    return preferredSpanishVoice;
  }

  if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
    pickSpanishVoice();
    window.speechSynthesis.addEventListener?.('voiceschanged', pickSpanishVoice);
  }

  function stopSpeech() {
    isSpeaking = false;
    autoAdvanceTimer = -1;
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      try {
        window.speechSynthesis.cancel();
      } catch (_) {}
    }
  }

  function speakCurrentStop() {
    stopSpeech();
    if (!state.robotVisible || !state.robotTourActive) return;

    const stop = ROBOT_TOUR_STOPS[state.robotStopIndex];
    if (!stop) return;

    if (state.robotMuted || typeof window === 'undefined' || !('speechSynthesis' in window)) {
      // Aunque esté silenciado, si no está estático avanza suavemente tras 9 s para lectura cómoda
      if (!state.robotStatic) autoAdvanceTimer = 9.0;
      return;
    }

    try {
      const utter = new SpeechSynthesisUtterance(stop.speech);
      utter.lang = 'es-ES';
      utter.rate = 1.02;
      utter.pitch = 1.04;
      const voice = preferredSpanishVoice || pickSpanishVoice();
      if (voice) utter.voice = voice;

      utter.onstart = () => {
        isSpeaking = true;
      };
      utter.onend = () => {
        isSpeaking = false;
        if (state.robotTourActive && !state.robotStatic && state.robotVisible) {
          autoAdvanceTimer = 2.6;
        }
      };
      utter.onerror = () => {
        isSpeaking = false;
      };
      window.speechSynthesis.speak(utter);
    } catch (_) {
      isSpeaking = false;
    }
  }

  function goToStop(index, shouldSpeak = true) {
    state.robotStopIndex = ((index % ROBOT_TOUR_STOPS.length) + ROBOT_TOUR_STOPS.length) % ROBOT_TOUR_STOPS.length;
    const stop = ROBOT_TOUR_STOPS[state.robotStopIndex];
    redrawSubtitle();
    if (onStopReached) onStopReached(stop, state.robotStopIndex);
    if (shouldSpeak) speakCurrentStop();
  }

  function startOrAdvanceTour() {
    state.robotVisible = true;
    root.visible = true;
    if (!state.robotTourActive) {
      state.robotTourActive = true;
      goToStop(state.robotStopIndex, true);
    } else {
      goToStop(state.robotStopIndex + 1, true);
    }
  }

  function stopTour() {
    state.robotTourActive = false;
    stopSpeech();
    redrawSubtitle();
  }

  function setVisible(visible) {
    state.robotVisible = visible;
    root.visible = visible;
    if (!visible) {
      pointerLine.visible = false;
      pointerDot.visible = false;
      stopSpeech();
    } else {
      redrawSubtitle();
      if (state.robotTourActive) speakCurrentStop();
    }
  }

  function setStatic(isStatic) {
    state.robotStatic = isStatic;
    if (isStatic) autoAdvanceTimer = -1;
    redrawSubtitle();
  }

  function setMuted(isMuted) {
    state.robotMuted = isMuted;
    if (isMuted) {
      stopSpeech();
    } else if (state.robotTourActive && state.robotVisible) {
      speakCurrentStop();
    }
    redrawSubtitle();
  }

  redrawSubtitle();

  // =========================================================================
  // 5. ANIMACIÓN FLUIDA EN EL BUCLE PRINCIPAL (CERO ASIGNACIONES)
  // =========================================================================
  const _targetPos = new THREE.Vector3();
  const _camPos = new THREE.Vector3();
  const _robotWorld = new THREE.Vector3();
  let blinkTimer = 0;

  function update(dt, elapsed) {
    const showRobot = state.robotVisible && !state.arMode && state.vrScaleMode === 'real';
    root.visible = showRobot;

    if (!showRobot) {
      pointerLine.visible = false;
      pointerDot.visible = false;
      return;
    }

    const stop = ROBOT_TOUR_STOPS[state.robotStopIndex] || ROBOT_TOUR_STOPS[0];

    // Desplazamiento suave hacia la estación actual (solo si no está estático)
    if (!state.robotStatic) {
      _targetPos.copy(stop.pos);
      const dist = root.position.distanceTo(_targetPos);
      if (dist > 0.03) {
        const moveStep = Math.min(dist, 2.8 * dt);
        root.position.lerp(_targetPos, moveStep / dist);
      }
    }

    // Flotación suave vertical y giro amable mirando al visitante
    bodyGroup.position.y = Math.sin(elapsed * 2.6) * 0.065;
    camera.getWorldPosition(_camPos);
    root.getWorldPosition(_robotWorld);
    const yaw = Math.atan2(_camPos.x - _robotWorld.x, _camPos.z - _robotWorld.z);
    let diff = yaw - bodyGroup.rotation.y;
    while (diff > Math.PI) diff -= Math.PI * 2;
    while (diff < -Math.PI) diff += Math.PI * 2;
    bodyGroup.rotation.y += diff * Math.min(1, dt * 5.0);

    // Parpadeo natural y pulso expresivo de ojos al hablar
    blinkTimer += dt;
    const isBlinking = (blinkTimer % 4.6) > 4.46;
    const talkPulse = isSpeaking ? (0.85 + Math.abs(Math.sin(elapsed * 16)) * 0.45) : 0.85;
    const eyeY = isBlinking ? 0.12 : talkPulse;
    leftEye.scale.y = eyeY;
    rightEye.scale.y = eyeY;
    antennaTipMat.color.setHex(isSpeaking ? 0x38bdf8 : 0xfacc15);
    matThruster.opacity = 0.40 + Math.abs(Math.sin(elapsed * 5.0)) * 0.25;

    // Puntero láser suave hacia la pieza de la estación cuando el tour está activo
    if (state.robotTourActive) {
      pointerLine.visible = true;
      pointerDot.visible = true;
      pointerPositions[0] = _robotWorld.x;
      pointerPositions[1] = _robotWorld.y + bodyGroup.position.y + 0.12;
      pointerPositions[2] = _robotWorld.z;
      pointerPositions[3] = stop.pointTarget.x;
      pointerPositions[4] = stop.pointTarget.y;
      pointerPositions[5] = stop.pointTarget.z;
      pointerGeo.attributes.position.needsUpdate = true;
      pointerDot.position.copy(stop.pointTarget);
      pointerDot.scale.setScalar(0.85 + 0.25 * Math.sin(elapsed * 5.5));
    } else {
      pointerLine.visible = false;
      pointerDot.visible = false;
    }

    // Auto-avance suave al finalizar la explicación de una parada
    if (autoAdvanceTimer > 0) {
      autoAdvanceTimer -= dt;
      if (autoAdvanceTimer <= 0 && state.robotTourActive && !state.robotStatic) {
        if (state.robotStopIndex < ROBOT_TOUR_STOPS.length - 1) {
          goToStop(state.robotStopIndex + 1, true);
        } else {
          state.robotTourActive = false;
          redrawSubtitle();
        }
      }
    }
  }

  return {
    root,
    hitMesh,
    startOrAdvanceTour,
    stopTour,
    setVisible,
    setStatic,
    setMuted,
    stopSpeech,
    redrawSubtitle,
    update
  };
}
