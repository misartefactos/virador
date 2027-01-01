import * as THREE from 'three';
import {
  SHELL,
  rollerHalfSpanZ,
  shellCenterY,
  storageZoneCenter,
  platesZoneCenter,
  modelZoneCenter
} from '../config.js';
import { createMarkerTexture, createInfoCardTexture } from '../textures.js';

export function buildInfoPoints(scene, { machineRoot, virolaGroup, boomY, colZ }) {
  const infoPoints = [];
  const infoHitTargets = [];
  const hitSphereGeo = new THREE.SphereGeometry(0.44, 10, 10);
  const hitInvisibleMat = new THREE.MeshBasicMaterial({ visible: false });
  const arrowDotGeo = new THREE.SphereGeometry(0.036, 8, 8);
  const arrowDotMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
  const upVec = new THREE.Vector3(0, 1, 0);

  function createInteractiveInfoPoint(cfg) {
    const anchor = new THREE.Group();
    anchor.position.copy(cfg.localPos);
    cfg.parentObj.add(anchor);

    const texDefault = createMarkerTexture(cfg.label, cfg.accentColor, false);
    const texActive = createMarkerTexture(cfg.label, cfg.accentColor, true);

    // depthTest: true evita conflicto estereoscópico en Meta Quest 3
    const markerSprite = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: texDefault,
        transparent: true,
        depthTest: true,
        depthWrite: false,
        toneMapped: false
      })
    );
    markerSprite.scale.set(0.50, 0.50, 1);
    markerSprite.renderOrder = 10;
    anchor.add(markerSprite);

    if (cfg.arrowTargetLocal) {
      const targetVec = cfg.arrowTargetLocal.clone().sub(cfg.localPos);
      const dist = targetVec.length();
      if (dist > 0.05) {
        const dir = targetVec.clone().normalize();
        const arrowMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(cfg.accentColor) });
        const tipLen = Math.min(0.18, dist * 0.42);
        const shaftLen = Math.max(0.04, dist - tipLen);

        const arrowGroup = new THREE.Group();
        const quat = new THREE.Quaternion().setFromUnitVectors(upVec, dir);
        arrowGroup.quaternion.copy(quat);

        const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.016, shaftLen, 10), arrowMat);
        shaft.position.y = shaftLen / 2;
        arrowGroup.add(shaft);

        const tip = new THREE.Mesh(new THREE.ConeGeometry(0.052, tipLen, 12), arrowMat);
        tip.position.y = shaftLen + tipLen / 2;
        arrowGroup.add(tip);

        const dot = new THREE.Mesh(arrowDotGeo, arrowDotMat);
        dot.position.y = dist;
        arrowGroup.add(dot);

        anchor.add(arrowGroup);
      }
    }

    const hitMesh = new THREE.Mesh(hitSphereGeo, hitInvisibleMat);
    hitMesh.userData.infoId = cfg.id;
    anchor.add(hitMesh);
    infoHitTargets.push(hitMesh);

    const cardTex = createInfoCardTexture(cfg.title, cfg.lines, cfg.accentColor);
    const cardSprite = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: cardTex,
        transparent: true,
        opacity: 0,
        depthTest: true,
        depthWrite: false,
        toneMapped: false
      })
    );
    cardSprite.scale.set(2.45, 1.12, 1);
    cardSprite.visible = false;
    cardSprite.renderOrder = 20;
    // Todas las fichas se posicionan en espacio mundo para mantener verticalidad y evitar cortes con la geometría
    scene.add(cardSprite);

    infoPoints.push({
      id: cfg.id,
      step: cfg.step || 0,
      anchor,
      markerSprite,
      texDefault,
      texActive,
      cardSprite,
      cardOffsetY: cfg.cardOffsetY || 1.05,
      worldUpright: !!cfg.worldUpright,
      openAmount: 0,
      lingerTimer: 0,
      isHighlighted: false
    });
  }

  createInteractiveInfoPoint({
    id: 'long_1a',
    label: '1A',
    title: 'Costura longitudinal 1A (TE-01 · Virola V1)',
    lines: [
      '• Une los bordes de la chapa tras el cilindrado de V1.',
      '• Se suelda antes de montar el conjunto en el virador.',
      '• Contrapeada 180° respecto a 1B para evitar crucetas.'
    ],
    accentColor: '#f59e0b',
    parentObj: virolaGroup,
    localPos: new THREE.Vector3(-SHELL.length * 0.25, 0, SHELL.radius + 0.62),
    arrowTargetLocal: new THREE.Vector3(-SHELL.length * 0.25, 0, SHELL.radius + 0.02),
    cardOffsetY: 1.05,
    step: 1,
    worldUpright: true
  });

  createInteractiveInfoPoint({
    id: 'long_1b',
    label: '1B',
    title: 'Costura longitudinal 1B (TE-01 · Virola V2)',
    lines: [
      '• Desfasada 180° frente a 1A (sin cruce de cordones).',
      '• Evita concentración de tensiones residuales y defectos.',
      '• Entra por la rampa para observar también la raíz interior.'
    ],
    accentColor: '#f59e0b',
    parentObj: virolaGroup,
    localPos: new THREE.Vector3(SHELL.length * 0.25, 0, -(SHELL.radius + 0.62)),
    arrowTargetLocal: new THREE.Vector3(SHELL.length * 0.25, 0, -(SHELL.radius + 0.02)),
    cardOffsetY: 1.05,
    step: 1,
    worldUpright: true
  });

  createInteractiveInfoPoint({
    id: 'circ_2',
    label: '2',
    title: 'Costura Circunferencial · SAW en PA / 1G',
    lines: [
      '• Une V1 y V2 alrededor de todo el perímetro (360°).',
      '• El virador mantiene el baño siempre arriba (plano PA / 1G).',
      '• Arco sumergido bajo fundente: alta deposición y sin salpicaduras.'
    ],
    accentColor: '#38bdf8',
    parentObj: machineRoot,
    localPos: new THREE.Vector3(0.45, shellCenterY + SHELL.radius + 0.68, 0.82),
    arrowTargetLocal: new THREE.Vector3(0, shellCenterY + SHELL.radius + 0.04, 0.04),
    cardOffsetY: 1.05,
    step: 2
  });

  createInteractiveInfoPoint({
    id: 'column_3',
    label: '3',
    title: 'La Columna (Manipulador Columna y Brazo)',
    lines: [
      '• Posiciona el cabezal SAW fijo sobre la generatriz superior.',
      '• Carro elevador motorizado que se adapta al Ø de la virola.',
      '• Alimentada por la fuente de potencia SAW de 1000 A (DC+).'
    ],
    accentColor: '#eab308',
    parentObj: machineRoot,
    localPos: new THREE.Vector3(-0.35, boomY + 0.35, colZ + 1.15),
    cardOffsetY: 1.05,
    step: 3
  });

  createInteractiveInfoPoint({
    id: 'unit_drive',
    label: 'UM',
    title: 'Unidad Motriz del Virador',
    lines: [
      '• Motorreductor y eje sincronizador bajo que accionan los rodillos.',
      '• Transmite el movimiento a la virola por fricción controlada.',
      '• Permite regular velocidad de avance (cm/min) y sentido de giro.'
    ],
    accentColor: '#f59e0b',
    parentObj: machineRoot,
    localPos: new THREE.Vector3(-SHELL.unitX - 0.55, 1.38, rollerHalfSpanZ + 0.35),
    cardOffsetY: 1.05,
    step: 3
  });

  createInteractiveInfoPoint({
    id: 'unit_idle',
    label: 'UL',
    title: 'Unidad Loca / Apoyo (Sin Motor)',
    lines: [
      '• Soporta el peso de la virola y acompaña el giro libremente.',
      '• Distancia entre rodillos regulable según el Ø de la virola.',
      '• Ángulo óptimo de apoyo: 45°–60° (evita vuelco o abolladura).'
    ],
    accentColor: '#38bdf8',
    parentObj: machineRoot,
    localPos: new THREE.Vector3(SHELL.unitX + 0.32, 1.38, rollerHalfSpanZ + 0.38),
    cardOffsetY: 1.05,
    step: 3
  });

  createInteractiveInfoPoint({
    id: 'dim_4',
    label: 'Ø',
    title: 'Datos de Taller · Virola de Torre Eólica',
    lines: [
      '• Diámetro típico: Ø 3,30–4,50 m · Espesor: 25–60 mm (S355).',
      '• Peso habitual por tramo: 15–40 toneladas (puente grúa 50 t).',
      '• Ángulo óptimo de apoyo sobre rodillos: 45° a 60° (aquí 48°).'
    ],
    accentColor: '#38bdf8',
    parentObj: machineRoot,
    localPos: new THREE.Vector3(SHELL.length / 2 + 0.35, shellCenterY + 1.25, 0.95),
    cardOffsetY: 1.05,
    step: 4
  });

  createInteractiveInfoPoint({
    id: 'bevel_u',
    label: 'U',
    title: 'Acopio TE-01 (V3–V5) · Bisel en Doble U',
    lines: [
      '• Virolas identificadas para el proyecto Torre Eólica TE-01.',
      '• Bisel en doble U (tulipa) para grandes espesores (> 25 mm).',
      '• Reduce volumen de aporte y equilibra deformaciones.'
    ],
    accentColor: '#38bdf8',
    parentObj: scene,
    localPos: new THREE.Vector3(storageZoneCenter.x + 1.65, SHELL.radius + 1.35, storageZoneCenter.z + 4.4),
    cardOffsetY: 1.05,
    step: 5
  });

  createInteractiveInfoPoint({
    id: 'conical_vt1',
    label: 'C',
    title: 'Virola Troncocónica (TE-01 · V6)',
    lines: [
      '• Tramo superior de transición: Ø 3,30 m → Ø 1,96 m.',
      '• Se conforma a partir de un desarrollo de chapa en abanico.',
      '• Apoyada sobre tacos nivelados y biselada en doble U.'
    ],
    accentColor: '#f59e0b',
    parentObj: scene,
    localPos: new THREE.Vector3(storageZoneCenter.x + 1.70, SHELL.radius + 1.35, storageZoneCenter.z + 9.0),
    cardOffsetY: 1.05,
    step: 5
  });

  createInteractiveInfoPoint({
    id: 'ndt_ut',
    label: 'UT',
    title: 'Control de Calidad · Ensayos END (UT / RT)',
    lines: [
      '• Inspección 100 % por Ultrasonidos (UT) y/o Radiografía (RT).',
      '• Verifica ausencia de fisuras, poros y falta de fusión interna.',
      '• Imprescindible antes de liberar cada virola del Proyecto TE-01.'
    ],
    accentColor: '#22c55e',
    parentObj: scene,
    localPos: new THREE.Vector3(storageZoneCenter.x + 1.85, 1.68, storageZoneCenter.z + 2.25),
    cardOffsetY: 1.05,
    step: 5
  });

  createInteractiveInfoPoint({
    id: 'plates_bevel',
    label: 'P',
    title: 'Planchas Pre-conformado (TE-01) · Tulipa',
    lines: [
      '• Chapas planas S355 apiladas sobre tacos antes de cilindrar.',
      '• Cantos fresados en doble U (tulipa) con talón central.',
      '• Garantiza penetración completa y menor consumo de hilo.'
    ],
    accentColor: '#22c55e',
    parentObj: scene,
    localPos: new THREE.Vector3(platesZoneCenter.x + 1.72, 2.05, platesZoneCenter.z),
    cardOffsetY: 1.05,
    step: 6
  });

  createInteractiveInfoPoint({
    id: 'project_model',
    label: 'M',
    title: 'Proyecto TE-01 · Maqueta y Plano de Taller',
    lines: [
      '• Resultado final: las 6 virolas (V1–V6) forman la torre.',
      '• En amarillo: tramos V1+V2 soldándose ahora en el virador.',
      '• Consulta el atril para ver cotas, trazabilidad y bisel.'
    ],
    accentColor: '#10b981',
    parentObj: scene,
    localPos: new THREE.Vector3(modelZoneCenter.x - 1.35, 2.35, modelZoneCenter.z - 0.9),
    cardOffsetY: 1.05,
    step: 7
  });

  const _worldPos = new THREE.Vector3();
  const _camPos = new THREE.Vector3();
  const _toCam = new THREE.Vector3();

  function updateInfoPoints(dt, state, xrHoveredInfoIds, camera) {
    let anyCardOpen = false;
    let dimVisible = false;
    let supportAngleVisible = false;
    let sawCutawayActive = false;

    camera.getWorldPosition(_camPos);
    const scaleFactor = state.vrScaleMode === 'model' ? 0.42 : 1.0;

    for (let i = 0; i < infoPoints.length; i++) {
      const pt = infoPoints[i];
      const isPointed = (state.hoveredInfoId === pt.id) || xrHoveredInfoIds.has(pt.id);
      const isPinned = (state.pinnedInfoId === pt.id);
      const isGuideTarget = (!state.quizActive && state.guideStep > 0 && pt.step === state.guideStep);

      if (isPointed) {
        pt.lingerTimer = 0.28;
      } else if (pt.lingerTimer > 0) {
        pt.lingerTimer = Math.max(0, pt.lingerTimer - dt);
      }

      const shouldOpen = state.quizActive
        ? isPinned
        : (isPointed || pt.lingerTimer > 0 || isPinned || isGuideTarget);

      pt.openAmount += ((shouldOpen ? 1 : 0) - pt.openAmount) * Math.min(1, dt * 11);

      pt.anchor.getWorldPosition(_worldPos);
      const dist = _worldPos.distanceTo(_camPos);

      // Atenuación suave de marcadores lejanos (menos ruido visual en la nave)
      const distFade = (isGuideTarget || isPinned || isPointed || state.quizActive)
        ? 1.0
        : THREE.MathUtils.clamp(1.0 - (dist - 16.0) / 10.0, 0.28, 1.0);
      pt.markerSprite.material.opacity = distFade;

      // Escala adaptativa moderada para legibilidad cómoda tanto cerca como a media distancia
      const markerScale = THREE.MathUtils.clamp(0.42 + dist * 0.016, 0.44, 0.72);
      pt.markerSprite.scale.set(markerScale, markerScale, 1);

      const showCard = pt.openAmount > 0.03;
      pt.cardSprite.visible = showCard;
      if (showCard) {
        pt.cardSprite.material.opacity = pt.openAmount;
        const sc = (0.78 + 0.22 * pt.openAmount) * THREE.MathUtils.clamp(0.75 + dist * 0.038, 0.78, 1.18) * scaleFactor;
        pt.cardSprite.scale.set(2.35 * sc, 1.08 * sc, 1);

        // Acercamos ligeramente la ficha hacia el observador para evitar que corte con la chapa manteniendo depthTest: true
        _toCam.subVectors(_camPos, _worldPos);
        _toCam.y = 0;
        if (_toCam.lengthSq() > 0.0001) _toCam.normalize();
        const pullForward = Math.min(0.45, dist * 0.14);
        pt.cardSprite.position.set(
          _worldPos.x + _toCam.x * pullForward,
          _worldPos.y + pt.cardOffsetY * scaleFactor,
          _worldPos.z + _toCam.z * pullForward
        );
      }

      const wantHighlight = shouldOpen || isPointed;
      if (pt.isHighlighted !== wantHighlight) {
        pt.isHighlighted = wantHighlight;
        pt.markerSprite.material.map = wantHighlight ? pt.texActive : pt.texDefault;
      }

      if (shouldOpen) {
        anyCardOpen = true;
        if (pt.id === 'dim_4') dimVisible = true;
        if (pt.id === 'unit_idle') supportAngleVisible = true;
        if (pt.id === 'circ_2') sawCutawayActive = true;
      }
    }

    return { anyCardOpen, dimVisible, supportAngleVisible, sawCutawayActive };
  }

  return { infoPoints, infoHitTargets, updateInfoPoints };
}
