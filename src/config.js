import * as THREE from 'three';

export const QUIZ_TASKS = [
  { ids: ['long_1a', 'long_1b'], prompt: 'Señala una COSTURA LONGITUDINAL (1A o 1B)' },
  { ids: ['unit_idle'],          prompt: 'Señala la UNIDAD LOCA / APOYO del virador (UL)' },
  { ids: ['circ_2'],             prompt: 'Señala la COSTURA CIRCUNFERENCIAL SAW (2)' },
  { ids: ['conical_vt1'],        prompt: 'Señala la VIROLA TRONCOCÓNICA (C)' },
  { ids: ['plates_bevel'],       prompt: 'Señala las PLANCHAS CON BISEL EN DOBLE U (P)' }
];

// Dimensiones reales de taller (en metros)
export const SHELL = {
  radius: 1.65,          // Ø 3,30 m (virola de torre eólica)
  length: 6.20,          // 2 tramos ensamblados V1 + V2
  wallThickness: 0.06,   // 60 mm de espesor (acero S355J2)
  rollerRadius: 0.42,    // Rodillos industriales de poliuretano/acero
  rollerWidth: 0.34,
  unitX: 1.95,           // Separación longitudinal entre unidad motriz y loca
  supportAngleDeg: 48    // Ángulo óptimo de apoyo en rodillos (45°–60°)
};

export const HALL = {
  width: 38,
  depth: 48,
  height: 12
};

// Cotas mecánicas calculadas para evitar cualquier interferencia con la virola
export const supportRad = THREE.MathUtils.degToRad(SHELL.supportAngleDeg);
export const rollerCenterY = 0.92;
export const rollerHalfSpanZ = (SHELL.radius + SHELL.rollerRadius) * Math.sin(supportRad);
export const shellCenterY = rollerCenterY + (SHELL.radius + SHELL.rollerRadius) * Math.cos(supportRad);
export const walkwayY = shellCenterY - SHELL.radius + 0.16;

// Zonas clave dentro de la nave
export const storageZoneCenter = new THREE.Vector3(-11.2, 0, -9.2);
export const platesZoneCenter = new THREE.Vector3(-11.8, 0, 7.6);
export const modelZoneCenter = new THREE.Vector3(14.0, 0, 11.4);
export const lecternPos = new THREE.Vector3(11.3, 0, 9.6);

export function createInitialState() {
  return {
    running: true,
    direction: 1,          // 1 = horario, -1 = antihorario
    speedMode: 'normal',   // 'slow' | 'normal'
    soundEnabled: false,   // Silenciado por defecto para aulas con varios visores
    focusMode: false,      // Atenúa el entorno al abrir una ficha
    guideStep: 0,          // 0 = Libre, 1..7 = Pasos guiados
    quizActive: false,     // Modo Mini-reto de evaluación rápida
    quizIndex: 0,
    quizCompleted: false,
    vrScaleMode: 'real',   // 'real' (1:1 caminable) | 'model' (maqueta manipulable)
    arMode: false,         // Modo Realidad Mixta (Passthrough Quest 3)
    vrPanelSummoned: false,
    robotVisible: true,    // Mostrar / ocultar robot guía
    robotTourActive: false,// Paseo guiado activo por las 8 estaciones
    robotStatic: false,    // Quedarse estático en su posición actual
    robotMuted: false,     // Silenciar voz manteniendo subtítulos 3D y puntero
    robotStopIndex: 0,     // Estación actual del recorrido (0..7)
    utDefectMode: false,   // Alternar A-Scan UT: Conforme vs Falta de fusión (> DAC)
    virolaAngle: 0,
    weldProgress: 0.25,
    pinnedInfoId: null,
    hoveredInfoId: null
  };
}
