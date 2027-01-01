import * as THREE from 'three';
import {
  SHELL,
  supportRad,
  rollerCenterY,
  rollerHalfSpanZ,
  shellCenterY,
  walkwayY
} from '../config.js';
import {
  createShellStencilTexture,
  createDynamicSawPowerDisplay,
  createVirolaLabelTexture
} from '../textures.js';
import {
  createDoubleUVirolaGeometry,
  createProgressiveWeldBeadGeometry,
  mergeStaticSubtree
} from '../geometry.js';

export function buildViradorMachine(scene, materials, safetyBeaconMats) {
  const machineRoot = new THREE.Group();
  scene.add(machineRoot);

  const rollerMeshes = [];
  const driveMotorAnchor = new THREE.Group();
  driveMotorAnchor.position.set(-SHELL.unitX - 0.68, 0.56, rollerHalfSpanZ);
  machineRoot.add(driveMotorAnchor);

  // =========================================================================
  // UNIDAD MOTRIZ (UM) Y UNIDAD LOCA (UL)
  // =========================================================================
  function buildTurningRollUnit(xPos, isDrive) {
    const unit = new THREE.Group();
    unit.position.set(xPos, 0, 0);
    machineRoot.add(unit);

    const baseBeam = new THREE.Mesh(
      new THREE.BoxGeometry(0.95, 0.36, rollerHalfSpanZ * 2 + 1.3),
      materials.viradorBlue
    );
    baseBeam.position.y = 0.18;
    baseBeam.castShadow = true;
    baseBeam.receiveShadow = true;
    unit.add(baseBeam);

    [-rollerHalfSpanZ, rollerHalfSpanZ].forEach((rz) => {
      const housing = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.62, 0.78), materials.viradorBlue);
      housing.position.set(0, 0.60, rz);
      housing.castShadow = true;
      unit.add(housing);

      const rollerGroup = new THREE.Group();
      rollerGroup.position.set(0, rollerCenterY, rz);
      unit.add(rollerGroup);

      const tire = new THREE.Mesh(
        new THREE.CylinderGeometry(SHELL.rollerRadius, SHELL.rollerRadius, SHELL.rollerWidth, 28),
        materials.rollerRubber
      );
      tire.rotation.z = Math.PI / 2;
      tire.castShadow = true;
      rollerGroup.add(tire);

      const rim = new THREE.Mesh(
        new THREE.CylinderGeometry(SHELL.rollerRadius * 0.64, SHELL.rollerRadius * 0.64, SHELL.rollerWidth + 0.02, 20),
        materials.steelBeam
      );
      rim.rotation.z = Math.PI / 2;
      rollerGroup.add(rim);

      const spoke = new THREE.Mesh(
        new THREE.BoxGeometry(SHELL.rollerWidth + 0.04, SHELL.rollerRadius * 1.1, 0.06),
        materials.motorYellow
      );
      rollerGroup.add(spoke);

      rollerMeshes.push(rollerGroup);
    });

    if (isDrive) {
      const syncShaft = new THREE.Mesh(
        new THREE.CylinderGeometry(0.065, 0.065, rollerHalfSpanZ * 2, 14),
        materials.machinedBevel
      );
      syncShaft.rotation.x = Math.PI / 2;
      syncShaft.position.set(0, 0.42, 0);
      unit.add(syncShaft);

      const motorBody = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.24, 0.72, 18), materials.motorYellow);
      motorBody.rotation.z = Math.PI / 2;
      motorBody.position.set(-0.68, 0.56, rollerHalfSpanZ);
      motorBody.castShadow = true;
      unit.add(motorBody);

      const gearbox = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.44, 0.42), materials.darkSteel);
      gearbox.position.set(-0.42, 0.56, rollerHalfSpanZ);
      unit.add(gearbox);
    }
  }

  buildTurningRollUnit(-SHELL.unitX, true);
  buildTurningRollUnit(SHELL.unitX, false);

  // =========================================================================
  // VIROLA PRINCIPAL (TE-01 · V1 + V2)
  // =========================================================================
  const virolaGroup = new THREE.Group();
  virolaGroup.position.set(0, shellCenterY, 0);
  machineRoot.add(virolaGroup);

  const mainShellGeo = createDoubleUVirolaGeometry(SHELL.radius, SHELL.wallThickness, SHELL.length);
  const mainShellMesh = new THREE.Mesh(mainShellGeo, materials.virolaSteel);
  mainShellMesh.castShadow = true;
  mainShellMesh.receiveShadow = true;
  virolaGroup.add(mainShellMesh);

  [-SHELL.length / 2 + 0.015, SHELL.length / 2 - 0.015].forEach((ex) => {
    const endRing = new THREE.Mesh(
      new THREE.TorusGeometry(SHELL.radius - SHELL.wallThickness * 0.5, SHELL.wallThickness * 0.5, 12, 52),
      materials.machinedBevel
    );
    endRing.rotation.y = Math.PI / 2;
    endRing.position.x = ex;
    virolaGroup.add(endRing);
  });

  function addCurvedShellStencil(xCenter, projectCode, shellCode, details) {
    const tex = createShellStencilTexture(projectCode, shellCode, details);
    const mat = new THREE.MeshBasicMaterial({ map: tex, transparent: true, side: THREE.DoubleSide });
    [0.62, 0.62 + Math.PI].forEach((rotOffset) => {
      const patchGeo = new THREE.CylinderGeometry(
        SHELL.radius + 0.014,
        SHELL.radius + 0.014,
        1.42,
        20,
        1,
        true,
        -0.36,
        0.72
      );
      patchGeo.rotateZ(-Math.PI / 2);
      const patch = new THREE.Mesh(patchGeo, mat);
      patch.position.x = xCenter;
      patch.rotation.x = rotOffset;
      virolaGroup.add(patch);
    });
  }

  addCurvedShellStencil(-SHELL.length * 0.25, 'PROYECTO TE-01', 'VIROLA V1', 'S355J2 · Ø 3,30 m · e=60');
  addCurvedShellStencil(SHELL.length * 0.25, 'PROYECTO TE-01', 'VIROLA V2', 'S355J2 · Ø 3,30 m · e=60');

  const matLongSeam = new THREE.MeshStandardMaterial({
    color: 0xf59e0b,
    emissive: 0xb45309,
    emissiveIntensity: 0.35,
    roughness: 0.35,
    metalness: 0.65
  });

  const seam1AOut = new THREE.Mesh(new THREE.BoxGeometry(SHELL.length * 0.49, 0.045, 0.032), matLongSeam);
  seam1AOut.position.set(-SHELL.length * 0.25, 0, SHELL.radius + 0.008);
  virolaGroup.add(seam1AOut);
  const seam1AIn = new THREE.Mesh(new THREE.BoxGeometry(SHELL.length * 0.49, 0.040, 0.024), matLongSeam);
  seam1AIn.position.set(-SHELL.length * 0.25, 0, SHELL.radius - SHELL.wallThickness - 0.006);
  virolaGroup.add(seam1AIn);

  const seam1BOut = new THREE.Mesh(new THREE.BoxGeometry(SHELL.length * 0.49, 0.045, 0.032), matLongSeam);
  seam1BOut.position.set(SHELL.length * 0.25, 0, -(SHELL.radius + 0.008));
  virolaGroup.add(seam1BOut);
  const seam1BIn = new THREE.Mesh(new THREE.BoxGeometry(SHELL.length * 0.49, 0.040, 0.024), matLongSeam);
  seam1BIn.position.set(SHELL.length * 0.25, 0, -(SHELL.radius - SHELL.wallThickness - 0.006));
  virolaGroup.add(seam1BIn);

  const circGroove = new THREE.Mesh(
    new THREE.TorusGeometry(SHELL.radius + 0.004, 0.026, 12, 64),
    materials.darkSteel
  );
  circGroove.rotation.y = Math.PI / 2;
  virolaGroup.add(circGroove);

  const innerRootRing = new THREE.Mesh(
    new THREE.TorusGeometry(SHELL.radius - SHELL.wallThickness - 0.005, 0.020, 10, 56),
    new THREE.MeshStandardMaterial({
      color: 0xfb923c,
      emissive: 0x9a3412,
      emissiveIntensity: 0.3,
      roughness: 0.4,
      metalness: 0.6
    })
  );
  innerRootRing.rotation.y = Math.PI / 2;
  virolaGroup.add(innerRootRing);

  // Cordón progresivo SAW pre-asignado (cero GC / cero recreación por frame)
  const matWeldBead = new THREE.MeshStandardMaterial({
    color: 0xfde047,
    emissive: 0xd97706,
    emissiveIntensity: 0.45,
    roughness: 0.3,
    metalness: 0.75
  });
  const weldBeadGeo = createProgressiveWeldBeadGeometry(SHELL.radius + 0.015, 0.028, 12, 96);
  const weldBeadMesh = new THREE.Mesh(weldBeadGeo, matWeldBead);
  weldBeadMesh.userData.noMerge = true;
  virolaGroup.add(weldBeadMesh);

  function updateWeldBeadProgress(progress) {
    const tubularSegments = weldBeadGeo.userData.tubularSegments;
    const indicesPerStep = weldBeadGeo.userData.indicesPerStep;
    const clamped = THREE.MathUtils.clamp(progress, 0.03, 1.0);
    const activeSteps = Math.max(3, Math.round(clamped * tubularSegments));
    weldBeadGeo.setDrawRange(0, activeSteps * indicesPerStep);
  }
  updateWeldBeadProgress(0.25);

  // Fusionar costuras/anillos estáticos dentro de virolaGroup (excluyendo cordón dinámico y mallas sombra)
  mergeStaticSubtree(virolaGroup, [weldBeadMesh, mainShellMesh]);

  // Luz suave de inspección interior dentro de la virola (calibrada para Three.js r170 físico)
  const interiorLight = new THREE.PointLight(0xfef3c7, 3.6, 9.0, 1.2);
  interiorLight.position.set(0.6, shellCenterY + 0.35, 0);
  machineRoot.add(interiorLight);

  // Flechas de sentido de giro por fricción
  function createTurnArrow(colorHex, scaleVal) {
    const g = new THREE.Group();
    const mat = new THREE.MeshBasicMaterial({ color: colorHex });
    const arc = new THREE.Mesh(new THREE.TorusGeometry(0.42 * scaleVal, 0.032 * scaleVal, 8, 22, Math.PI * 0.75), mat);
    g.add(arc);
    const tip = new THREE.Mesh(new THREE.ConeGeometry(0.095 * scaleVal, 0.22 * scaleVal, 12), mat);
    tip.position.set(-0.30 * scaleVal, 0.30 * scaleVal, 0);
    tip.rotation.z = Math.PI * 0.75;
    g.add(tip);
    mergeStaticSubtree(g);
    return g;
  }

  const virolaTurnArrow = createTurnArrow(0x38bdf8, 1.15);
  virolaTurnArrow.position.set(SHELL.length / 2 + 0.14, shellCenterY + 0.65, 0);
  virolaTurnArrow.rotation.y = Math.PI / 2;
  machineRoot.add(virolaTurnArrow);

  const rollerTurnArrow = createTurnArrow(0xfacc15, 0.68);
  rollerTurnArrow.position.set(SHELL.unitX + 0.38, rollerCenterY, rollerHalfSpanZ);
  rollerTurnArrow.rotation.y = Math.PI / 2;
  machineRoot.add(rollerTurnArrow);

  // =========================================================================
  // "LA COLUMNA" (MANIPULADOR COLUMNA Y BRAZO) + CABEZAL SAW + FUENTE
  // =========================================================================
  const sawGroup = new THREE.Group();
  machineRoot.add(sawGroup);

  const colZ = -(SHELL.radius + 2.15);
  const colHeight = shellCenterY + SHELL.radius + 1.85;

  const colBase = new THREE.Mesh(new THREE.BoxGeometry(1.45, 0.32, 1.45), materials.darkSteel);
  colBase.position.set(0, 0.16, colZ);
  colBase.castShadow = true;
  sawGroup.add(colBase);

  const colMast = new THREE.Mesh(new THREE.BoxGeometry(0.68, colHeight, 0.68), materials.viradorBlue);
  colMast.position.set(0, colHeight / 2, colZ);
  colMast.castShadow = true;
  sawGroup.add(colMast);

  const colRail = new THREE.Mesh(new THREE.BoxGeometry(0.16, colHeight - 0.6, 0.10), materials.machinedBevel);
  colRail.position.set(0, colHeight / 2, colZ + 0.38);
  sawGroup.add(colRail);

  const boomY = shellCenterY + SHELL.radius + 0.72;
  const carriage = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.85, 0.92), materials.motorYellow);
  carriage.position.set(0, boomY, colZ + 0.10);
  carriage.castShadow = true;
  sawGroup.add(carriage);

  const boomLen = Math.abs(colZ) + 0.35;
  const boom = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.36, boomLen), materials.steelBeam);
  boom.position.set(0, boomY, colZ / 2 + 0.18);
  boom.castShadow = true;
  sawGroup.add(boom);

  const headGroup = new THREE.Group();
  headGroup.position.set(0, shellCenterY + SHELL.radius, 0);
  sawGroup.add(headGroup);

  const torchMount = new THREE.Mesh(new THREE.BoxGeometry(0.30, 0.52, 0.30), materials.darkSteel);
  torchMount.position.set(0, 0.45, 0);
  headGroup.add(torchMount);

  const fluxHopper = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.08, 0.46, 16), materials.motorYellow);
  fluxHopper.position.set(0, 0.62, 0.28);
  headGroup.add(fluxHopper);

  const fluxTube = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.38, 10), materials.darkSteel);
  fluxTube.position.set(0, 0.22, 0.15);
  fluxTube.rotation.x = 0.45;
  headGroup.add(fluxTube);

  const wireNozzle = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.014, 0.24, 12), materials.machinedBevel);
  wireNozzle.position.set(0, 0.12, 0);
  headGroup.add(wireNozzle);

  // Bobina de hilo cobreado SAW Ø 4,0 mm sobre el brazo + hilo descendiendo al cabezal
  const spoolGroup = new THREE.Group();
  spoolGroup.position.set(0.32, boomY + 0.14, -0.58);
  sawGroup.add(spoolGroup);
  const spoolFlangeL = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.24, 0.025, 20), materials.darkSteel);
  spoolFlangeL.rotation.z = Math.PI / 2;
  spoolFlangeL.position.x = -0.10;
  spoolGroup.add(spoolFlangeL);
  const spoolFlangeR = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.24, 0.025, 20), materials.darkSteel);
  spoolFlangeR.rotation.z = Math.PI / 2;
  spoolFlangeR.position.x = 0.10;
  spoolGroup.add(spoolFlangeR);
  const spoolWire = new THREE.Mesh(new THREE.CylinderGeometry(0.20, 0.20, 0.18, 20), materials.copperWire);
  spoolWire.rotation.z = Math.PI / 2;
  spoolGroup.add(spoolWire);

  // Hilo cobreado guiado desde la bobina hasta la boquilla del cabezal SAW
  const wireCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.32, boomY + 0.04, -0.42),
    new THREE.Vector3(0.14, boomY - 0.10, -0.14),
    new THREE.Vector3(0.0, shellCenterY + SHELL.radius + 0.42, 0.0),
    new THREE.Vector3(0.0, shellCenterY + SHELL.radius + 0.02, 0.0)
  ]);
  const wireMesh = new THREE.Mesh(new THREE.TubeGeometry(wireCurve, 18, 0.008, 6, false), materials.copperWire);
  sawGroup.add(wireMesh);

  // Mangueras pesadas de potencia y masa desde la fuente 1000 A hasta La Columna
  [0, 1].forEach((ci) => {
    const cableCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-1.18, 1.12 - ci * 0.18, colZ + 0.15),
      new THREE.Vector3(-0.78, 0.45 + ci * 0.10, colZ + 0.22),
      new THREE.Vector3(-0.34, 1.10 + ci * 0.22, colZ + 0.26),
      new THREE.Vector3(-0.12, boomY - 0.22, colZ + 0.36)
    ]);
    const cableMesh = new THREE.Mesh(new THREE.TubeGeometry(cableCurve, 18, 0.028, 8, false), materials.cableRubber);
    sawGroup.add(cableMesh);
  });

  // Montículo de fundente granulado (se vuelve translúcido en modo Corte SAW al abrir el marcador 2)
  const fluxMoundMat = new THREE.MeshStandardMaterial({
    color: 0x475569,
    roughness: 0.95,
    transparent: true,
    opacity: 0.98
  });
  const fluxMound = new THREE.Mesh(new THREE.ConeGeometry(0.15, 0.078, 16), fluxMoundMat);
  fluxMound.position.set(0, 0.036, 0);
  fluxMound.userData.noMerge = true;
  headGroup.add(fluxMound);

  // Núcleo del arco sumergido y baño fundido (visible con claridad en vista Corte bajo el fundente)
  const arcCoreMat = new THREE.MeshBasicMaterial({
    color: 0xfff7ed,
    transparent: true,
    opacity: 0.0,
    toneMapped: false
  });
  const arcCoreMesh = new THREE.Mesh(new THREE.SphereGeometry(0.034, 12, 12), arcCoreMat);
  arcCoreMesh.position.set(0, 0.028, 0);
  arcCoreMesh.userData.noMerge = true;
  headGroup.add(arcCoreMesh);

  const moltenPoolMat = new THREE.MeshBasicMaterial({
    color: 0xff6b00,
    transparent: true,
    opacity: 0.0,
    toneMapped: false
  });
  const moltenPoolMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.072, 0.085, 0.012, 16), moltenPoolMat);
  moltenPoolMesh.position.set(0, 0.009, 0);
  moltenPoolMesh.userData.noMerge = true;
  headGroup.add(moltenPoolMesh);

  const arcGlowMat = new THREE.MeshBasicMaterial({ color: 0xffb703, transparent: true, opacity: 0.88, toneMapped: false });
  const arcGlowMesh = new THREE.Mesh(new THREE.SphereGeometry(0.075, 14, 14), arcGlowMat);
  arcGlowMesh.position.set(0, 0.03, 0);
  arcGlowMesh.userData.noMerge = true;
  headGroup.add(arcGlowMesh);

  // Partículas ligeras: gránulos de fundente cayendo + leve vapor térmico del cordón (1 draw call)
  const PARTICLE_COUNT = 32;
  const partPositions = new Float32Array(PARTICLE_COUNT * 3);
  const partSeeds = new Float32Array(PARTICLE_COUNT);
  for (let i = 0; i < PARTICLE_COUNT; i++) {
    partSeeds[i] = Math.random();
    partPositions[i * 3] = 0;
    partPositions[i * 3 + 1] = 0.05;
    partPositions[i * 3 + 2] = 0;
  }
  const partGeo = new THREE.BufferGeometry();
  partGeo.setAttribute('position', new THREE.BufferAttribute(partPositions, 3));
  const partMat = new THREE.PointsMaterial({
    color: 0xfde68a,
    size: 0.022,
    transparent: true,
    opacity: 0.68,
    depthWrite: false,
    toneMapped: false
  });
  const sawParticles = new THREE.Points(partGeo, partMat);
  sawParticles.userData.noMerge = true;
  headGroup.add(sawParticles);

  function updateSawParticles(elapsed, isRunning, isCutaway, dt) {
    // Transición suave del corte transparente del fundente cuando el marcador 2 está abierto
    const targetFluxOpacity = isCutaway ? 0.26 : 0.98;
    fluxMoundMat.opacity += (targetFluxOpacity - fluxMoundMat.opacity) * Math.min(1, dt * 8);
    const targetCoreOp = (isRunning && isCutaway) ? 0.95 : 0.0;
    const targetPoolOp = (isRunning && isCutaway) ? 0.85 : 0.0;
    arcCoreMat.opacity += (targetCoreOp - arcCoreMat.opacity) * Math.min(1, dt * 10);
    moltenPoolMat.opacity += (targetPoolOp - moltenPoolMat.opacity) * Math.min(1, dt * 10);

    sawParticles.visible = isRunning;
    if (!isRunning) return;

    for (let i = 0; i < PARTICLE_COUNT; i++) {
      const seed = partSeeds[i];
      if (i < 16) {
        // Gránulos cayendo desde el tubo de fundente al montículo
        const phase = (elapsed * 2.1 + seed) % 1.0;
        partPositions[i * 3] = (seed - 0.5) * 0.04;
        partPositions[i * 3 + 1] = 0.20 * (1 - phase) + 0.03;
        partPositions[i * 3 + 2] = 0.12 * (1 - phase) + ((i % 3) - 1) * 0.015;
      } else {
        // Leve penacho térmico ascendente tras el fundente (sin salpicaduras)
        const phase = (elapsed * 0.75 + seed) % 1.0;
        partPositions[i * 3] = Math.sin(elapsed * 2.5 + seed * 12) * 0.05 * phase;
        partPositions[i * 3 + 1] = 0.05 + phase * 0.42;
        partPositions[i * 3 + 2] = -0.05 - phase * 0.14 + Math.cos(elapsed * 2 + seed * 9) * 0.03;
      }
    }
    partGeo.attributes.position.needsUpdate = true;
  }

  const arcLight = new THREE.PointLight(0xff9f1c, 6.0, 5.5, 1.4);
  arcLight.position.set(0, 0.18, 0);
  headGroup.add(arcLight);

  const hotBeadMat = new THREE.MeshBasicMaterial({ color: 0xff5400, transparent: true, opacity: 0.85, toneMapped: false });
  const hotBeadMesh = new THREE.Mesh(
    new THREE.TorusGeometry(SHELL.radius + 0.018, 0.029, 10, 18, 0.28),
    hotBeadMat
  );
  hotBeadMesh.rotation.y = Math.PI / 2;
  hotBeadMesh.position.set(0, shellCenterY, 0);
  hotBeadMesh.userData.noMerge = true;
  machineRoot.add(hotBeadMesh);

  // Costra de escoria SAW solidificada tras el cordón caliente (se levanta dejando ver el metal brillante)
  const slagCrustMesh = new THREE.Mesh(
    new THREE.TorusGeometry(SHELL.radius + 0.030, 0.024, 8, 18, 0.34),
    materials.slagMat
  );
  slagCrustMesh.rotation.y = Math.PI / 2;
  slagCrustMesh.position.set(0, shellCenterY, 0);
  slagCrustMesh.userData.noMerge = true;
  machineRoot.add(slagCrustMesh);

  const powerUnit = new THREE.Mesh(new THREE.BoxGeometry(1.15, 1.35, 0.95), materials.viradorBlue);
  powerUnit.position.set(-1.65, 0.675, colZ);
  powerUnit.castShadow = true;
  sawGroup.add(powerUnit);

  const sawPowerDisplay = createDynamicSawPowerDisplay();
  const powerDisplay = new THREE.Mesh(
    new THREE.PlaneGeometry(0.95, 0.48),
    new THREE.MeshBasicMaterial({ map: sawPowerDisplay.texture, toneMapped: false })
  );
  powerDisplay.position.set(-1.65, 0.92, colZ + 0.485);
  powerDisplay.userData.noMerge = true;
  sawGroup.add(powerDisplay);

  const topBeaconMat = new THREE.MeshStandardMaterial({
    color: 0xf59e0b,
    emissive: 0xf59e0b,
    emissiveIntensity: 0.9,
    roughness: 0.25
  });
  const topBeacon = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.09, 0.18, 14), topBeaconMat);
  topBeacon.position.set(0, colHeight + 0.10, colZ);
  topBeacon.userData.noMerge = true;
  sawGroup.add(topBeacon);
  safetyBeaconMats.push(topBeaconMat);

  mergeStaticSubtree(sawGroup, [fluxMound, arcCoreMesh, moltenPoolMesh, arcGlowMesh, sawParticles, topBeacon]);

  // =========================================================================
  // RAMPA Y PASARELA INTERIOR FIJA PARA ENTRAR DENTRO DE LA VIROLA
  // =========================================================================
  const rampGroup = new THREE.Group();
  machineRoot.add(rampGroup);

  const innerDeckLen = 5.4;
  const innerDeck = new THREE.Mesh(new THREE.BoxGeometry(innerDeckLen, 0.10, 1.18), materials.walkway);
  innerDeck.position.set(0.65, walkwayY - 0.05, 0);
  innerDeck.receiveShadow = true;
  rampGroup.add(innerDeck);

  const landing = new THREE.Mesh(new THREE.BoxGeometry(1.35, 0.10, 1.35), materials.walkway);
  landing.position.set(3.95, walkwayY - 0.05, 0);
  landing.receiveShadow = true;
  rampGroup.add(landing);

  [-0.55, 0.55].forEach((lz) => {
    const leg = new THREE.Mesh(new THREE.BoxGeometry(0.10, walkwayY, 0.10), materials.darkSteel);
    leg.position.set(4.48, walkwayY / 2, lz);
    rampGroup.add(leg);
  });

  const rampRun = 2.40;
  const rampHyp = Math.hypot(rampRun, walkwayY);
  const rampAngle = Math.atan2(walkwayY, rampRun);
  const rampSlope = new THREE.Mesh(new THREE.BoxGeometry(rampHyp, 0.10, 1.35), materials.walkway);
  rampSlope.position.set(4.55 + rampRun / 2, walkwayY / 2 - 0.04, 0);
  rampSlope.rotation.z = -rampAngle;
  rampSlope.receiveShadow = true;
  rampGroup.add(rampSlope);

  [-0.64, 0.64].forEach((rz) => {
    const railPostTop = new THREE.Mesh(new THREE.BoxGeometry(0.06, 1.0, 0.06), materials.craneYellow);
    railPostTop.position.set(4.55, walkwayY + 0.5, rz);
    rampGroup.add(railPostTop);

    const railPostBot = new THREE.Mesh(new THREE.BoxGeometry(0.06, 1.0, 0.06), materials.craneYellow);
    railPostBot.position.set(6.90, 0.5, rz);
    rampGroup.add(railPostBot);

    const handrail = new THREE.Mesh(new THREE.BoxGeometry(rampHyp, 0.055, 0.055), materials.craneYellow);
    handrail.position.set(4.55 + rampRun / 2, walkwayY / 2 + 0.96, rz);
    handrail.rotation.z = -rampAngle;
    rampGroup.add(handrail);
  });

  mergeStaticSubtree(rampGroup);

  // =========================================================================
  // COTA 3D DINÁMICA DE DIÁMETRO (Ø 3,30 m)
  // =========================================================================
  const dimGroup = new THREE.Group();
  dimGroup.position.set(SHELL.length / 2 + 0.55, shellCenterY, 0);
  dimGroup.visible = false;
  machineRoot.add(dimGroup);

  const dimMat = new THREE.MeshBasicMaterial({ color: 0x38bdf8 });
  const dimLine = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, SHELL.radius * 2, 10), dimMat);
  dimGroup.add(dimLine);
  [-SHELL.radius, SHELL.radius].forEach((dy) => {
    const tick = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.04, 0.55), dimMat);
    tick.position.y = dy;
    dimGroup.add(tick);
  });
  mergeStaticSubtree(dimGroup);

  const dimBadge = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: createVirolaLabelTexture('Ø 3,30 m', 'e = 60 mm · 15–40 t', 'TORRE EÓLICA'),
      transparent: true
    })
  );
  dimBadge.scale.set(1.6, 0.8, 1);
  dimBadge.position.set(0.45, 0, 0.65);
  dimGroup.add(dimBadge);

  // =========================================================================
  // ARCO GEOMÉTRICO DEL ÁNGULO DE APOYO EN RODILLOS (48° · ÓPTIMO 45°–60°)
  // =========================================================================
  const supportAngleGroup = new THREE.Group();
  supportAngleGroup.position.set(SHELL.unitX + 0.36, shellCenterY, 0);
  supportAngleGroup.visible = false;
  machineRoot.add(supportAngleGroup);

  const angleLineMat = new THREE.LineBasicMaterial({ color: 0x38bdf8 });
  const dyRoller = rollerCenterY - shellCenterY;
  const leftRayGeo = new THREE.BufferGeometry().setFromPoints([
    new THREE.Vector3(0, 0, 0),
    new THREE.Vector3(0, dyRoller, -rollerHalfSpanZ)
  ]);
  const rightRayGeo = new THREE.BufferGeometry().setFromPoints([
    new THREE.Vector3(0, 0, 0),
    new THREE.Vector3(0, dyRoller, rollerHalfSpanZ)
  ]);
  const vertRayGeo = new THREE.BufferGeometry().setFromPoints([
    new THREE.Vector3(0, 0, 0),
    new THREE.Vector3(0, dyRoller - 0.15, 0)
  ]);
  supportAngleGroup.add(new THREE.Line(leftRayGeo, angleLineMat));
  supportAngleGroup.add(new THREE.Line(rightRayGeo, angleLineMat));
  supportAngleGroup.add(new THREE.Line(vertRayGeo, new THREE.LineBasicMaterial({ color: 0xfacc15 })));

  const arcPts = [];
  const arcR = 1.18;
  for (let i = 0; i <= 28; i++) {
    const ang = -supportRad + (2 * supportRad * i) / 28;
    arcPts.push(new THREE.Vector3(0, -arcR * Math.cos(ang), arcR * Math.sin(ang)));
  }
  supportAngleGroup.add(new THREE.Line(
    new THREE.BufferGeometry().setFromPoints(arcPts),
    new THREE.LineBasicMaterial({ color: 0xfacc15 })
  ));

  const angleBadge = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: createVirolaLabelTexture('α = 48°', 'Rango óptimo: 45°–60°', 'ÁNGULO DE APOYO'),
      transparent: true
    })
  );
  angleBadge.scale.set(1.55, 0.78, 1);
  angleBadge.position.set(0.18, -arcR - 0.35, 0);
  supportAngleGroup.add(angleBadge);

  return {
    machineRoot,
    virolaGroup,
    rollerMeshes,
    virolaTurnArrow,
    rollerTurnArrow,
    sawHeadAnchor: headGroup,
    driveMotorAnchor,
    arcLight,
    arcGlowMat,
    arcGlowMesh,
    hotBeadMesh,
    hotBeadMat,
    slagCrustMesh,
    dimGroup,
    supportAngleGroup,
    boomY,
    colZ,
    updateWeldBeadProgress,
    updateSawParticles,
    updatePowerDisplay: sawPowerDisplay.redraw
  };
}
