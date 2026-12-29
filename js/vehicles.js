import * as THREE from "three";
import {
  makeCanopyCloth,
  makeGlassDirt,
  makePlateTexture,
  makeRubber,
  makeWeatheredPaint,
} from "./textures.js";

function std(color, extras = {}) {
  return new THREE.MeshStandardMaterial({
    color,
    roughness: extras.roughness ?? 0.72,
    metalness: extras.metalness ?? 0.05,
    map: extras.map || null,
    transparent: extras.transparent || false,
    opacity: extras.opacity ?? 1,
    emissive: extras.emissive ?? 0x000000,
    emissiveIntensity: extras.emissiveIntensity ?? 0,
    side: extras.side || THREE.FrontSide,
    envMapIntensity: extras.envMapIntensity ?? 1,
  });
}

function shadow(mesh, cast = true) {
  mesh.castShadow = cast;
  mesh.receiveShadow = true;
  return mesh;
}

function paintMat(color, wear = 0.4) {
  return new THREE.MeshPhysicalMaterial({
    color: 0xffffff,
    map: makeWeatheredPaint(color, wear),
    roughness: 0.34 + wear * 0.18,
    metalness: 0.22,
    clearcoat: 0.52,
    clearcoatRoughness: 0.22 + wear * 0.2,
    envMapIntensity: 1.05,
  });
}

function glassMat() {
  return new THREE.MeshPhysicalMaterial({
    color: 0x6d8f9c,
    map: makeGlassDirt(),
    roughness: 0.08,
    metalness: 0.12,
    transparent: true,
    opacity: 0.72,
    clearcoat: 1,
    clearcoatRoughness: 0.04,
    side: THREE.DoubleSide,
    depthWrite: false,
    envMapIntensity: 1.35,
  });
}

function cabinShade() {
  return std(0x1c2428, { roughness: 0.74 });
}

function rubberMat() {
  return std(0xffffff, { map: makeRubber(), roughness: 0.96, metalness: 0.02 });
}

function chromeMat() {
  return std(0xd8d2c6, { metalness: 0.86, roughness: 0.18, envMapIntensity: 1.2 });
}

function darkMat() {
  return std(0x1a1a1a, { roughness: 0.58, metalness: 0.22 });
}

function seatMat() {
  return std(0x3a2a20, { roughness: 0.86 });
}

function box(w, h, d, mat, x, y, z, rx = 0, ry = 0, rz = 0) {
  const mesh = shadow(new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat));
  mesh.position.set(x, y, z);
  mesh.rotation.set(rx, ry, rz);
  return mesh;
}

function cyl(rt, rb, h, mat, x, y, z, rx = 0, ry = 0, rz = 0, segs = 16) {
  const mesh = shadow(new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, segs), mat));
  mesh.position.set(x, y, z);
  mesh.rotation.set(rx, ry, rz);
  return mesh;
}

function sphere(r, mat, x, y, z, sx = 1, sy = 1, sz = 1) {
  const mesh = shadow(new THREE.Mesh(new THREE.SphereGeometry(r, 20, 16), mat));
  mesh.position.set(x, y, z);
  mesh.scale.set(sx, sy, sz);
  return mesh;
}

function plate(x, y, z, w = 0.4, h = 0.12, faceBack = true) {
  const mesh = shadow(new THREE.Mesh(
    new THREE.PlaneGeometry(w, h),
    new THREE.MeshStandardMaterial({ map: makePlateTexture(), roughness: 0.52 })
  ));
  mesh.position.set(x, y, z);
  if (faceBack) mesh.rotation.y = Math.PI;
  return mesh;
}

function lampBox(kind, x, y, z, w, h, face = 1) {
  const g = new THREE.Group();
  const housing = box(w + 0.05, h + 0.04, 0.07, darkMat(), 0, 0, 0);
  const spec = kind === "head"
    ? { color: 0xfff6d4, emissive: 0xffe4a8, i: 0.95 }
    : kind === "amber"
      ? { color: 0xe0a020, emissive: 0xb56d12, i: 0.55 }
      : { color: 0xb51f1f, emissive: 0x7c1212, i: 0.6 };
  const lens = shadow(new THREE.Mesh(
    new THREE.BoxGeometry(w, h, 0.03),
    std(spec.color, { roughness: 0.1, metalness: 0.18, emissive: spec.emissive, emissiveIntensity: spec.i })
  ));
  lens.position.z = 0.046 * face;
  g.add(housing, lens);
  g.position.set(x, y, z);
  if (face < 0) g.rotation.y = Math.PI;
  return g;
}

function roundLamp(x, y, z, r = 0.09) {
  const g = new THREE.Group();
  g.add(cyl(r + 0.018, r + 0.022, 0.05, chromeMat(), 0, 0, 0, Math.PI / 2, 0, 0, 18));
  const lens = shadow(new THREE.Mesh(
    new THREE.SphereGeometry(r, 16, 12),
    std(0xfff4c8, { roughness: 0.1, emissive: 0xffe08a, emissiveIntensity: 0.95 })
  ));
  lens.scale.z = 0.38;
  lens.position.z = 0.036;
  g.add(lens);
  g.position.set(x, y, z);
  return g;
}

function mirror(paint, x, y, z, side) {
  const g = new THREE.Group();
  g.add(cyl(0.012, 0.012, 0.16, darkMat(), side * 0.07, 0, 0, 0, 0, Math.PI / 2, 8));
  g.add(box(0.05, 0.1, 0.15, paint, side * 0.15, 0.01, 0));
  g.add(box(0.012, 0.08, 0.12, std(0xb9c8ce, { roughness: 0.12, metalness: 0.7 }), side * 0.178, 0.01, 0));
  g.position.set(x, y, z);
  return g;
}

function makeWheel(radius = 0.34, width = 0.22, opts = {}) {
  const g = new THREE.Group();
  const rubber = rubberMat();
  const steel = opts.steel
    ? std(0xb7b1a4, { metalness: 0.74, roughness: 0.3 })
    : std(0xd2cdc2, { metalness: 0.72, roughness: 0.26 });
  const tire = shadow(new THREE.Mesh(new THREE.TorusGeometry(radius * 0.68, radius * 0.32, 16, 28), rubber));
  tire.rotation.y = Math.PI / 2;
  const sidewall = shadow(new THREE.Mesh(new THREE.TorusGeometry(radius * 0.62, radius * 0.07, 8, 24), rubber));
  sidewall.rotation.y = Math.PI / 2;
  const rim = shadow(new THREE.Mesh(new THREE.CylinderGeometry(radius * 0.5, radius * 0.5, width * 0.58, 22), steel));
  rim.rotation.z = Math.PI / 2;
  const dish = shadow(new THREE.Mesh(new THREE.CylinderGeometry(radius * 0.3, radius * 0.42, width * 0.18, 18), steel));
  dish.rotation.z = Math.PI / 2;
  dish.position.x = width * 0.2;
  const hub = shadow(new THREE.Mesh(new THREE.CylinderGeometry(radius * 0.12, radius * 0.12, width * 0.82, 12), chromeMat()));
  hub.rotation.z = Math.PI / 2;
  g.add(tire, sidewall, rim, dish, hub);
  const spokes = opts.spokes ?? 5;
  for (let i = 0; i < spokes; i++) {
    const spoke = box(width * 0.1, radius * 0.08, radius * 0.58, steel, width * 0.14, 0, 0);
    spoke.rotation.x = (i / spokes) * Math.PI;
    g.add(spoke);
  }
  const lugs = opts.lugs ?? 5;
  for (let i = 0; i < lugs; i++) {
    const a = (i / lugs) * Math.PI * 2;
    const lug = shadow(new THREE.Mesh(new THREE.CylinderGeometry(radius * 0.038, radius * 0.038, width * 0.12, 6), chromeMat()));
    lug.rotation.z = Math.PI / 2;
    lug.position.set(width * 0.3, Math.cos(a) * radius * 0.18, Math.sin(a) * radius * 0.18);
    g.add(lug);
  }
  return g;
}

function addWheels(group, positions, radius, width, opts) {
  const wheels = [];
  positions.forEach(([x, z]) => {
    const w = makeWheel(radius, width, opts);
    w.position.set(x, radius, z);
    group.add(w);
    wheels.push(w);
  });
  group.userData.wheels = wheels;
}

function well(x, z, radius) {
  const mesh = shadow(new THREE.Mesh(
    new THREE.TorusGeometry(radius, 0.055, 8, 16, Math.PI),
    darkMat()
  ));
  mesh.rotation.y = Math.PI / 2;
  mesh.position.set(x, radius * 0.18, z);
  return mesh;
}

function dustBand(width, length, y) {
  return box(width, 0.05, length, std(0x8d7348, { roughness: 0.96, transparent: true, opacity: 0.3 }), 0, y, 0);
}

function roundedRectLoop(halfW, y0, y1, radius, nCorner = 5) {
  const r = Math.max(0.03, Math.min(radius, halfW - 0.02, (y1 - y0) * 0.48));
  const pts = [];
  const corners = [
    { cx: halfW - r, cy: y0 + r, a0: -Math.PI / 2, a1: 0 },
    { cx: halfW - r, cy: y1 - r, a0: 0, a1: Math.PI / 2 },
    { cx: -halfW + r, cy: y1 - r, a0: Math.PI / 2, a1: Math.PI },
    { cx: -halfW + r, cy: y0 + r, a0: Math.PI, a1: Math.PI * 1.5 },
  ];
  corners.forEach((c) => {
    for (let i = 0; i < nCorner; i++) {
      const t = i / nCorner;
      const a = c.a0 + (c.a1 - c.a0) * t;
      pts.push({ x: c.cx + Math.cos(a) * r, y: c.cy + Math.sin(a) * r });
    }
  });
  return pts;
}

function loft(stations, mat, nCorner = 5) {
  const loops = stations.map((st) => roundedRectLoop(st.halfW, st.floorY, st.roofY, st.cornerR ?? 0.08, nCorner));
  const n = loops[0].length;
  const positions = [];
  const uvs = [];
  const indices = [];
  loops.forEach((loop, si) => {
    const z = stations[si].z;
    const v = si / Math.max(1, loops.length - 1);
    loop.forEach((p, i) => {
      positions.push(p.x, p.y, z);
      uvs.push(i / n, v);
    });
  });
  for (let s = 0; s < loops.length - 1; s++) {
    for (let i = 0; i < n; i++) {
      const i0 = s * n + i;
      const i1 = s * n + ((i + 1) % n);
      const i2 = (s + 1) * n + i;
      const i3 = (s + 1) * n + ((i + 1) % n);
      indices.push(i0, i1, i2, i1, i3, i2);
    }
  }
  function cap(stationIndex, flip) {
    const st = stations[stationIndex];
    const loop = loops[stationIndex];
    const base = positions.length / 3;
    positions.push(0, (st.floorY + st.roofY) / 2, st.z);
    uvs.push(0.5, 0.5);
    const start = stationIndex * n;
    for (let i = 0; i < n; i++) {
      const a = start + i;
      const b = start + ((i + 1) % n);
      if (flip) indices.push(base, a, b);
      else indices.push(base, b, a);
    }
  }
  cap(0, true);
  cap(loops.length - 1, false);
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute("uv", new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return shadow(new THREE.Mesh(geo, mat));
}

function glassPane(w, h, x, y, z, rx = 0, ry = 0) {
  const mesh = shadow(new THREE.Mesh(new THREE.PlaneGeometry(w, h), glassMat()), false);
  mesh.position.set(x, y, z);
  mesh.rotation.set(rx, ry, 0);
  return mesh;
}

export function makeRaksha(colors = { body: 0xe0b000, canopy: 0x1f7a45 }) {
  const g = new THREE.Group();
  g.name = "raksha";
  const body = paintMat(colors.body, 0.36);
  const canopy = std(0xffffff, {
    map: makeCanopyCloth(colors.canopy),
    roughness: 0.9,
    side: THREE.DoubleSide,
  });
  const dark = darkMat();
  const chrome = chromeMat();
  const seat = seatMat();

  g.add(loft([
    { z: -1.08, halfW: 0.5, floorY: 0.36, roofY: 0.62, cornerR: 0.12 },
    { z: -0.86, halfW: 0.54, floorY: 0.34, roofY: 0.7, cornerR: 0.14 },
    { z: -0.22, halfW: 0.52, floorY: 0.34, roofY: 0.64, cornerR: 0.12 },
    { z: 0.22, halfW: 0.38, floorY: 0.36, roofY: 0.66, cornerR: 0.12 },
    { z: 0.68, halfW: 0.28, floorY: 0.38, roofY: 0.8, cornerR: 0.14 },
    { z: 1.02, halfW: 0.2, floorY: 0.42, roofY: 0.88, cornerR: 0.12 },
    { z: 1.18, halfW: 0.14, floorY: 0.48, roofY: 0.76, cornerR: 0.1 },
  ], body, 12));

  g.add(sphere(0.24, body, 0, 0.72, 1.0, 1.05, 0.72, 1.12));
  g.add(sphere(0.28, body, 0, 0.62, -0.98, 1.55, 0.62, 0.7));
  g.add(box(0.96, 0.05, 1.48, dark, 0, 0.4, -0.06));
  g.add(box(0.05, 0.22, 0.78, body, -0.52, 0.72, -0.4));
  g.add(box(0.05, 0.22, 0.78, body, 0.52, 0.72, -0.4));
  g.add(box(0.92, 0.46, 0.06, body, 0, 0.8, -1.04));
  g.add(cabinShadeBox());
  g.add(box(0.84, 0.08, 0.44, seat, 0, 0.74, -0.36));
  g.add(box(0.82, 0.3, 0.06, seat, 0, 0.94, -0.56));
  g.add(box(0.34, 0.07, 0.26, seat, 0, 0.8, 0.26));
  g.add(box(0.3, 0.22, 0.06, seat, 0, 0.96, 0.12));

  g.add(glassPane(0.58, 0.34, 0, 1.2, 0.62, -0.32));
  g.add(box(0.62, 0.028, 0.028, chrome, 0, 1.38, 0.54));
  g.add(box(0.028, 0.32, 0.028, chrome, -0.3, 1.2, 0.58));
  g.add(box(0.028, 0.32, 0.028, chrome, 0.3, 1.2, 0.58));

  g.add(cyl(0.015, 0.018, 0.52, chrome, -0.06, 0.52, 1.1, 0.22));
  g.add(cyl(0.015, 0.018, 0.52, chrome, 0.06, 0.52, 1.1, 0.22));
  g.add(cyl(0.022, 0.026, 0.28, chrome, 0, 0.94, 0.84, 0.5));
  g.add(cyl(0.015, 0.015, 0.56, chrome, 0, 1.1, 0.7, 0, 0, Math.PI / 2));
  g.add(cyl(0.02, 0.02, 0.12, dark, -0.3, 1.1, 0.7, 0, 0, Math.PI / 2, 8));
  g.add(cyl(0.02, 0.02, 0.12, dark, 0.3, 1.1, 0.7, 0, 0, Math.PI / 2, 8));

  const roof = shadow(new THREE.Mesh(
    new THREE.SphereGeometry(0.62, 22, 14, 0, Math.PI * 2, 0, Math.PI * 0.52),
    canopy
  ));
  roof.scale.set(0.9, 0.42, 1.18);
  roof.position.set(0, 1.22, -0.32);
  g.add(roof);
  g.add(box(1.0, 0.36, 0.025, canopy, 0, 1.24, -0.96));
  [[-0.46, 0.18], [0.46, 0.18], [-0.46, -0.84], [0.46, -0.84]].forEach(([x, z]) => {
    g.add(cyl(0.013, 0.013, 0.7, chrome, x, 1.16, z, 0, 0, 0, 8));
  });
  g.add(box(0.9, 0.035, 0.035, chrome, 0, 0.9, -0.4));
  g.add(box(0.035, 0.035, 0.72, chrome, -0.48, 0.9, -0.4));
  g.add(box(0.035, 0.035, 0.72, chrome, 0.48, 0.9, -0.4));

  const frontGuard = shadow(new THREE.Mesh(new THREE.TorusGeometry(0.27, 0.028, 8, 16, Math.PI), body));
  frontGuard.rotation.x = Math.PI / 2;
  frontGuard.position.set(0, 0.34, 1.14);
  g.add(frontGuard);
  [[-0.58, -0.5], [0.58, -0.5]].forEach(([x, z]) => {
    const guard = shadow(new THREE.Mesh(new THREE.TorusGeometry(0.3, 0.026, 8, 14, Math.PI), body));
    guard.rotation.x = Math.PI / 2;
    guard.position.set(x, 0.32, z);
    g.add(guard);
  });

  g.add(roundLamp(0, 0.76, 1.2, 0.1));
  g.add(lampBox("amber", -0.26, 0.68, 1.04, 0.08, 0.06));
  g.add(lampBox("amber", 0.26, 0.68, 1.04, 0.08, 0.06));
  g.add(lampBox("tail", -0.3, 0.56, -1.16, 0.12, 0.08, -1));
  g.add(lampBox("tail", 0.3, 0.56, -1.16, 0.12, 0.08, -1));
  g.add(plate(0, 0.42, -1.18, 0.28, 0.1, true));
  g.add(mirror(body, -0.36, 1.1, 0.62, -1));
  g.add(mirror(body, 0.36, 1.1, 0.62, 1));
  g.add(dustBand(0.98, 1.72, 0.32));
  g.add(box(0.58, 0.035, 0.14, dark, 0, 0.34, -1.12));

  const wheels = [];
  const front = makeWheel(0.26, 0.12, { lugs: 4, spokes: 5 });
  front.position.set(0, 0.26, 1.14);
  g.add(front);
  wheels.push(front);
  [[-0.58, -0.5], [0.58, -0.5]].forEach(([x, z]) => {
    const w = makeWheel(0.28, 0.14, { lugs: 4, spokes: 5 });
    w.position.set(x, 0.28, z);
    g.add(w);
    wheels.push(w);
  });
  g.userData.wheels = wheels;
  return g;
}

function cabinShadeBox() {
  return box(0.7, 0.26, 0.54, cabinShade(), 0, 0.82, -0.4);
}

export function makeSedan(color = 0xf2f0ea) {
  const g = new THREE.Group();
  g.name = "sedan";
  const paint = paintMat(color, 0.22);
  const dark = darkMat();
  const chrome = chromeMat();

  g.add(loft([
    { z: -2.16, halfW: 0.7, floorY: 0.28, roofY: 0.5, cornerR: 0.08 },
    { z: -1.98, halfW: 0.82, floorY: 0.3, roofY: 0.78, cornerR: 0.1 },
    { z: -1.28, halfW: 0.86, floorY: 0.32, roofY: 0.84, cornerR: 0.11 },
    { z: 0.42, halfW: 0.86, floorY: 0.32, roofY: 0.82, cornerR: 0.11 },
    { z: 1.18, halfW: 0.84, floorY: 0.32, roofY: 0.7, cornerR: 0.1 },
    { z: 1.92, halfW: 0.8, floorY: 0.3, roofY: 0.6, cornerR: 0.09 },
    { z: 2.14, halfW: 0.68, floorY: 0.28, roofY: 0.48, cornerR: 0.08 },
  ], paint, 12));

  g.add(loft([
    { z: -1.28, halfW: 0.7, floorY: 0.82, roofY: 1.12, cornerR: 0.08 },
    { z: -1.08, halfW: 0.74, floorY: 0.84, roofY: 1.4, cornerR: 0.1 },
    { z: 0.32, halfW: 0.74, floorY: 0.84, roofY: 1.42, cornerR: 0.1 },
    { z: 0.58, halfW: 0.72, floorY: 0.84, roofY: 1.26, cornerR: 0.09 },
    { z: 0.78, halfW: 0.68, floorY: 0.82, roofY: 0.94, cornerR: 0.08 },
  ], paint, 10));

  g.add(box(1.18, 0.28, 1.22, cabinShade(), 0, 1.02, -0.22));
  g.add(box(1.18, 0.08, 0.4, seatMat(), -0.28, 0.86, -0.08));
  g.add(box(1.18, 0.08, 0.4, seatMat(), 0.28, 0.86, -0.08));

  g.add(glassPane(1.22, 0.4, 0, 1.16, 0.74, -0.62));
  g.add(glassPane(1.16, 0.32, 0, 1.18, -1.22, 0.55));
  g.add(glassPane(0.56, 0.28, -0.78, 1.16, 0.08, 0, Math.PI / 2));
  g.add(glassPane(0.56, 0.28, 0.78, 1.16, 0.08, 0, -Math.PI / 2));
  g.add(glassPane(0.48, 0.26, -0.78, 1.16, -0.58, 0, Math.PI / 2));
  g.add(glassPane(0.48, 0.26, 0.78, 1.16, -0.58, 0, -Math.PI / 2));

  g.add(box(0.05, 0.3, 1.42, paint, -0.86, 0.96, -0.22));
  g.add(box(0.05, 0.3, 1.42, paint, 0.86, 0.96, -0.22));
  g.add(box(0.04, 0.38, 0.04, paint, -0.74, 1.12, 0.4));
  g.add(box(0.04, 0.38, 0.04, paint, 0.74, 1.12, 0.4));
  g.add(box(0.04, 0.36, 0.04, paint, -0.74, 1.12, -0.22));
  g.add(box(0.04, 0.36, 0.04, paint, 0.74, 1.12, -0.22));
  g.add(box(0.03, 0.026, 0.14, chrome, -0.87, 0.78, 0.16));
  g.add(box(0.03, 0.026, 0.14, chrome, 0.87, 0.78, 0.16));
  g.add(box(0.03, 0.026, 0.14, chrome, -0.87, 0.78, -0.46));
  g.add(box(0.03, 0.026, 0.14, chrome, 0.87, 0.78, -0.46));

  g.add(box(0.78, 0.14, 0.06, dark, 0, 0.48, 2.16));
  for (let i = 0; i < 4; i++) g.add(box(0.68, 0.012, 0.016, chrome, 0, 0.43 + i * 0.028, 2.19));
  g.add(box(1.62, 0.1, 0.14, chrome, 0, 0.3, 2.16));
  g.add(box(1.58, 0.1, 0.12, chrome, 0, 0.3, -2.16));
  [[-0.86, 1.18], [0.86, 1.18], [-0.86, -1.16], [0.86, -1.16]].forEach(([x, z]) => {
    g.add(well(x, z, 0.36));
  });
  g.add(lampBox("head", -0.54, 0.54, 2.14, 0.28, 0.12));
  g.add(lampBox("head", 0.54, 0.54, 2.14, 0.28, 0.12));
  g.add(lampBox("amber", -0.76, 0.5, 2.08, 0.1, 0.07));
  g.add(lampBox("amber", 0.76, 0.5, 2.08, 0.1, 0.07));
  g.add(lampBox("tail", -0.56, 0.54, -2.16, 0.22, 0.1, -1));
  g.add(lampBox("tail", 0.56, 0.54, -2.16, 0.22, 0.1, -1));
  g.add(mirror(paint, -0.88, 0.96, 0.38, -1));
  g.add(mirror(paint, 0.88, 0.96, 0.38, 1));
  g.add(plate(0, 0.4, -2.2, 0.4, 0.12, true));
  g.add(plate(0, 0.38, 2.22, 0.36, 0.11, false));
  g.add(cyl(0.03, 0.03, 0.14, chrome, 0.46, 0.24, -2.14, Math.PI / 2, 0, 0, 10));
  g.add(box(0.14, 0.18, 0.024, dark, -0.78, 0.22, -1.5));
  g.add(box(0.14, 0.18, 0.024, dark, 0.78, 0.22, -1.5));
  g.add(dustBand(1.66, 3.8, 0.28));
  addWheels(g, [[-0.86, 1.18], [0.86, 1.18], [-0.86, -1.16], [0.86, -1.16]], 0.33, 0.22);
  return g;
}

export function makePickup(color = 0xe8e4d8) {
  const g = new THREE.Group();
  g.name = "pickup";
  const paint = paintMat(color, 0.5);
  const dark = darkMat();
  const chrome = chromeMat();
  const bed = std(0x4a4338, { roughness: 0.94 });
  const rust = std(0x8a5a38, { roughness: 0.9 });

  g.add(loft([
    { z: -2.28, halfW: 0.74, floorY: 0.32, roofY: 0.7, cornerR: 0.08 },
    { z: -2.08, halfW: 0.86, floorY: 0.34, roofY: 1.06, cornerR: 0.1 },
    { z: -0.28, halfW: 0.88, floorY: 0.34, roofY: 1.08, cornerR: 0.1 },
    { z: -0.12, halfW: 0.88, floorY: 0.34, roofY: 0.92, cornerR: 0.1 },
    { z: 0.72, halfW: 0.88, floorY: 0.34, roofY: 0.9, cornerR: 0.1 },
    { z: 1.28, halfW: 0.86, floorY: 0.34, roofY: 0.78, cornerR: 0.1 },
    { z: 2.18, halfW: 0.82, floorY: 0.32, roofY: 0.66, cornerR: 0.09 },
    { z: 2.38, halfW: 0.7, floorY: 0.32, roofY: 0.52, cornerR: 0.08 },
  ], paint, 12));

  g.add(loft([
    { z: -0.18, halfW: 0.78, floorY: 0.9, roofY: 1.18, cornerR: 0.08 },
    { z: -0.02, halfW: 0.8, floorY: 0.92, roofY: 1.5, cornerR: 0.1 },
    { z: 0.78, halfW: 0.8, floorY: 0.92, roofY: 1.52, cornerR: 0.1 },
    { z: 1.02, halfW: 0.76, floorY: 0.9, roofY: 1.22, cornerR: 0.08 },
  ], paint, 10));

  g.add(box(1.22, 0.28, 0.82, cabinShade(), 0, 1.1, 0.4));
  g.add(box(1.22, 0.08, 0.38, seatMat(), 0, 0.96, 0.36));
  g.add(glassPane(1.28, 0.38, 0, 1.24, 1.08, -0.4));
  g.add(glassPane(1.22, 0.28, 0, 1.24, -0.12));
  g.add(glassPane(0.54, 0.28, -0.84, 1.24, 0.42, 0, Math.PI / 2));
  g.add(glassPane(0.54, 0.28, 0.84, 1.24, 0.42, 0, -Math.PI / 2));
  g.add(box(0.04, 0.36, 0.04, paint, -0.8, 1.18, 0.76));
  g.add(box(0.04, 0.36, 0.04, paint, 0.8, 1.18, 0.76));
  g.add(box(0.03, 0.026, 0.14, chrome, -0.9, 0.98, 0.5));
  g.add(box(0.03, 0.026, 0.14, chrome, 0.9, 0.98, 0.5));

  g.add(box(1.46, 0.05, 1.78, bed, 0, 0.78, -1.18));
  g.add(box(0.06, 0.34, 1.78, paint, -0.78, 0.96, -1.18));
  g.add(box(0.06, 0.34, 1.78, paint, 0.78, 0.96, -1.18));
  g.add(box(1.5, 0.32, 0.06, paint, 0, 0.96, -2.1));
  g.add(box(1.46, 0.3, 0.06, paint, 0, 0.96, -0.28));
  g.add(box(0.22, 0.03, 0.28, rust, 0.4, 0.82, -1.86));
  g.add(box(0.18, 0.12, 0.22, std(0x6b4a28, { roughness: 0.92 }), -0.38, 0.88, -1.48));

  g.add(box(1.02, 0.2, 0.06, dark, 0, 0.56, 2.4));
  for (let i = 0; i < 4; i++) g.add(box(0.9, 0.012, 0.016, chrome, 0, 0.5 + i * 0.04, 2.44));
  g.add(box(1.74, 0.12, 0.14, chrome, 0, 0.34, 2.42));
  g.add(box(1.68, 0.11, 0.12, chrome, 0, 0.34, -2.3));
  [[-0.9, 1.42], [0.9, 1.42], [-0.9, -1.4], [0.9, -1.4]].forEach(([x, z]) => {
    g.add(well(x, z, 0.42));
  });
  g.add(lampBox("head", -0.62, 0.62, 2.4, 0.28, 0.13));
  g.add(lampBox("head", 0.62, 0.62, 2.4, 0.28, 0.13));
  g.add(lampBox("amber", -0.84, 0.56, 2.32, 0.1, 0.08));
  g.add(lampBox("amber", 0.84, 0.56, 2.32, 0.1, 0.08));
  g.add(lampBox("tail", -0.64, 0.76, -2.3, 0.16, 0.12, -1));
  g.add(lampBox("tail", 0.64, 0.76, -2.3, 0.16, 0.12, -1));
  g.add(mirror(paint, -0.92, 1.12, 0.74, -1));
  g.add(mirror(paint, 0.92, 1.12, 0.74, 1));
  g.add(plate(0, 0.5, -2.34, 0.4, 0.12, true));
  g.add(box(0.18, 0.22, 0.024, dark, -0.84, 0.22, -1.82));
  g.add(box(0.18, 0.22, 0.024, dark, 0.84, 0.22, -1.82));
  g.add(cyl(0.036, 0.036, 0.16, chrome, -0.46, 0.26, -2.3, Math.PI / 2, 0, 0, 10));
  g.add(dustBand(1.74, 4.4, 0.3));
  addWheels(g, [[-0.92, 1.42], [0.92, 1.42], [-0.92, -1.4], [0.92, -1.4]], 0.4, 0.26, { steel: true, lugs: 6 });
  return g;
}

export function makeMinibus(color = 0xf4f1e8) {
  const g = new THREE.Group();
  g.name = "minibus";
  const paint = paintMat(color, 0.22);
  const dark = darkMat();
  const chrome = chromeMat();
  const stripe = std(0x1f6b45, { roughness: 0.48, metalness: 0.12 });
  const gold = std(0xd4bc72, { roughness: 0.46 });

  g.add(loft([
    { z: -2.62, halfW: 0.82, floorY: 0.34, roofY: 0.78, cornerR: 0.1 },
    { z: -2.42, halfW: 0.92, floorY: 0.34, roofY: 1.86, cornerR: 0.14 },
    { z: -2.1, halfW: 0.94, floorY: 0.34, roofY: 1.96, cornerR: 0.14 },
    { z: 1.7, halfW: 0.94, floorY: 0.34, roofY: 1.96, cornerR: 0.14 },
    { z: 2.08, halfW: 0.92, floorY: 0.34, roofY: 1.88, cornerR: 0.14 },
    { z: 2.42, halfW: 0.88, floorY: 0.34, roofY: 1.42, cornerR: 0.12 },
    { z: 2.64, halfW: 0.76, floorY: 0.34, roofY: 0.86, cornerR: 0.1 },
  ], paint, 12));

  g.add(box(1.42, 0.7, 4.0, cabinShade(), 0, 1.22, -0.08));
  g.add(glassPane(1.52, 0.48, 0, 1.5, 2.42, -0.42));
  g.add(glassPane(1.38, 0.36, 0, 1.48, -2.52));
  for (let i = 0; i < 4; i++) {
    const z = 1.12 - i * 0.86;
    g.add(glassPane(0.66, 0.44, -0.98, 1.48, z, 0, Math.PI / 2));
    g.add(glassPane(0.66, 0.44, 0.98, 1.48, z, 0, -Math.PI / 2));
    g.add(box(0.04, 0.5, 0.05, paint, -0.99, 1.48, z - 0.38));
    g.add(box(0.04, 0.5, 0.05, paint, 0.99, 1.48, z - 0.38));
  }
  g.add(box(1.9, 0.12, 5.05, stripe, 0, 1.02, -0.02));
  g.add(box(1.91, 0.03, 5.06, gold, 0, 1.1, -0.02));
  g.add(box(0.035, 1.14, 0.76, paint, 0.96, 1.08, 1.4));
  g.add(glassPane(0.56, 0.42, 1.0, 1.46, 1.4, 0, -Math.PI / 2));
  g.add(box(0.02, 0.04, 0.12, chrome, 1.02, 1.02, 1.16));
  g.add(box(0.02, 1.12, 0.02, dark, 0.985, 1.08, 1.04));
  g.add(box(0.02, 1.12, 0.02, dark, 0.985, 1.08, 1.78));

  g.add(box(1.08, 0.18, 0.05, dark, 0, 0.66, 2.64));
  g.add(box(1.88, 0.12, 0.12, chrome, 0, 0.36, 2.66));
  g.add(box(1.84, 0.12, 0.12, chrome, 0, 0.36, -2.62));
  g.add(box(0.82, 0.1, 0.04, dark, 0, 1.76, 2.18));
  g.add(box(0.7, 0.06, 0.02, std(0xe8d7a0, { emissive: 0x6a5420, emissiveIntensity: 0.18 }), 0, 1.76, 2.21));
  [[-0.98, 1.62], [0.98, 1.62], [-0.98, -1.6], [0.98, -1.6]].forEach(([x, z]) => {
    g.add(well(x, z, 0.44));
  });
  g.add(lampBox("head", -0.66, 0.72, 2.64, 0.26, 0.13));
  g.add(lampBox("head", 0.66, 0.72, 2.64, 0.26, 0.13));
  g.add(lampBox("amber", -0.86, 0.66, 2.54, 0.1, 0.08));
  g.add(lampBox("amber", 0.86, 0.66, 2.54, 0.1, 0.08));
  g.add(lampBox("tail", -0.68, 0.78, -2.62, 0.18, 0.13, -1));
  g.add(lampBox("tail", 0.68, 0.78, -2.62, 0.18, 0.13, -1));
  g.add(mirror(paint, -1.0, 1.28, 2.04, -1));
  g.add(mirror(paint, 1.0, 1.28, 2.04, 1));
  g.add(plate(0, 0.5, -2.68, 0.4, 0.12, true));
  g.add(dustBand(1.88, 5.05, 0.32));
  addWheels(g, [[-0.98, 1.62], [0.98, 1.62], [-0.98, -1.6], [0.98, -1.6]], 0.41, 0.26, { lugs: 6 });
  return g;
}
