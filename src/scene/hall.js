import * as THREE from 'three';
import {
  HALL,
  SHELL,
  rollerHalfSpanZ,
  storageZoneCenter,
  platesZoneCenter,
  modelZoneCenter,
  lecternPos
} from '../config.js';
import {
  createHazardStripeTexture,
  createBannerTexture,
  createSafetySignTexture,
  createVirolaLabelTexture,
  createModelVirolaBadgeTexture,
  createBlueprintTexture,
  createDynamicUtScreen,
  createBevelComparisonPlaqueTexture,
  createWpsSheetTexture,
  createDimensionPillTexture
} from '../textures.js';
import {
  createDoubleUVirolaGeometry,
  createDoubleUBevelEndGeometry,
  createDoubleUConicalVirolaGeometry,
  createDoubleUPlateGeometry,
  mergeStaticSubtree
} from '../geometry.js';

export function buildIndustrialHall(scene, materials, safetyBeaconMats) {
  const hallGroup = new THREE.Group();
  scene.add(hallGroup);

  let craneGroup = null;
  let craneHazardRing = null;
  let craneHazardMat = null;
  let turbineRotor = null;

  function addContactShadow(parent, x, z, widthX, depthZ) {
    const shadow = new THREE.Mesh(
      new THREE.PlaneGeometry(widthX, depthZ),
      materials.contactShadow
    );
    shadow.rotation.x = -Math.PI / 2;
    shadow.position.set(x, 0.011, z);
    parent.add(shadow);
  }

  function addSafetyBeacon(parent, pos, colorHex = 0xf59e0b) {
    const mat = new THREE.MeshStandardMaterial({
      color: colorHex,
      emissive: colorHex,
      emissiveIntensity: 0.9,
      roughness: 0.25
    });
    const bulb = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.09, 0.18, 16), mat);
    bulb.position.copy(pos);
    bulb.userData.noMerge = true;
    parent.add(bulb);
    safetyBeaconMats.push(mat);
    return bulb;
  }

  function addFloorRect(x1, z1, x2, z2, y, material, receiveShadow = false) {
    const w = Math.abs(x2 - x1);
    const d = Math.abs(z2 - z1);
    if (w < 0.001 || d < 0.001) return;
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(w, d), material);
    mesh.rotation.x = -Math.PI / 2;
    mesh.position.set((x1 + x2) * 0.5, y, (z1 + z2) * 0.5);
    mesh.receiveShadow = receiveShadow;
    hallGroup.add(mesh);
  }

  function addCrosswalk(cx, cz, rotY, laneWidth) {
    const cwGroup = new THREE.Group();
    cwGroup.position.set(cx, 0.016, cz);
    cwGroup.rotation.y = rotY;
    hallGroup.add(cwGroup);

    for (let i = -2; i <= 2; i++) {
      const bar = new THREE.Mesh(new THREE.PlaneGeometry(laneWidth * 0.78, 0.20), materials.safetyYellow);
      bar.rotation.x = -Math.PI / 2;
      bar.position.z = i * 0.38;
      cwGroup.add(bar);
    }
  }

  function buildCleanSafetyWalkways() {
    const pw = 1.85;
    const hw = pw * 0.5;
    const bw = 0.12;
    const yGreen = 0.012;
    const yYellow = 0.015;

    // Coordenadas exactas de corredores (sin solapamientos ni Z-fighting)
    const xW1 = -6.4 - hw;
    const xW2 = -6.4 + hw;
    const xE1 = 9.2 - hw;
    const xE2 = 9.2 + hw;

    const zN1 = -18.5 - hw;
    const zN2 = -18.5 + hw;
    const zM1 = 6.2 - hw;
    const zM2 = 6.2 + hw;
    const zS1 = 18.5 - hw;
    const zS2 = 18.5 + hw;

    // Ramal de salida al portón (x = -2.4, ancho 2.2 m)
    const xEx1 = -3.50;
    const xEx2 = -1.30;
    const zExEnd = 23.6;

    // Ramal de acceso a la rampa interior (z = 0, ancho 1.5 m)
    const zR1 = -0.75;
    const zR2 = 0.75;
    const xRampStart = 6.90;

    // 1. Tramos verdes contiguos (encaje arista con arista, 0 solapamientos)
    addFloorRect(xW1, zN1, xW2, zS2, yGreen, materials.walkwayGreen, true);        // Corredor oeste completo
    addFloorRect(xE1, zN1, xE2, zS2, yGreen, materials.walkwayGreen, true);        // Corredor este completo
    addFloorRect(xW2, zN1, xE1, zN2, yGreen, materials.walkwayGreen, true);        // Travesía norte
    addFloorRect(xW2, zM1, xE1, zM2, yGreen, materials.walkwayGreen, true);        // Travesía central
    addFloorRect(xW2, zS1, xE1, zS2, yGreen, materials.walkwayGreen, true);        // Travesía sur
    addFloorRect(xEx1, zS2, xEx2, zExEnd, yGreen, materials.walkwayGreen, true);   // Acceso portón salida
    addFloorRect(xRampStart, zR1, xE1, zR2, yGreen, materials.walkwayGreen, true); // Enlace rampa interior

    // 2. Bordes amarillos exteriores con vértices limpios a 90°
    addFloorRect(xW1, zN1, xW1 + bw, zS2, yYellow, materials.safetyYellow);             // Borde exterior oeste
    addFloorRect(xE2 - bw, zN1, xE2, zS2, yYellow, materials.safetyYellow);             // Borde exterior este
    addFloorRect(xW1 + bw, zN1, xE2 - bw, zN1 + bw, yYellow, materials.safetyYellow);   // Borde exterior norte
    addFloorRect(xW1 + bw, zS2 - bw, xEx1 + bw, zS2, yYellow, materials.safetyYellow);  // Borde sur izq.
    addFloorRect(xEx2 - bw, zS2 - bw, xE2 - bw, zS2, yYellow, materials.safetyYellow);  // Borde sur der.
    addFloorRect(xEx1, zS2, xEx1 + bw, zExEnd, yYellow, materials.safetyYellow);        // Lateral izq. salida
    addFloorRect(xEx2 - bw, zS2, xEx2, zExEnd, yYellow, materials.safetyYellow);        // Lateral der. salida

    // 3. Bordes interiores de la isla norte (abiertos limpiamente en la rampa)
    addFloorRect(xW2 - bw, zN2 - bw, xW2, zM1 + bw, yYellow, materials.safetyYellow);   // Interior oeste norte
    addFloorRect(xW2, zN2 - bw, xE1, zN2, yYellow, materials.safetyYellow);             // Interior norte
    addFloorRect(xW2, zM1, xE1, zM1 + bw, yYellow, materials.safetyYellow);             // Interior central norte
    addFloorRect(xE1, zN2 - bw, xE1 + bw, zR1 + bw, yYellow, materials.safetyYellow);   // Interior este (sobre rampa)
    addFloorRect(xE1, zR2 - bw, xE1 + bw, zM1 + bw, yYellow, materials.safetyYellow);   // Interior este (bajo rampa)
    addFloorRect(xRampStart, zR1, xE1, zR1 + bw, yYellow, materials.safetyYellow);      // Borde norte rampa
    addFloorRect(xRampStart, zR2 - bw, xE1, zR2, yYellow, materials.safetyYellow);      // Borde sur rampa

    // 4. Bordes interiores de la isla sur
    addFloorRect(xW2 - bw, zM2 - bw, xW2, zS1 + bw, yYellow, materials.safetyYellow);   // Interior oeste sur
    addFloorRect(xE1, zM2 - bw, xE1 + bw, zS1 + bw, yYellow, materials.safetyYellow);   // Interior este sur
    addFloorRect(xW2, zM2 - bw, xE1, zM2, yYellow, materials.safetyYellow);             // Interior central sur
    addFloorRect(xW2, zS1, xE1, zS1 + bw, yYellow, materials.safetyYellow);             // Interior sur

    // 5. Pasos peatonales encuadrados dentro del carril verde sin pisar bordes
    const innerLaneW = pw - bw * 2;
    addCrosswalk(-6.4, 4.15, 0, innerLaneW);
    addCrosswalk(9.2, 4.15, 0, innerLaneW);
    addCrosswalk(-2.4, 20.55, 0, 2.2 - bw * 2);
  }

  // Suelo industrial
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(HALL.width, HALL.depth), materials.floor);
  floor.rotation.x = -Math.PI / 2;
  floor.receiveShadow = true;
  hallGroup.add(floor);

  // Perímetro de seguridad amarillo/negro alrededor del virador (esquinas limpias sin solapamiento)
  const hazardTex = createHazardStripeTexture();
  const hazardMat = new THREE.MeshBasicMaterial({ map: hazardTex });
  const zoneW = 10.6;
  const zoneD = 7.4;
  const stripT = 0.22;
  [
    { w: zoneW + stripT, d: stripT, x: 0, z: -zoneD / 2 },
    { w: zoneW + stripT, d: stripT, x: 0, z: zoneD / 2 },
    { w: stripT, d: zoneD - stripT, x: -zoneW / 2, z: 0 },
    { w: stripT, d: zoneD - stripT, x: zoneW / 2, z: 0 }
  ].forEach((b) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(b.w, b.d), hazardMat);
    m.rotation.x = -Math.PI / 2;
    m.position.set(b.x, 0.014, b.z);
    hallGroup.add(m);
  });

  // Circuito perimetral completo de pasillo peatonal de seguridad con vértices y cruces limpios
  buildCleanSafetyWalkways();

  // Raíles de acero empotrados en el hormigón bajo las bancadas del virador (ajuste longitudinal)
  [-rollerHalfSpanZ, rollerHalfSpanZ].forEach((rz) => {
    const channel = new THREE.Mesh(new THREE.BoxGeometry(8.8, 0.018, 0.28), materials.darkSteel);
    channel.position.set(0, 0.009, rz);
    channel.receiveShadow = true;
    hallGroup.add(channel);

    const railHead = new THREE.Mesh(new THREE.BoxGeometry(8.8, 0.028, 0.09), materials.machinedBevel);
    railHead.position.set(0, 0.016, rz);
    hallGroup.add(railHead);
  });
  for (let tx = -4.0; tx <= 4.0; tx += 1.0) {
    const tie = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.014, rollerHalfSpanZ * 2 + 0.45), materials.darkSteel);
    tie.position.set(tx, 0.007, 0);
    hallGroup.add(tie);
  }

  // Horno/estufa de secado de fundente (300 °C) + palé de sacos SAW junto a la fuente de 1000 A
  const colZRef = -(SHELL.radius + 2.15);
  const ovenGroup = new THREE.Group();
  ovenGroup.position.set(-3.45, 0, colZRef);
  hallGroup.add(ovenGroup);
  addContactShadow(ovenGroup, 0, 0, 1.55, 1.35);

  const ovenBody = new THREE.Mesh(new THREE.BoxGeometry(0.86, 1.28, 0.82), materials.ovenRed);
  ovenBody.position.y = 0.64;
  ovenGroup.add(ovenBody);
  const ovenDoor = new THREE.Mesh(new THREE.BoxGeometry(0.70, 0.78, 0.04), materials.darkSteel);
  ovenDoor.position.set(0, 0.56, 0.41);
  ovenGroup.add(ovenDoor);
  const ovenHandle = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.24, 0.06), materials.machinedBevel);
  ovenHandle.position.set(0.26, 0.56, 0.45);
  ovenGroup.add(ovenHandle);
  const ovenLabel = new THREE.Mesh(
    new THREE.PlaneGeometry(0.76, 0.28),
    new THREE.MeshBasicMaterial({
      map: createDimensionPillTexture('HORNO 300 °C', 'SECADO FUNDENTE SAW', '#facc15'),
      transparent: true,
      toneMapped: false
    })
  );
  ovenLabel.position.set(0, 1.09, 0.42);
  ovenGroup.add(ovenLabel);

  // Palé de madera con 3 sacos de fundente SAW aglomerado junto al horno
  const fluxPalletGroup = new THREE.Group();
  fluxPalletGroup.position.set(-4.55, 0, colZRef + 0.05);
  hallGroup.add(fluxPalletGroup);
  addContactShadow(fluxPalletGroup, 0, 0, 1.25, 1.25);

  const palletDeck = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.12, 0.95), materials.timber);
  palletDeck.position.y = 0.06;
  fluxPalletGroup.add(palletDeck);
  for (let b = 0; b < 3; b++) {
    const bag = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.16, 0.44), materials.fluxBag);
    bag.position.set((b % 2 === 0 ? -0.06 : 0.06), 0.20 + b * 0.165, (b === 1 ? 0.12 : -0.04));
    bag.rotation.y = (b - 1) * 0.18;
    fluxPalletGroup.add(bag);
  }
  const fluxBagLabel = new THREE.Mesh(
    new THREE.PlaneGeometry(0.64, 0.22),
    new THREE.MeshBasicMaterial({
      map: createDimensionPillTexture('FUNDENTE SAW', 'EN ISO 14174 · 25 kg', '#38bdf8'),
      transparent: true,
      toneMapped: false
    })
  );
  fluxBagLabel.position.set(0, 0.72, 0.26);
  fluxPalletGroup.add(fluxBagLabel);

  // Paredes: zócalo bloque de hormigón visto (4 m) + chapa industrial (8 m)
  const dadoH = 4.0;
  const upperH = HALL.height - dadoH;
  const wallDefs = [
    { w: HALL.width, x: 0, z: -HALL.depth / 2, ry: 0 },
    { w: HALL.width, x: 0, z: HALL.depth / 2, ry: Math.PI },
    { w: HALL.depth, x: -HALL.width / 2, z: 0, ry: Math.PI / 2 },
    { w: HALL.depth, x: HALL.width / 2, z: 0, ry: -Math.PI / 2 }
  ];

  wallDefs.forEach((wd) => {
    const dado = new THREE.Mesh(new THREE.PlaneGeometry(wd.w, dadoH), materials.blockWall);
    dado.position.set(wd.x, dadoH / 2, wd.z);
    dado.rotation.y = wd.ry;
    hallGroup.add(dado);

    const upper = new THREE.Mesh(new THREE.PlaneGeometry(wd.w, upperH), materials.upperWall);
    upper.position.set(wd.x, dadoH + upperH / 2, wd.z);
    upper.rotation.y = wd.ry;
    hallGroup.add(upper);

    const trim = new THREE.Mesh(new THREE.BoxGeometry(wd.w, 0.14, 0.14), materials.steelBeam);
    trim.position.set(wd.x, dadoH, wd.z);
    trim.rotation.y = wd.ry;
    hallGroup.add(trim);
  });

  // Cubierta industrial, pórticos metálicos, campanas LED y vigas carril del puente grúa
  const roof = new THREE.Mesh(new THREE.PlaneGeometry(HALL.width, HALL.depth), materials.roof);
  roof.rotation.x = Math.PI / 2;
  roof.position.y = HALL.height;
  hallGroup.add(roof);

  for (let z = -20; z <= 20; z += 8) {
    [-HALL.width / 2 + 0.35, HALL.width / 2 - 0.35].forEach((px) => {
      const col = new THREE.Mesh(new THREE.BoxGeometry(0.55, HALL.height, 0.55), materials.steelBeam);
      col.position.set(px, HALL.height / 2, z);
      hallGroup.add(col);
    });
    const truss = new THREE.Mesh(new THREE.BoxGeometry(HALL.width - 0.6, 0.52, 0.32), materials.steelBeam);
    truss.position.set(0, HALL.height - 0.35, z);
    hallGroup.add(truss);

    [-10, 0, 10].forEach((lx) => {
      const lampBody = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.42, 0.24, 14), materials.darkSteel);
      lampBody.position.set(lx, HALL.height - 0.82, z);
      hallGroup.add(lampBody);
      const lampLens = new THREE.Mesh(new THREE.CircleGeometry(0.36, 14), materials.lampGlow);
      lampLens.rotation.x = Math.PI / 2;
      lampLens.position.set(lx, HALL.height - 0.95, z);
      hallGroup.add(lampLens);
    });
  }

  [-HALL.width / 2 + 0.85, HALL.width / 2 - 0.85].forEach((rx) => {
    const railBeam = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.65, HALL.depth - 1.2), materials.craneYellow);
    railBeam.position.set(rx, 9.35, 0);
    hallGroup.add(railBeam);
  });

  // Lucernarios altos en fachadas Este y Oeste (luz natural fría en contraste con el arco SAW)
  [-1, 1].forEach((side) => {
    const wx = side * (HALL.width / 2 - 0.09);
    const rotY = side > 0 ? -Math.PI / 2 : Math.PI / 2;
    for (let z = -16; z <= 16; z += 8) {
      const pane = new THREE.Mesh(new THREE.PlaneGeometry(6.8, 1.15), materials.skylightGlow);
      pane.position.set(wx, 10.65, z);
      pane.rotation.y = rotY;
      hallGroup.add(pane);

      const frameTop = new THREE.Mesh(new THREE.BoxGeometry(6.95, 0.08, 0.08), materials.steelBeam);
      frameTop.position.set(wx, 11.24, z);
      frameTop.rotation.y = rotY;
      hallGroup.add(frameTop);
      const frameBot = new THREE.Mesh(new THREE.BoxGeometry(6.95, 0.08, 0.08), materials.steelBeam);
      frameBot.position.set(wx, 10.06, z);
      frameBot.rotation.y = rotY;
      hallGroup.add(frameBot);
    }
  });

  // =========================================================================
  // PUENTE GRÚA BI-VIGA 50 t CON CARGA SUSPENDIDA (DINÁMICO)
  // =========================================================================
  craneGroup = new THREE.Group();
  craneGroup.position.set(0, 9.95, -5.2);
  hallGroup.add(craneGroup);

  [-0.65, 0.65].forEach((gz) => {
    const girder = new THREE.Mesh(new THREE.BoxGeometry(HALL.width - 1.6, 0.88, 0.46), materials.craneYellow);
    girder.position.z = gz;
    craneGroup.add(girder);
  });
  const trolley = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.72, 1.85), materials.darkSteel);
  trolley.position.set(0, 0.62, 0);
  craneGroup.add(trolley);

  const craneBanner = new THREE.Mesh(
    new THREE.PlaneGeometry(6.8, 1.0),
    new THREE.MeshBasicMaterial({
      map: createBannerTexture('PUENTE GRÚA BI-VIGA', 'CARGA MÁXIMA 50 t', '#eab308', '#0f172a', '#0f172a')
    })
  );
  craneBanner.position.set(0, 0, 0.90);
  craneGroup.add(craneBanner);

  const hoistRig = new THREE.Group();
  hoistRig.position.set(3.4, 0, 0);
  craneGroup.add(hoistRig);

  const hoistCar = new THREE.Mesh(new THREE.BoxGeometry(1.75, 0.65, 1.55), materials.darkSteel);
  hoistCar.position.set(0, 0.58, 0);
  hoistRig.add(hoistCar);

  [-0.24, 0.24].forEach((cx) => {
    const cable = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 3.35, 8), materials.darkSteel);
    cable.position.set(cx, -1.68, 0);
    hoistRig.add(cable);
  });
  const hookBlock = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.56, 0.34), materials.craneYellow);
  hookBlock.position.set(0, -3.42, 0);
  hoistRig.add(hookBlock);
  const hookShank = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 0.24, 12), materials.darkSteel);
  hookShank.position.set(0, -3.80, 0);
  hoistRig.add(hookShank);
  const hookCurve = new THREE.Mesh(
    new THREE.TorusGeometry(0.16, 0.042, 10, 20, Math.PI * 1.35),
    materials.darkSteel
  );
  hookCurve.position.set(0, -4.02, 0);
  hookCurve.rotation.z = Math.PI * 0.85;
  hoistRig.add(hookCurve);

  // Baliza roja de advertencia de puente grúa
  const craneBeaconMat = new THREE.MeshStandardMaterial({
    color: 0xef4444,
    emissive: 0xef4444,
    emissiveIntensity: 1.0,
    roughness: 0.2
  });
  const craneBeacon = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.12, 0.24, 14), craneBeaconMat);
  craneBeacon.position.set(0, -0.58, 0.78);
  craneBeacon.userData.noMerge = true;
  hoistRig.add(craneBeacon);
  safetyBeaconMats.push(craneBeaconMat);

  // Carga suspendida (virola colgada con eslingas)
  const slingMat = new THREE.MeshStandardMaterial({ color: 0xf97316, roughness: 0.65 });
  [-1.05, 1.05].forEach((sx) => {
    const sling = new THREE.Mesh(new THREE.CylinderGeometry(0.026, 0.026, 2.25, 8), slingMat);
    sling.position.set(sx * 0.52, -4.92, 0);
    sling.rotation.z = sx > 0 ? 0.48 : -0.48;
    hoistRig.add(sling);
  });
  const suspendedLoad = new THREE.Mesh(
    new THREE.CylinderGeometry(0.88, 0.88, 2.35, 28, 1, true),
    materials.virolaSteel
  );
  suspendedLoad.rotation.z = Math.PI / 2;
  suspendedLoad.position.set(0, -5.85, 0);
  hoistRig.add(suspendedLoad);

  // Fusionar partes estáticas dentro del puente grúa móvil (excluyendo la baliza)
  mergeStaticSubtree(craneGroup, [craneBeacon]);

  // Proyección roja pulsante en el suelo bajo la carga suspendida
  craneHazardMat = new THREE.MeshBasicMaterial({
    color: 0xef4444,
    transparent: true,
    opacity: 0.42,
    side: THREE.DoubleSide,
    depthWrite: false
  });
  craneHazardRing = new THREE.Group();
  craneHazardRing.position.set(3.4, 0.022, -5.2);
  hallGroup.add(craneHazardRing);

  const hazardDisc = new THREE.Mesh(new THREE.CircleGeometry(2.15, 36), craneHazardMat);
  hazardDisc.rotation.x = -Math.PI / 2;
  craneHazardRing.add(hazardDisc);

  const hazardBorder = new THREE.Mesh(
    new THREE.RingGeometry(2.02, 2.24, 36),
    new THREE.MeshBasicMaterial({ color: 0xfef08a, side: THREE.DoubleSide })
  );
  hazardBorder.rotation.x = -Math.PI / 2;
  hazardBorder.position.y = 0.004;
  craneHazardRing.add(hazardBorder);

  // =========================================================================
  // PORTÓN DE SALIDA + IDENTIDAD CIFP CERDEÑO + EXTINTOR + CARTELERÍA ISO
  // =========================================================================
  const doorX = -2.4;
  const doorZ = HALL.depth / 2 - 0.08;
  const doorFrame = new THREE.Mesh(new THREE.BoxGeometry(6.4, 5.4, 0.25), materials.darkSteel);
  doorFrame.position.set(doorX, 2.7, doorZ);
  hallGroup.add(doorFrame);

  const doorLeaf = new THREE.Mesh(new THREE.PlaneGeometry(5.9, 5.0), materials.doorLeaf);
  doorLeaf.position.set(doorX, 2.5, doorZ - 0.14);
  doorLeaf.rotation.y = Math.PI;
  hallGroup.add(doorLeaf);

  const centerBanner = new THREE.Mesh(
    new THREE.PlaneGeometry(9.6, 2.1),
    new THREE.MeshBasicMaterial({
      map: createBannerTexture('TALLER DE CALDERERÍA PESADA', 'CIFP CERDEÑO', '#0f172a', '#ffffff', '#facc15')
    })
  );
  centerBanner.position.set(doorX, 7.1, doorZ - 0.12);
  centerBanner.rotation.y = Math.PI;
  hallGroup.add(centerBanner);

  const exitSign = new THREE.Mesh(
    new THREE.PlaneGeometry(2.2, 0.72),
    new THREE.MeshBasicMaterial({
      map: createBannerTexture('EVACUACIÓN', 'SALIDA ➔', '#15803d', '#ffffff', '#86efac')
    })
  );
  exitSign.position.set(doorX, 5.65, doorZ - 0.14);
  exitSign.rotation.y = Math.PI;
  hallGroup.add(exitSign);

  const extX = doorX + 3.85;
  const extBody = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.62, 14), materials.extRed);
  extBody.position.set(extX, 1.15, doorZ - 0.22);
  hallGroup.add(extBody);
  const extNozzle = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.05, 0.16, 10), materials.darkSteel);
  extNozzle.position.set(extX, 1.54, doorZ - 0.22);
  hallGroup.add(extNozzle);
  const extSign = new THREE.Mesh(
    new THREE.PlaneGeometry(0.95, 0.55),
    new THREE.MeshBasicMaterial({ map: createSafetySignTexture('danger', 'EXTINTOR', 'CO₂ / ABC') })
  );
  extSign.position.set(extX, 2.15, doorZ - 0.14);
  extSign.rotation.y = Math.PI;
  hallGroup.add(extSign);

  const signs = [
    { type: 'mandatory', title: 'USO OBLIGATORIO DE EPI', sub: 'Casco, gafas, guantes\ny calzado de seguridad', x: -8.5, y: 3.1, z: -HALL.depth / 2 + 0.12, ry: 0 },
    { type: 'warning',   title: 'EQUIPOS EN ROTACIÓN', sub: 'Peligro de atrapamiento\nen rodillos del virador', x: 0.0, y: 3.1, z: -HALL.depth / 2 + 0.12, ry: 0 },
    { type: 'warning',   title: 'CARGAS SUSPENDIDAS', sub: 'Puente grúa 50 t · No pasar\nbajo virolas en movimiento', x: 8.5, y: 3.1, z: -HALL.depth / 2 + 0.12, ry: 0 },
    { type: 'danger',    title: 'CUIDADO EN EL TALLER', sub: 'TODO QUEMA\nChapas y cordones SAW calientes', x: -HALL.width / 2 + 0.12, y: 3.1, z: 3.5, ry: Math.PI / 2 },
    { type: 'info',      title: 'ZONA DE ACOPIO TE-01', sub: 'Virolas V3–V6 y planchas\ncon biselado en doble U', x: -HALL.width / 2 + 0.12, y: 3.1, z: -9.0, ry: Math.PI / 2 },
    { type: 'danger',    title: 'CUIDADO EN EL TALLER', sub: 'TODO QUEMA\nUse guantes ignífugos de soldador', x: HALL.width / 2 - 0.12, y: 3.1, z: -2.0, ry: -Math.PI / 2 },
    { type: 'info',      title: 'ORDEN Y LIMPIEZA (5S)', sub: 'Mantén despejados los pasillos\namarillos de seguridad', x: HALL.width / 2 - 0.12, y: 3.1, z: 10.5, ry: -Math.PI / 2 }
  ];
  signs.forEach((sg) => {
    const mesh = new THREE.Mesh(
      new THREE.PlaneGeometry(3.4, 1.9),
      new THREE.MeshBasicMaterial({ map: createSafetySignTexture(sg.type, sg.title, sg.sub) })
    );
    mesh.position.set(sg.x, sg.y, sg.z);
    mesh.rotation.y = sg.ry;
    hallGroup.add(mesh);
  });

  // =========================================================================
  // ZONA DE ACOPIO DE VIROLAS (TE-01 · V3, V4, V5) CON BISEL EN DOBLE U
  // =========================================================================
  const storageGroup = new THREE.Group();
  storageGroup.position.copy(storageZoneCenter);
  hallGroup.add(storageGroup);

  const storageWallT = 0.095;
  const storageLen = 3.05;
  const bevelVirolaGeo = createDoubleUVirolaGeometry(SHELL.radius, storageWallT, storageLen);
  const bevelCapPosX = createDoubleUBevelEndGeometry(SHELL.radius, storageWallT, storageLen / 2, 1);
  const bevelCapNegX = createDoubleUBevelEndGeometry(SHELL.radius, storageWallT, -storageLen / 2, -1);
  const storedSpecs = [
    { code: 'V3', sub: 'Bisel doble U · Ø 3,30 m', z: 4.4 },
    { code: 'V4', sub: 'Chapa S355 · e = 60 mm', z: 0.0 },
    { code: 'V5', sub: 'Lista para posicionador', z: -4.4 }
  ];

  storedSpecs.forEach((spec) => {
    const vGroup = new THREE.Group();
    vGroup.position.set(0, 0, spec.z);
    storageGroup.add(vGroup);

    addContactShadow(vGroup, 0, 0, 4.1, 3.9);

    [-0.95, 0.95].forEach((cx) => {
      [-1.18, 1.18].forEach((cz) => {
        const chock = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.38, 0.52), materials.timber);
        chock.position.set(cx, 0.19, cz);
        vGroup.add(chock);
      });
    });

    const vMesh = new THREE.Mesh(bevelVirolaGeo, materials.virolaSteel);
    vMesh.position.y = SHELL.radius + 0.16;
    vGroup.add(vMesh);

    const capRight = new THREE.Mesh(bevelCapPosX, materials.machinedBevel);
    capRight.position.y = SHELL.radius + 0.16;
    vGroup.add(capRight);
    const capLeft = new THREE.Mesh(bevelCapNegX, materials.machinedBevel);
    capLeft.position.y = SHELL.radius + 0.16;
    vGroup.add(capLeft);

    [-storageLen / 2, storageLen / 2].forEach((ex) => {
      const rootRing = new THREE.Mesh(
        new THREE.TorusGeometry(SHELL.radius - storageWallT * 0.5, 0.008, 8, 44),
        materials.motorYellow
      );
      rootRing.rotation.y = Math.PI / 2;
      rootRing.position.set(ex, SHELL.radius + 0.16, 0);
      vGroup.add(rootRing);
    });

    const labelMesh = new THREE.Mesh(
      new THREE.PlaneGeometry(1.42, 0.72),
      new THREE.MeshBasicMaterial({ map: createVirolaLabelTexture(spec.code, spec.sub, 'PROY. TE-01'), transparent: true })
    );
    labelMesh.position.set(1.56, SHELL.radius + 0.16, 0);
    labelMesh.rotation.y = Math.PI / 2;
    vGroup.add(labelMesh);
  });

  // Probeta didáctica ampliada de junta en DOBLE U (tulipa) e = 90 mm:
  // Mitad delantera = bisel mecanizado vacío · Mitad trasera = relleno multipasada SAW
  const sampleGroup = new THREE.Group();
  sampleGroup.position.set(2.35, 0, 5.85);
  sampleGroup.rotation.y = 0.55;
  storageGroup.add(sampleGroup);
  addContactShadow(sampleGroup, 0, 0, 1.85, 1.35);

  const sampleStand = new THREE.Mesh(new THREE.BoxGeometry(1.18, 0.90, 0.62), materials.pedestal);
  sampleStand.position.y = 0.45;
  sampleGroup.add(sampleStand);

  const sampleTopPlate = new THREE.Mesh(new THREE.BoxGeometry(1.26, 0.05, 0.68), materials.darkSteel);
  sampleTopPlate.position.y = 0.92;
  sampleGroup.add(sampleTopPlate);

  // Dos medias chapas gruesas (escala didáctica macro para e = 90 mm reales)
  const specH = 0.16; // Altura total 0.32 m representando e = 90 mm a gran detalle
  [-1, 1].forEach((side) => {
    const sh = new THREE.Shape();
    const d = side;
    sh.moveTo(d * 0.42, -specH);
    sh.lineTo(d * 0.115, -specH);
    sh.quadraticCurveTo(d * 0.044, -specH * 0.48, d * 0.016, -0.018);
    sh.lineTo(d * 0.016, 0.018);
    sh.quadraticCurveTo(d * 0.044, specH * 0.48, d * 0.115, specH);
    sh.lineTo(d * 0.42, specH);
    sh.closePath();
    const partGeo = new THREE.ExtrudeGeometry(sh, { depth: 0.44, bevelEnabled: false });
    partGeo.translate(0, 0, -0.22);
    const partMesh = new THREE.Mesh(partGeo, materials.machinedBevel);
    partMesh.position.set(0, 1.13, 0);
    sampleGroup.add(partMesh);
  });

  // Resalte ámbar del talón central de raíz (4 mm) en el borde delantero abierto
  const rootHighlight = new THREE.Mesh(new THREE.BoxGeometry(0.036, 0.036, 0.22), materials.motorYellow);
  rootHighlight.position.set(0, 1.13, 0.11);
  sampleGroup.add(rootHighlight);

  // Relleno multipasada SAW en la mitad trasera (-Z) para ver el "antes y después"
  const weldFillMat = new THREE.MeshStandardMaterial({
    color: 0xfde047,
    emissive: 0xb45309,
    emissiveIntensity: 0.28,
    roughness: 0.28,
    metalness: 0.78
  });
  const passDefs = [
    { y: 1.13, r: 0.024 },   // Pasada de raíz
    { y: 1.18, r: 0.034 },   // Relleno superior 1
    { y: 1.23, r: 0.046 },   // Relleno superior 2
    { y: 1.29, r: 0.060 },   // Peinado superior
    { y: 1.08, r: 0.034 },   // Relleno inferior 1
    { y: 1.03, r: 0.046 },   // Relleno inferior 2
    { y: 0.97, r: 0.058 }    // Peinado inferior
  ];
  passDefs.forEach((pd) => {
    const bead = new THREE.Mesh(new THREE.CylinderGeometry(pd.r, pd.r, 0.22, 14), weldFillMat);
    bead.rotation.x = Math.PI / 2;
    bead.position.set(0, pd.y, -0.11);
    sampleGroup.add(bead);
  });

  // Cota lateral de espesor e = 90 mm junto a la probeta
  const specDimMat = new THREE.MeshBasicMaterial({ color: 0x38bdf8, toneMapped: false });
  const specDimLine = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, specH * 2, 8), specDimMat);
  specDimLine.position.set(0.49, 1.13, 0.14);
  sampleGroup.add(specDimLine);
  [-specH, specH].forEach((dy) => {
    const tk = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.012, 0.012), specDimMat);
    tk.position.set(0.47, 1.13 + dy, 0.14);
    sampleGroup.add(tk);
  });
  const specDimBadge = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: createDimensionPillTexture('e = 90 mm', 'Talón 4 mm · R 6 mm', '#38bdf8'),
      transparent: true,
      toneMapped: false
    })
  );
  specDimBadge.scale.set(0.72, 0.24, 1);
  specDimBadge.position.set(0.56, 1.44, 0.14);
  sampleGroup.add(specDimBadge);

  // Placa frontal comparativa: Doble U (Tulipa) vs Doble V (~40 % ahorro aporte)
  const samplePlaque = new THREE.Mesh(
    new THREE.PlaneGeometry(1.12, 0.56),
    new THREE.MeshBasicMaterial({ map: createBevelComparisonPlaqueTexture(), toneMapped: false })
  );
  samplePlaque.position.set(0, 0.48, 0.32);
  sampleGroup.add(samplePlaque);

  // Carro portátil de Control de Calidad END · Ultrasonidos (UT) + WPS + EPI
  const utGroup = new THREE.Group();
  utGroup.position.set(1.85, 0, 2.25);
  utGroup.rotation.y = 0.38;
  storageGroup.add(utGroup);
  addContactShadow(utGroup, 0, 0, 1.55, 1.35);

  const utCart = new THREE.Mesh(new THREE.BoxGeometry(0.86, 0.86, 0.62), materials.pedestal);
  utCart.position.y = 0.43;
  utGroup.add(utCart);

  const utTop = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.05, 0.68), materials.darkSteel);
  utTop.position.y = 0.88;
  utGroup.add(utTop);

  const utDevice = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.32, 0.22), materials.motorYellow);
  utDevice.position.set(-0.14, 1.06, -0.08);
  utDevice.rotation.x = -0.22;
  utGroup.add(utDevice);

  const utDisplay = createDynamicUtScreen();
  const utScreen = new THREE.Mesh(
    new THREE.PlaneGeometry(0.38, 0.24),
    new THREE.MeshBasicMaterial({ map: utDisplay.texture, toneMapped: false })
  );
  utScreen.position.set(-0.14, 1.07, 0.035);
  utScreen.rotation.x = -0.22;
  utScreen.userData.noMerge = true;
  utScreen.userData.utToggle = true;
  utGroup.add(utScreen);

  const utBottle = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.18, 12), materials.utBottle);
  utBottle.position.set(0.18, 1.00, 0.14);
  utGroup.add(utBottle);

  // Hoja técnica WPS TE-01 sobre el carro UT
  const wpsSheet = new THREE.Mesh(
    new THREE.PlaneGeometry(0.28, 0.35),
    new THREE.MeshBasicMaterial({ map: createWpsSheetTexture(), toneMapped: false })
  );
  wpsSheet.rotation.x = -Math.PI / 2;
  wpsSheet.rotation.z = -0.14;
  wpsSheet.position.set(0.28, 0.912, -0.08);
  utGroup.add(wpsSheet);

  // Casco de seguridad amarillo y guantes de soldador apoyados en el carro
  const helmetDome = new THREE.Mesh(
    new THREE.SphereGeometry(0.115, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.55),
    materials.craneYellow
  );
  helmetDome.position.set(-0.26, 0.905, 0.18);
  utGroup.add(helmetDome);
  const helmetBrim = new THREE.Mesh(new THREE.CylinderGeometry(0.135, 0.14, 0.015, 16), materials.craneYellow);
  helmetBrim.position.set(-0.26, 0.915, 0.21);
  utGroup.add(helmetBrim);

  [-0.04, 0.05].forEach((gx, gi) => {
    const glove = new THREE.Mesh(new THREE.BoxGeometry(0.075, 0.028, 0.18), materials.gloveLeather);
    glove.position.set(0.32 + gx, 0.92, 0.17);
    glove.rotation.y = gi === 0 ? 0.22 : -0.15;
    utGroup.add(glove);
  });

  // --- VIROLA TRONCOCÓNICA (TE-01 · V6) ---
  const coneR1 = SHELL.radius;
  const coneR2 = 0.98;
  const coneLen = 3.15;
  const coneAxisY = coneR1 + 0.16;

  const coneGroup = new THREE.Group();
  coneGroup.position.set(0, 0, 9.0);
  storageGroup.add(coneGroup);
  addContactShadow(coneGroup, 0, 0, 4.2, 3.8);

  [-1.08, 1.08].forEach((cz) => {
    const chockBig = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.38, 0.54), materials.timber);
    chockBig.position.set(0.95, 0.19, cz);
    coneGroup.add(chockBig);

    const chockSmall = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.96, 0.54), materials.timber);
    chockSmall.position.set(-0.95, 0.48, cz * 0.72);
    coneGroup.add(chockSmall);
  });

  const coneGeo = createDoubleUConicalVirolaGeometry(coneR1, coneR2, storageWallT, coneLen);
  const coneMesh = new THREE.Mesh(coneGeo, materials.virolaSteel);
  coneMesh.position.y = coneAxisY;
  coneGroup.add(coneMesh);

  const coneCapBig = new THREE.Mesh(
    createDoubleUBevelEndGeometry(coneR1, storageWallT, coneLen / 2, 1),
    materials.machinedBevel
  );
  coneCapBig.position.y = coneAxisY;
  coneGroup.add(coneCapBig);

  const coneCapSmall = new THREE.Mesh(
    createDoubleUBevelEndGeometry(coneR2, storageWallT, -coneLen / 2, -1),
    materials.machinedBevel
  );
  coneCapSmall.position.y = coneAxisY;
  coneGroup.add(coneCapSmall);

  [
    { x: coneLen / 2, r: coneR1 - storageWallT * 0.5 },
    { x: -coneLen / 2, r: coneR2 - storageWallT * 0.5 }
  ].forEach((end) => {
    const rootRing = new THREE.Mesh(
      new THREE.TorusGeometry(end.r, 0.008, 8, 44),
      materials.motorYellow
    );
    rootRing.rotation.y = Math.PI / 2;
    rootRing.position.set(end.x, coneAxisY, 0);
    coneGroup.add(rootRing);
  });

  const coneLabel = new THREE.Mesh(
    new THREE.PlaneGeometry(1.50, 0.75),
    new THREE.MeshBasicMaterial({
      map: createVirolaLabelTexture('V6 · TC', 'Troncocónica · Ø 3,30→1,96 m', 'PROY. TE-01'),
      transparent: true,
      toneMapped: false
    })
  );
  coneLabel.position.set(coneLen / 2 + 0.06, coneAxisY, 0);
  coneLabel.rotation.y = Math.PI / 2;
  coneGroup.add(coneLabel);

  // Cotas 3D en AMBAS bocas de la virola troncocónica V6 (Ø mayor, Ø menor y longitud/conicidad)
  const coneDimCyanMat = new THREE.MeshBasicMaterial({ color: 0x38bdf8, toneMapped: false });
  const coneDimAmberMat = new THREE.MeshBasicMaterial({ color: 0xf59e0b, toneMapped: false });

  // Boca mayor (+X): Ø 3.300 mm
  const bigX = coneLen / 2 + 0.16;
  const bigLine = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, coneR1 * 2, 8), coneDimCyanMat);
  bigLine.position.set(bigX, coneAxisY, coneR1 + 0.24);
  coneGroup.add(bigLine);
  [-coneR1, coneR1].forEach((dy) => {
    const tk = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.03, 0.34), coneDimCyanMat);
    tk.position.set(bigX, coneAxisY + dy, coneR1 + 0.14);
    coneGroup.add(tk);
  });
  const bigPill = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: createDimensionPillTexture('Ø 3.300 mm', 'BOCA MAYOR', '#38bdf8'),
      transparent: true,
      toneMapped: false
    })
  );
  bigPill.scale.set(1.25, 0.41, 1);
  bigPill.position.set(bigX + 0.25, coneAxisY + 0.25, coneR1 + 0.52);
  coneGroup.add(bigPill);

  // Boca menor (-X): Ø 1.960 mm
  const smallX = -coneLen / 2 - 0.16;
  const smallLine = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, coneR2 * 2, 8), coneDimAmberMat);
  smallLine.position.set(smallX, coneAxisY, coneR2 + 0.28);
  coneGroup.add(smallLine);
  [-coneR2, coneR2].forEach((dy) => {
    const tk = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.03, 0.34), coneDimAmberMat);
    tk.position.set(smallX, coneAxisY + dy, coneR2 + 0.16);
    coneGroup.add(tk);
  });
  const smallPill = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: createDimensionPillTexture('Ø 1.960 mm', 'BOCA MENOR', '#f59e0b'),
      transparent: true,
      toneMapped: false
    })
  );
  smallPill.scale.set(1.25, 0.41, 1);
  smallPill.position.set(smallX - 0.18, coneAxisY + 0.10, coneR2 + 0.58);
  coneGroup.add(smallPill);

  // Cota longitudinal superior (L = 3.150 mm · ΔØ 1.340 mm · α ≈ 12°)
  const topDimY = coneAxisY + coneR1 + 0.42;
  const lenLine = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, coneLen, 8), coneDimCyanMat);
  lenLine.rotation.z = Math.PI / 2;
  lenLine.position.set(0, topDimY, 0);
  coneGroup.add(lenLine);
  [-coneLen / 2, coneLen / 2].forEach((dx) => {
    const ext = new THREE.Mesh(new THREE.BoxGeometry(0.028, 0.34, 0.028), coneDimCyanMat);
    ext.position.set(dx, topDimY - 0.14, 0);
    coneGroup.add(ext);
  });
  const lenPill = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: createDimensionPillTexture('L = 3.150 mm', 'ΔØ 1.340 mm · α ≈ 12°', '#38bdf8'),
      transparent: true,
      toneMapped: false
    })
  );
  lenPill.scale.set(1.52, 0.50, 1);
  lenPill.position.set(0, topDimY + 0.34, 0);
  coneGroup.add(lenPill);

  // =========================================================================
  // PLANCHAS APILADAS SOBRE TACOS ANTES DE CONFORMAR (BISEL DOBLE U)
  // =========================================================================
  const platesGroup = new THREE.Group();
  platesGroup.position.copy(platesZoneCenter);
  hallGroup.add(platesGroup);
  addContactShadow(platesGroup, 0, 0, 4.4, 7.6);

  const plateW = 3.10;
  const plateL = 6.20;
  const plateT = 0.08;
  const plateGeo = createDoubleUPlateGeometry(plateW, plateL, plateT);

  for (let i = 0; i < 3; i++) {
    const baseY = i * 0.30;
    [-2.2, 0, 2.2].forEach((tz) => {
      const timber = new THREE.Mesh(new THREE.BoxGeometry(plateW + 0.35, 0.16, 0.20), materials.timber);
      timber.position.set(0, baseY + 0.08, tz);
      platesGroup.add(timber);
    });

    const plate = new THREE.Mesh(plateGeo, materials.virolaSteel);
    plate.position.set(0, baseY + 0.16 + plateT / 2, 0);
    platesGroup.add(plate);

    [-plateW / 2 + 0.02, plateW / 2 - 0.02].forEach((ex) => {
      const bevelEdge = new THREE.Mesh(new THREE.BoxGeometry(0.05, plateT * 0.92, plateL + 0.01), materials.machinedBevel);
      bevelEdge.position.set(ex, baseY + 0.16 + plateT / 2, 0);
      platesGroup.add(bevelEdge);
    });
  }

  const platesSign = new THREE.Mesh(
    new THREE.PlaneGeometry(1.80, 0.90),
    new THREE.MeshBasicMaterial({
      map: createVirolaLabelTexture('CHAPAS', 'Pre-conformado · Bisel doble U', 'PROY. TE-01'),
      transparent: true
    })
  );
  platesSign.position.set(plateW / 2 + 0.16, 1.15, 0);
  platesSign.rotation.y = Math.PI / 2;
  platesGroup.add(platesSign);

  // =========================================================================
  // ESQUINA DE PROYECTO: MAQUETA TORRE EÓLICA TE-01 + ATRIL CON PLANO
  // =========================================================================
  const modelGroup = new THREE.Group();
  modelGroup.position.copy(modelZoneCenter);
  hallGroup.add(modelGroup);
  addContactShadow(modelGroup, 0, 0, 3.8, 3.8);

  const plinth = new THREE.Mesh(new THREE.BoxGeometry(2.8, 0.82, 2.8), materials.pedestal);
  plinth.position.y = 0.41;
  modelGroup.add(plinth);

  const plinthTop = new THREE.Mesh(new THREE.BoxGeometry(2.9, 0.08, 2.9), materials.steelBeam);
  plinthTop.position.y = 0.86;
  modelGroup.add(plinthTop);

  const plaqueMesh = new THREE.Mesh(
    new THREE.PlaneGeometry(2.1, 0.62),
    new THREE.MeshBasicMaterial({
      map: createVirolaLabelTexture('TORRE TE-01', 'Maqueta escala 1:15 · Resultado final', 'PROYECTO EN CURSO'),
      transparent: true
    })
  );
  plaqueMesh.position.set(-1.42, 0.44, 0);
  plaqueMesh.rotation.y = -Math.PI / 2;
  modelGroup.add(plaqueMesh);

  const towerBaseY = 0.90;
  const modelSections = [
    { code: 'V1', rBot: 0.44, rTop: 0.44, h: 0.78, active: true },
    { code: 'V2', rBot: 0.44, rTop: 0.44, h: 0.78, active: true },
    { code: 'V3', rBot: 0.44, rTop: 0.44, h: 0.78, active: false },
    { code: 'V4', rBot: 0.44, rTop: 0.44, h: 0.78, active: false },
    { code: 'V5', rBot: 0.44, rTop: 0.44, h: 0.78, active: false },
    { code: 'V6', rBot: 0.44, rTop: 0.26, h: 0.92, active: false }
  ];

  let curModelY = towerBaseY;
  modelSections.forEach((sec, idx) => {
    const mesh = new THREE.Mesh(
      new THREE.CylinderGeometry(sec.rTop, sec.rBot, sec.h - 0.015, 28),
      sec.active ? materials.towerActive : materials.towerWhite
    );
    mesh.position.y = curModelY + sec.h / 2;
    modelGroup.add(mesh);

    const seamAngle = (idx % 2 === 0) ? -2.25 : (-2.25 + Math.PI);
    const rMid = (sec.rBot + sec.rTop) * 0.5 + 0.008;
    const dr = sec.rBot - sec.rTop;
    const seamLen = Math.hypot(sec.h - 0.03, dr);
    const seamTilt = Math.atan2(dr, sec.h);

    const seamPivot = new THREE.Group();
    seamPivot.position.y = curModelY + sec.h / 2;
    seamPivot.rotation.y = seamAngle;
    const seamBar = new THREE.Mesh(
      new THREE.BoxGeometry(0.018, seamLen, 0.016),
      materials.modelLongSeam
    );
    seamBar.position.set(0, 0, rMid);
    seamBar.rotation.x = -seamTilt;
    seamPivot.add(seamBar);
    modelGroup.add(seamPivot);

    if (idx < modelSections.length - 1) {
      const isCurrentWeld = (idx === 0);
      const seamRing = new THREE.Mesh(
        new THREE.TorusGeometry(sec.rTop + 0.007, isCurrentWeld ? 0.018 : 0.012, 10, 28),
        isCurrentWeld ? materials.modelActiveSeam : materials.darkSteel
      );
      seamRing.rotation.x = Math.PI / 2;
      seamRing.position.y = curModelY + sec.h;
      if (isCurrentWeld) seamRing.userData.noMerge = true;
      modelGroup.add(seamRing);
    }

    const badgeTex = createModelVirolaBadgeTexture(sec.code, sec.active);
    const badgeMat = new THREE.MeshBasicMaterial({ map: badgeTex, transparent: true });
    const badgeR = (sec.rBot + sec.rTop) * 0.5 + 0.016;
    [-Math.PI * 0.72, -Math.PI * 0.25].forEach((bAng) => {
      const bHolder = new THREE.Group();
      bHolder.position.y = curModelY + sec.h / 2;
      bHolder.rotation.y = bAng;
      const badge = new THREE.Mesh(new THREE.PlaneGeometry(0.32, 0.16), badgeMat);
      badge.position.set(0, 0, badgeR);
      badge.rotation.x = -seamTilt;
      bHolder.add(badge);
      modelGroup.add(bHolder);
    });

    curModelY += sec.h;
  });

  const nacelle = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.54, 1.38), materials.towerWhite);
  nacelle.position.set(0, curModelY + 0.27, 0.12);
  modelGroup.add(nacelle);

  // Rotor dinámico de la maqueta
  turbineRotor = new THREE.Group();
  turbineRotor.position.set(0, curModelY + 0.27, -0.62);
  modelGroup.add(turbineRotor);

  const hub = new THREE.Mesh(new THREE.ConeGeometry(0.22, 0.48, 18), materials.towerWhite);
  hub.rotation.x = -Math.PI / 2;
  hub.position.z = -0.18;
  turbineRotor.add(hub);

  for (let b = 0; b < 3; b++) {
    const bladePivot = new THREE.Group();
    bladePivot.rotation.z = b * (Math.PI * 2 / 3);
    const blade = new THREE.Mesh(new THREE.BoxGeometry(0.16, 2.05, 0.045), materials.towerWhite);
    blade.position.y = 1.05;
    blade.rotation.y = 0.22;
    bladePivot.add(blade);
    turbineRotor.add(bladePivot);
  }
  mergeStaticSubtree(turbineRotor);

  // Atril metálico con plano técnico de fabricación (Proyecto TE-01)
  const lecternGroup = new THREE.Group();
  lecternGroup.position.copy(lecternPos);
  lecternGroup.rotation.y = -0.78;
  hallGroup.add(lecternGroup);
  addContactShadow(lecternGroup, 0, 0, 1.65, 1.25);

  const lecBase = new THREE.Mesh(new THREE.BoxGeometry(1.10, 0.06, 0.72), materials.pedestal);
  lecBase.position.y = 0.03;
  lecternGroup.add(lecBase);

  [-0.42, 0.42].forEach((lx) => {
    const leg = new THREE.Mesh(new THREE.BoxGeometry(0.07, 1.04, 0.07), materials.darkSteel);
    leg.position.set(lx, 0.55, 0);
    lecternGroup.add(leg);
  });

  const lecBoardHolder = new THREE.Group();
  lecBoardHolder.position.set(0, 1.16, 0.04);
  lecBoardHolder.rotation.x = -0.58;
  lecternGroup.add(lecBoardHolder);

  const lecBacking = new THREE.Mesh(new THREE.BoxGeometry(1.56, 1.12, 0.05), materials.darkSteel);
  lecBoardHolder.add(lecBacking);

  const blueprintPlane = new THREE.Mesh(
    new THREE.PlaneGeometry(1.48, 1.04),
    new THREE.MeshBasicMaterial({ map: createBlueprintTexture() })
  );
  blueprintPlane.position.z = 0.028;
  lecBoardHolder.add(blueprintPlane);

  // =========================================================================
  // PUPITRE FÍSICO DE OPERARIO (DONDE DESCANSA EL PANEL VR)
  // =========================================================================
  const pedestalGroup = new THREE.Group();
  pedestalGroup.position.set(-2.9, 0, 4.4);
  pedestalGroup.rotation.y = 0.42;
  hallGroup.add(pedestalGroup);
  addContactShadow(pedestalGroup, 0, 0, 1.35, 1.15);

  const pedFoot = new THREE.Mesh(new THREE.BoxGeometry(0.85, 0.08, 0.65), materials.darkSteel);
  pedFoot.position.y = 0.04;
  pedestalGroup.add(pedFoot);
  const pedCol = new THREE.Mesh(new THREE.BoxGeometry(0.24, 1.08, 0.24), materials.pedestal);
  pedCol.position.y = 0.58;
  pedestalGroup.add(pedCol);
  const pedDesk = new THREE.Mesh(new THREE.BoxGeometry(0.96, 0.10, 0.56), materials.darkSteel);
  pedDesk.position.set(0, 1.12, 0.06);
  pedDesk.rotation.x = 0.35;
  pedestalGroup.add(pedDesk);
  const pedBeacon = addSafetyBeacon(pedestalGroup, new THREE.Vector3(0.40, 1.24, -0.10));

  const pedestalPanelAnchor = new THREE.Group();
  pedestalPanelAnchor.position.set(0, 1.56, 0.05);
  pedestalGroup.add(pedestalPanelAnchor);

  // =========================================================================
  // FUSIÓN DE TODA LA GEOMETRÍA ESTÁTICA DE LA NAVE (MENOS DRAW CALLS)
  // =========================================================================
  const mergeStats = mergeStaticSubtree(hallGroup, [
    craneGroup,
    craneHazardRing,
    turbineRotor,
    pedestalPanelAnchor,
    pedBeacon,
    utScreen
  ]);

  return {
    hallGroup,
    craneGroup,
    craneHazardRing,
    craneHazardMat,
    turbineRotor,
    pedestalGroup,
    pedestalPanelAnchor,
    utDisplay,
    utScreenHit: utScreen,
    mergeStats
  };
}
