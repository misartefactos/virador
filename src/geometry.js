import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

// ============================================================================
// GEOMETRÍAS ESPECIALES: BISEL EN DOBLE U (TULIPA) Y CORDÓN PROGRESIVO
// ============================================================================

export function createDoubleUVirolaGeometry(radius, thickness, length) {
  const rOut = radius;
  const rIn = radius - thickness;
  const halfL = length / 2;
  const bevelDepth = 0.085;

  const pts = [
    new THREE.Vector2(rIn, -halfL + bevelDepth),
    new THREE.Vector2(rOut, -halfL + bevelDepth),
    new THREE.Vector2(rOut, halfL - bevelDepth),
    new THREE.Vector2(rIn, halfL - bevelDepth),
    new THREE.Vector2(rIn, -halfL + bevelDepth)
  ];

  const geo = new THREE.LatheGeometry(pts, 56);
  geo.rotateZ(-Math.PI / 2);
  geo.computeVertexNormals();
  return geo;
}

// Perfil real mecanizado en doble U (tulipa) con curvas cóncavas y talón central marcado
export function createDoubleUBevelEndGeometry(radius, thickness, xEdge, dirSign) {
  const rOut = radius;
  const rIn = radius - thickness;
  const rMid = radius - thickness * 0.5;
  const bevelDepth = 0.088;
  const rootLand = thickness * 0.11;
  const yOuter = xEdge;
  const yInner = xEdge - dirSign * bevelDepth;

  const profile = [
    new THREE.Vector2(rOut, yInner),
    new THREE.Vector2(rOut - thickness * 0.06, yInner + dirSign * bevelDepth * 0.25),
    new THREE.Vector2(rOut - thickness * 0.20, yInner + dirSign * bevelDepth * 0.58),
    new THREE.Vector2(rMid + rootLand * 1.45, yInner + dirSign * bevelDepth * 0.88),
    new THREE.Vector2(rMid + rootLand, yOuter),
    new THREE.Vector2(rMid - rootLand, yOuter),
    new THREE.Vector2(rMid - rootLand * 1.45, yInner + dirSign * bevelDepth * 0.88),
    new THREE.Vector2(rIn + thickness * 0.20, yInner + dirSign * bevelDepth * 0.58),
    new THREE.Vector2(rIn + thickness * 0.06, yInner + dirSign * bevelDepth * 0.25),
    new THREE.Vector2(rIn, yInner)
  ];

  const pts = dirSign > 0 ? profile : profile.slice().reverse();
  const geo = new THREE.LatheGeometry(pts, 56);
  geo.rotateZ(-Math.PI / 2);
  geo.computeVertexNormals();
  return geo;
}

export function createDoubleUConicalVirolaGeometry(rBig, rSmall, thickness, length) {
  const halfL = length / 2;
  const bevelDepth = 0.085;
  const frac = bevelDepth / length;
  const rStartOut = THREE.MathUtils.lerp(rSmall, rBig, frac);
  const rEndOut = THREE.MathUtils.lerp(rSmall, rBig, 1 - frac);

  const pts = [
    new THREE.Vector2(rStartOut - thickness, -halfL + bevelDepth),
    new THREE.Vector2(rStartOut, -halfL + bevelDepth),
    new THREE.Vector2(rEndOut, halfL - bevelDepth),
    new THREE.Vector2(rEndOut - thickness, halfL - bevelDepth),
    new THREE.Vector2(rStartOut - thickness, -halfL + bevelDepth)
  ];

  const geo = new THREE.LatheGeometry(pts, 56);
  geo.rotateZ(-Math.PI / 2);
  geo.computeVertexNormals();
  return geo;
}

export function createDoubleUPlateGeometry(widthX, lengthZ, thicknessY) {
  const halfW = widthX / 2;
  const halfT = thicknessY / 2;
  const bevelW = 0.055;
  const shape = new THREE.Shape();

  shape.moveTo(-halfW, -halfT);
  shape.lineTo(halfW, -halfT);
  shape.quadraticCurveTo(halfW - bevelW * 0.7, -halfT * 0.35, halfW - bevelW, -0.005);
  shape.lineTo(halfW - bevelW, 0.005);
  shape.quadraticCurveTo(halfW - bevelW * 0.7, halfT * 0.35, halfW, halfT);
  shape.lineTo(-halfW, halfT);
  shape.quadraticCurveTo(-halfW + bevelW * 0.7, halfT * 0.35, -halfW + bevelW, 0.005);
  shape.lineTo(-halfW + bevelW, -0.005);
  shape.quadraticCurveTo(-halfW + bevelW * 0.7, -halfT * 0.35, -halfW, -halfT);

  const geo = new THREE.ExtrudeGeometry(shape, { depth: lengthZ, bevelEnabled: false });
  geo.translate(0, 0, -lengthZ / 2);
  geo.computeVertexNormals();
  return geo;
}

/**
 * Toroide pre-asignado cuyos índices avanzan a lo largo de la circunferencia
 * (segmento tubular por segmento tubular), permitiendo actualizar el avance
 * del cordón SAW con `geometry.setDrawRange(0, count)` sin crear ni destruir
 * geometría por fotograma (cero GC en Meta Quest 3).
 */
export function createProgressiveWeldBeadGeometry(radius, tube, radialSegments = 12, tubularSegments = 96) {
  const base = new THREE.TorusGeometry(radius, tube, radialSegments, tubularSegments, Math.PI * 2);
  base.rotateY(Math.PI / 2);

  // Reordenamos índices: bucle exterior = tubular (i), interior = radial (j)
  const indices = [];
  const stride = tubularSegments + 1;
  for (let i = 1; i <= tubularSegments; i++) {
    for (let j = 1; j <= radialSegments; j++) {
      const a = stride * j + i - 1;
      const b = stride * (j - 1) + i - 1;
      const c = stride * (j - 1) + i;
      const d = stride * j + i;
      indices.push(a, b, d);
      indices.push(b, c, d);
    }
  }

  base.setIndex(indices);
  base.userData.indicesPerStep = radialSegments * 6;
  base.userData.tubularSegments = tubularSegments;
  return base;
}

// ============================================================================
// BATCHING DE GEOMETRÍA ESTÁTICA (REDUCCIÓN DE DRAW CALLS PARA QUEST 3)
// ============================================================================

/**
 * Recopila mallas estáticas por (material, castShadow, receiveShadow),
 * aplica su matriz relativa a `rootGroup` y las fusiona en una única malla
 * por bucket usando `mergeGeometries`. Reduce drásticamente los draw calls
 * en renderizado estéreo WebXR.
 */
export function mergeStaticSubtree(rootGroup, excludedRoots = []) {
  rootGroup.updateMatrixWorld(true);
  const invRoot = new THREE.Matrix4().copy(rootGroup.matrixWorld).invert();
  const relMatrix = new THREE.Matrix4();

  const excludedSet = new Set(excludedRoots.filter(Boolean));
  function isExcluded(obj) {
    let cur = obj;
    while (cur && cur !== rootGroup) {
      if (excludedSet.has(cur) || cur.userData?.noMerge) return true;
      cur = cur.parent;
    }
    return false;
  }

  const buckets = new Map();
  const toRemove = [];

  rootGroup.traverse((obj) => {
    if (!obj.isMesh || isExcluded(obj)) return;
    if (Array.isArray(obj.material)) return;
    const mat = obj.material;
    if (!mat) return;

    const geo = obj.geometry;
    if (!geo || !geo.attributes?.position) return;

    const key = `${mat.uuid}|${obj.castShadow ? 1 : 0}|${obj.receiveShadow ? 1 : 0}`;
    if (!buckets.has(key)) {
      buckets.set(key, {
        material: mat,
        castShadow: obj.castShadow,
        receiveShadow: obj.receiveShadow,
        geometries: []
      });
    }

    const cloned = geo.index ? geo.toNonIndexed() : geo.clone();
    // Normalizamos atributos para que mergeGeometries siempre sea compatible
    if (!cloned.attributes.normal) {
      cloned.computeVertexNormals();
    }
    if (!cloned.attributes.uv) {
      const count = cloned.attributes.position.count;
      cloned.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(count * 2), 2));
    }
    for (const attrName of Object.keys(cloned.attributes)) {
      if (attrName !== 'position' && attrName !== 'normal' && attrName !== 'uv') {
        cloned.deleteAttribute(attrName);
      }
    }

    relMatrix.multiplyMatrices(invRoot, obj.matrixWorld);
    cloned.applyMatrix4(relMatrix);

    buckets.get(key).geometries.push(cloned);
    toRemove.push(obj);
  });

  // Fusionar solo buckets con 2 o más mallas (si hay 1 sola, no aporta ganancia)
  let mergedSourceCount = 0;
  let createdMeshCount = 0;
  const removable = new Set();

  for (const bucket of buckets.values()) {
    if (bucket.geometries.length < 2) {
      bucket.geometries.forEach((g) => g.dispose());
      continue;
    }
    const mergedGeo = mergeGeometries(bucket.geometries, false);
    bucket.geometries.forEach((g) => g.dispose());

    if (!mergedGeo) continue;
    mergedGeo.computeBoundingSphere();

    const mergedMesh = new THREE.Mesh(mergedGeo, bucket.material);
    mergedMesh.castShadow = bucket.castShadow;
    mergedMesh.receiveShadow = bucket.receiveShadow;
    mergedMesh.frustumCulled = true;
    mergedMesh.name = `merged_static_${createdMeshCount}`;
    rootGroup.add(mergedMesh);

    createdMeshCount += 1;
    mergedSourceCount += bucket.geometries.length;
    removable.add(bucket);
  }

  // Eliminamos las mallas originales que sí fueron fusionadas
  for (const obj of toRemove) {
    const key = `${obj.material.uuid}|${obj.castShadow ? 1 : 0}|${obj.receiveShadow ? 1 : 0}`;
    const bucket = buckets.get(key);
    if (bucket && removable.has(bucket) && obj.parent) {
      obj.parent.remove(obj);
    }
  }

  return { mergedSourceCount, createdMeshCount };
}
