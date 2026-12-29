import * as THREE from "three";
import {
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
    roughness: 0.36 + wear * 0.16,
    metalness: 0.2,
    clearcoat: 0.46,
    clearcoatRoughness: 0.26 + wear * 0.18,
  });
}

function glassMat() {
  return new THREE.MeshPhysicalMaterial({
    color: 0xc5dbe4,
    map: makeGlassDirt(),
    roughness: 0.08,
    metalness: 0.12,
    transparent: true,
    opacity: 0.58,
    clearcoat: 1,
    clearcoatRoughness: 0.06,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
}

function cabinShade() {
  return std(0x1c2428, { roughness: 0.74 });
}

function rubberMat() {
  return std(0xffffff, { map: makeRubber(), roughness: 0.96, metalness: 0.02 });
}

function chromeMat() {
  return std(0xd8d2c6, { metalness: 0.86, roughness: 0.18 });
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

function cyl(rt, rb, h, mat, x, y, z, rx = 0, ry = 0, rz = 0, segs = 14) {
  const mesh = shadow(new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, segs), mat));
  mesh.position.set(x, y, z);
  mesh.rotation.set(rx, ry, rz);
  return mesh;
}

function sphere(r, mat, x, y, z, sx = 1, sy = 1, sz = 1) {
  const mesh = shadow(new THREE.Mesh(new THREE.SphereGeometry(r, 18, 14), mat));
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
  const housing = box(w + 0.06, h + 0.05, 0.08, darkMat(), 0, 0, 0);
  const spec = kind === "head"
    ? { color: 0xfff6d4, emissive: 0xffe4a8, i: 0.95 }
    : kind === "amber"
      ? { color: 0xe0a020, emissive: 0xb56d12, i: 0.55 }
      : { color: 0xb51f1f, emissive: 0x7c1212, i: 0.6 };
  const lens = shadow(new THREE.Mesh(
    new THREE.BoxGeometry(w, h, 0.035),
    std(spec.color, { roughness: 0.12, metalness: 0.18, emissive: spec.emissive, emissiveIntensity: spec.i })
  ));
  lens.position.z = 0.05 * face;
  g.add(housing, lens);
  g.position.set(x, y, z);
  if (face < 0) g.rotation.y = Math.PI;
  return g;
}

function roundLamp(x, y, z, r = 0.09) {
  const g = new THREE.Group();
  g.add(cyl(r + 0.02, r + 0.024, 0.055, chromeMat(), 0, 0, 0, Math.PI / 2, 0, 0, 18));
  const lens = shadow(new THREE.Mesh(
    new THREE.SphereGeometry(r, 16, 12),
    std(0xfff4c8, { roughness: 0.1, emissive: 0xffe08a, emissiveIntensity: 0.95 })
  ));
  lens.scale.z = 0.38;
  lens.position.z = 0.038;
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

function arch(mat, x, y, z, radius) {
  const mesh = shadow(new THREE.Mesh(new THREE.TorusGeometry(radius, 0.05, 8, 16, Math.PI), mat));
  mesh.rotation.y = Math.PI / 2;
  mesh.position.set(x, y, z);
  return mesh;
}

function makeWheel(radius = 0.34, width = 0.22, opts = {}) {
  const g = new THREE.Group();
  const rubber = rubberMat();
  const steel = opts.steel
    ? std(0xb7b1a4, { metalness: 0.74, roughness: 0.3 })
    : std(0xd2cdc2, { metalness: 0.72, roughness: 0.26 });
  const tire = shadow(new THREE.Mesh(new THREE.TorusGeometry(radius * 0.68, radius * 0.32, 14, 28), rubber));
  tire.rotation.y = Math.PI / 2;
  const sidewall = shadow(new THREE.Mesh(new THREE.TorusGeometry(radius * 0.62, radius * 0.08, 8, 22), rubber));
  sidewall.rotation.y = Math.PI / 2;
  const rim = shadow(new THREE.Mesh(new THREE.CylinderGeometry(radius * 0.5, radius * 0.5, width * 0.58, 20), steel));
  rim.rotation.z = Math.PI / 2;
  const dish = shadow(new THREE.Mesh(new THREE.CylinderGeometry(radius * 0.32, radius * 0.42, width * 0.18, 18), steel));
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

function dustBand(width, length, y) {
  return box(width, 0.06, length, std(0x8d7348, { roughness: 0.96, transparent: true, opacity: 0.34 }), 0, y, 0);
}

function addProfile(shape, profile) {
  const first = profile[0];
  shape.moveTo(first.z, first.y);
  for (let i = 1; i < profile.length; i++) {
    const p = profile[i];
    if (p.cx != null) shape.quadraticCurveTo(p.cx, p.cy, p.z, p.y);
    else shape.lineTo(p.z, p.y);
  }
  shape.closePath();
}

function extrudeSide(profile, width, mat, bevel = 0.04) {
  const shape = new THREE.Shape();
  addProfile(shape, profile);
  const depth = Math.max(0.05, width - bevel * 2);
  const geo = new THREE.ExtrudeGeometry(shape, {
    depth,
    bevelEnabled: true,
    bevelThickness: bevel,
    bevelSize: bevel,
    bevelSegments: 3,
    curveSegments: 10,
    steps: 1,
  });
  geo.translate(0, 0, -depth / 2);
  geo.rotateY(-Math.PI / 2);
  geo.computeVertexNormals();
  return shadow(new THREE.Mesh(geo, mat));
}

function cabinVolume(w, h, d, x, y, z) {
  return box(w, h, d, cabinShade(), x, y, z);
}

export function makeRaksha(colors = { body: 0xe0b000, canopy: 0x1f7a45 }) {
  const g = new THREE.Group();
  g.name = "raksha";
  const body = paintMat(colors.body, 0.34);
  const canopy = std(colors.canopy, { roughness: 0.88 });
  const dark = darkMat();
  const chrome = chromeMat();
  const glass = glassMat();
  const seat = seatMat();

  g.add(box(1.02, 0.08, 1.55, dark, 0, 0.38, -0.08));
  g.add(extrudeSide([
    { z: 1.18, y: 0.32 },
    { z: 1.22, y: 0.52 },
    { z: 1.04, y: 0.74, cx: 1.2, cy: 0.64 },
    { z: 0.62, y: 0.9 },
    { z: 0.48, y: 1.08 },
    { z: -0.18, y: 1.1 },
    { z: -0.22, y: 0.7 },
    { z: -0.96, y: 0.66 },
    { z: -1.02, y: 0.42, cx: -1.08, cy: 0.58 },
    { z: -0.9, y: 0.32 },
  ], 0.96, body, 0.05));
  g.add(sphere(0.3, body, 0, 0.62, 1.0, 1.5, 0.88, 1.18));
  g.add(sphere(0.34, body, 0, 0.62, -0.92, 1.42, 0.78, 0.72));
  g.add(box(0.07, 0.38, 0.68, body, -0.5, 0.76, -0.4));
  g.add(box(0.07, 0.38, 0.68, body, 0.5, 0.76, -0.4));
  g.add(box(0.78, 0.22, 0.07, body, 0, 0.58, -1.06));
  g.add(cabinVolume(0.86, 0.36, 0.7, 0, 0.86, -0.38));
  g.add(box(0.9, 0.08, 0.44, seat, 0, 0.76, -0.32));
  g.add(box(0.88, 0.34, 0.07, seat, 0, 0.98, -0.54));
  g.add(box(0.4, 0.08, 0.3, seat, 0, 0.84, 0.32));
  g.add(box(0.36, 0.26, 0.07, seat, 0, 1.02, 0.16));

  g.add(box(0.7, 0.4, 0.025, glass, 0, 1.26, 0.62, -0.2));
  g.add(box(0.74, 0.035, 0.035, chrome, 0, 1.46, 0.58));
  g.add(box(0.035, 0.38, 0.03, chrome, -0.35, 1.26, 0.61));
  g.add(box(0.035, 0.38, 0.03, chrome, 0.35, 1.26, 0.61));

  g.add(cyl(0.016, 0.02, 0.52, chrome, -0.07, 0.5, 1.12, 0.18));
  g.add(cyl(0.016, 0.02, 0.52, chrome, 0.07, 0.5, 1.12, 0.18));
  g.add(cyl(0.026, 0.03, 0.28, chrome, 0, 0.96, 0.92, 0.42));
  g.add(cyl(0.016, 0.016, 0.62, chrome, 0, 1.12, 0.78, 0, 0, Math.PI / 2));
  g.add(cyl(0.024, 0.024, 0.12, dark, -0.34, 1.12, 0.78, 0, 0, Math.PI / 2, 8));
  g.add(cyl(0.024, 0.024, 0.12, dark, 0.34, 1.12, 0.78, 0, 0, Math.PI / 2, 8));

  const roof = shadow(new THREE.Mesh(
    new THREE.SphereGeometry(0.66, 20, 14, 0, Math.PI * 2, 0, Math.PI * 0.5),
    canopy
  ));
  roof.scale.set(0.92, 0.38, 1.12);
  roof.position.set(0, 1.46, -0.3);
  g.add(roof);
  g.add(box(1.08, 0.28, 0.03, canopy, 0, 1.4, -0.98));
  [[-0.48, 0.32], [0.48, 0.32], [-0.48, -0.84], [0.48, -0.84]].forEach(([x, z]) => {
    g.add(cyl(0.015, 0.015, 0.7, chrome, x, 1.26, z, 0, 0, 0, 8));
  });

  const frontGuard = shadow(new THREE.Mesh(new THREE.TorusGeometry(0.3, 0.034, 8, 16, Math.PI), body));
  frontGuard.rotation.x = Math.PI / 2;
  frontGuard.position.set(0, 0.34, 1.14);
  g.add(frontGuard);
  [[-0.62, -0.5], [0.62, -0.5]].forEach(([x, z]) => {
    const guard = shadow(new THREE.Mesh(new THREE.TorusGeometry(0.32, 0.03, 8, 14, Math.PI), body));
    guard.rotation.x = Math.PI / 2;
    guard.position.set(x, 0.32, z);
    g.add(guard);
  });

  g.add(roundLamp(0, 0.78, 1.18, 0.1));
  g.add(lampBox("amber", -0.4, 0.74, 0.96, 0.08, 0.06));
  g.add(lampBox("amber", 0.4, 0.74, 0.96, 0.08, 0.06));
  g.add(lampBox("tail", -0.34, 0.62, -1.12, 0.14, 0.08, -1));
  g.add(lampBox("tail", 0.34, 0.62, -1.12, 0.14, 0.08, -1));
  g.add(plate(0, 0.46, -1.14, 0.28, 0.1, true));
  g.add(mirror(body, -0.42, 1.16, 0.7, -1));
  g.add(mirror(body, 0.42, 1.16, 0.7, 1));
  g.add(dustBand(1.02, 1.55, 0.32));
  g.add(box(0.7, 0.04, 0.18, dark, 0, 0.34, -1.08));

  const wheels = [];
  const front = makeWheel(0.26, 0.12, { lugs: 4, spokes: 5 });
  front.position.set(0, 0.26, 1.14);
  g.add(front);
  wheels.push(front);
  [[-0.62, -0.5], [0.62, -0.5]].forEach(([x, z]) => {
    const w = makeWheel(0.28, 0.14, { lugs: 4, spokes: 5 });
    w.position.set(x, 0.28, z);
    g.add(w);
    wheels.push(w);
  });
  g.userData.wheels = wheels;
  return g;
}

export function makeSedan(color = 0xf2f0ea) {
  const g = new THREE.Group();
  g.name = "sedan";
  const paint = paintMat(color, 0.22);
  const glass = glassMat();
  const dark = darkMat();
  const chrome = chromeMat();

  const body = extrudeSide([
    { z: 2.12, y: 0.3 },
    { z: 2.16, y: 0.48 },
    { z: 2.02, y: 0.66, cx: 2.16, cy: 0.58 },
    { z: 1.18, y: 0.76 },
    { z: 0.78, y: 0.84 },
    { z: 0.52, y: 1.18, cx: 0.7, cy: 0.96 },
    { z: 0.28, y: 1.4, cx: 0.42, cy: 1.34 },
    { z: -0.82, y: 1.42 },
    { z: -1.18, y: 1.12, cx: -1.02, cy: 1.36 },
    { z: -1.42, y: 0.86 },
    { z: -2.02, y: 0.78 },
    { z: -2.14, y: 0.5, cx: -2.16, cy: 0.66 },
    { z: -2.1, y: 0.3 },
  ], 1.68, paint, 0.045);

  g.add(body);
  g.add(cabinVolume(1.36, 0.42, 1.48, 0, 1.08, -0.22));
  g.add(box(1.22, 0.08, 0.42, seatMat(), -0.28, 0.86, -0.08));
  g.add(box(1.22, 0.08, 0.42, seatMat(), 0.28, 0.86, -0.08));
  g.add(box(1.36, 0.36, 0.03, glass, 0, 1.14, 0.7, -0.52));
  g.add(box(1.3, 0.32, 0.03, glass, 0, 1.14, -1.14, 0.5));
  g.add(box(0.03, 0.3, 0.62, glass, -0.88, 1.14, 0.16));
  g.add(box(0.03, 0.3, 0.62, glass, 0.88, 1.14, 0.16));
  g.add(box(0.03, 0.28, 0.52, glass, -0.88, 1.14, -0.52));
  g.add(box(0.03, 0.28, 0.52, glass, 0.88, 1.14, -0.52));
  g.add(box(0.05, 0.42, 0.05, paint, -0.8, 1.12, 0.5));
  g.add(box(0.05, 0.42, 0.05, paint, 0.8, 1.12, 0.5));
  g.add(box(0.045, 0.4, 0.045, paint, -0.8, 1.12, -0.16));
  g.add(box(0.045, 0.4, 0.045, paint, 0.8, 1.12, -0.16));
  g.add(box(0.045, 0.38, 0.045, paint, -0.8, 1.12, -0.82));
  g.add(box(0.045, 0.38, 0.045, paint, 0.8, 1.12, -0.82));
  g.add(box(0.03, 0.028, 0.14, chrome, -0.86, 0.78, 0.18));
  g.add(box(0.03, 0.028, 0.14, chrome, 0.86, 0.78, 0.18));
  g.add(box(0.03, 0.028, 0.14, chrome, -0.86, 0.78, -0.42));
  g.add(box(0.03, 0.028, 0.14, chrome, 0.86, 0.78, -0.42));

  g.add(box(0.82, 0.16, 0.06, dark, 0, 0.5, 2.16));
  for (let i = 0; i < 5; i++) g.add(box(0.72, 0.012, 0.018, chrome, 0, 0.44 + i * 0.028, 2.19));
  g.add(box(1.74, 0.12, 0.16, chrome, 0, 0.3, 2.16));
  g.add(box(1.7, 0.12, 0.14, chrome, 0, 0.3, -2.12));
  [[-0.86, 1.2], [0.86, 1.2], [-0.86, -1.18], [0.86, -1.18]].forEach(([x, z]) => {
    g.add(arch(paint, x, 0.34, z, 0.38));
  });
  g.add(lampBox("head", -0.56, 0.56, 2.14, 0.28, 0.13));
  g.add(lampBox("head", 0.56, 0.56, 2.14, 0.28, 0.13));
  g.add(lampBox("amber", -0.78, 0.52, 2.08, 0.1, 0.08));
  g.add(lampBox("amber", 0.78, 0.52, 2.08, 0.1, 0.08));
  g.add(lampBox("tail", -0.58, 0.56, -2.12, 0.24, 0.11, -1));
  g.add(lampBox("tail", 0.58, 0.56, -2.12, 0.24, 0.11, -1));
  g.add(mirror(paint, -0.9, 0.98, 0.42, -1));
  g.add(mirror(paint, 0.9, 0.98, 0.42, 1));
  g.add(plate(0, 0.42, -2.18, 0.4, 0.12, true));
  g.add(plate(0, 0.4, 2.22, 0.36, 0.11, false));
  g.add(cyl(0.032, 0.032, 0.14, chrome, 0.48, 0.24, -2.14, Math.PI / 2, 0, 0, 10));
  g.add(box(0.16, 0.2, 0.025, dark, -0.8, 0.22, -1.52));
  g.add(box(0.16, 0.2, 0.025, dark, 0.8, 0.22, -1.52));
  g.add(dustBand(1.7, 3.7, 0.28));
  addWheels(g, [[-0.86, 1.2], [0.86, 1.2], [-0.86, -1.18], [0.86, -1.18]], 0.33, 0.22);
  return g;
}

export function makePickup(color = 0xe8e4d8) {
  const g = new THREE.Group();
  g.name = "pickup";
  const paint = paintMat(color, 0.48);
  const glass = glassMat();
  const dark = darkMat();
  const chrome = chromeMat();
  const bed = std(0x4a4338, { roughness: 0.94 });
  const rust = std(0x8a5a38, { roughness: 0.9 });

  const hull = extrudeSide([
    { z: 2.34, y: 0.32 },
    { z: 2.38, y: 0.52 },
    { z: 2.24, y: 0.7, cx: 2.38, cy: 0.62 },
    { z: 1.28, y: 0.8 },
    { z: 1.08, y: 0.86 },
    { z: 0.86, y: 1.28, cx: 1.0, cy: 1.02 },
    { z: 0.7, y: 1.5, cx: 0.8, cy: 1.44 },
    { z: -0.18, y: 1.52 },
    { z: -0.28, y: 1.16, cx: -0.2, cy: 1.4 },
    { z: -0.32, y: 1.1 },
    { z: -2.18, y: 1.08 },
    { z: -2.3, y: 0.54, cx: -2.32, cy: 0.96 },
    { z: -2.26, y: 0.32 },
  ], 1.74, paint, 0.045);

  g.add(hull);
  g.add(cabinVolume(1.42, 0.42, 1.05, 0, 1.16, 0.42));
  g.add(box(1.28, 0.08, 0.4, seatMat(), 0, 0.96, 0.38));
  g.add(box(1.42, 0.38, 0.03, glass, 0, 1.22, 1.04, -0.34));
  g.add(box(1.34, 0.3, 0.03, glass, 0, 1.2, -0.12));
  g.add(box(0.03, 0.3, 0.62, glass, -0.92, 1.2, 0.46));
  g.add(box(0.03, 0.3, 0.62, glass, 0.92, 1.2, 0.46));
  g.add(box(0.05, 0.4, 0.05, paint, -0.82, 1.18, 0.82));
  g.add(box(0.05, 0.4, 0.05, paint, 0.82, 1.18, 0.82));
  g.add(box(0.05, 0.36, 0.05, paint, -0.82, 1.18, 0.08));
  g.add(box(0.05, 0.36, 0.05, paint, 0.82, 1.18, 0.08));
  g.add(box(0.03, 0.028, 0.14, chrome, -0.9, 0.98, 0.52));
  g.add(box(0.03, 0.028, 0.14, chrome, 0.9, 0.98, 0.52));

  g.add(box(1.48, 0.05, 1.78, bed, 0, 0.78, -1.18));
  g.add(box(0.06, 0.32, 1.78, paint, -0.78, 0.96, -1.18));
  g.add(box(0.06, 0.32, 1.78, paint, 0.78, 0.96, -1.18));
  g.add(box(1.5, 0.3, 0.06, paint, 0, 0.96, -2.08));
  g.add(box(1.46, 0.28, 0.06, paint, 0, 0.96, -0.3));
  g.add(box(0.22, 0.03, 0.28, rust, 0.42, 0.82, -1.86));
  g.add(box(0.18, 0.12, 0.22, std(0x6b4a28, { roughness: 0.92 }), -0.4, 0.88, -1.5));

  g.add(box(1.08, 0.22, 0.06, dark, 0, 0.58, 2.4));
  for (let i = 0; i < 4; i++) g.add(box(0.96, 0.014, 0.018, chrome, 0, 0.5 + i * 0.042, 2.44));
  g.add(box(1.82, 0.13, 0.16, chrome, 0, 0.34, 2.42));
  g.add(box(1.74, 0.12, 0.14, chrome, 0, 0.34, -2.28));
  [[-0.9, 1.44], [0.9, 1.44], [-0.9, -1.42], [0.9, -1.42]].forEach(([x, z]) => {
    g.add(arch(paint, x, 0.4, z, 0.44));
  });
  g.add(lampBox("head", -0.64, 0.64, 2.4, 0.3, 0.14));
  g.add(lampBox("head", 0.64, 0.64, 2.4, 0.3, 0.14));
  g.add(lampBox("amber", -0.86, 0.58, 2.32, 0.1, 0.08));
  g.add(lampBox("amber", 0.86, 0.58, 2.32, 0.1, 0.08));
  g.add(lampBox("tail", -0.66, 0.78, -2.28, 0.18, 0.12, -1));
  g.add(lampBox("tail", 0.66, 0.78, -2.28, 0.18, 0.12, -1));
  g.add(mirror(paint, -0.94, 1.12, 0.78, -1));
  g.add(mirror(paint, 0.94, 1.12, 0.78, 1));
  g.add(plate(0, 0.52, -2.32, 0.4, 0.12, true));
  g.add(box(0.2, 0.24, 0.025, dark, -0.86, 0.22, -1.84));
  g.add(box(0.2, 0.24, 0.025, dark, 0.86, 0.22, -1.84));
  g.add(cyl(0.038, 0.038, 0.16, chrome, -0.48, 0.26, -2.3, Math.PI / 2, 0, 0, 10));
  g.add(dustBand(1.76, 4.3, 0.3));
  addWheels(g, [[-0.92, 1.44], [0.92, 1.44], [-0.92, -1.42], [0.92, -1.42]], 0.4, 0.26, { steel: true, lugs: 6 });
  return g;
}

export function makeMinibus(color = 0xf4f1e8) {
  const g = new THREE.Group();
  g.name = "minibus";
  const paint = paintMat(color, 0.2);
  const glass = glassMat();
  const dark = darkMat();
  const chrome = chromeMat();
  const stripe = std(0x1f6b45, { roughness: 0.48, metalness: 0.12 });
  const gold = std(0xd4bc72, { roughness: 0.46 });

  const hull = extrudeSide([
    { z: 2.62, y: 0.34 },
    { z: 2.66, y: 0.62 },
    { z: 2.5, y: 0.92, cx: 2.66, cy: 0.78 },
    { z: 2.32, y: 1.18 },
    { z: 2.08, y: 1.72, cx: 2.28, cy: 1.42 },
    { z: 1.78, y: 1.94, cx: 1.98, cy: 1.9 },
    { z: -2.22, y: 1.96 },
    { z: -2.52, y: 1.72, cx: -2.46, cy: 1.92 },
    { z: -2.62, y: 0.7 },
    { z: -2.56, y: 0.34, cx: -2.66, cy: 0.46 },
  ], 1.9, paint, 0.05);

  g.add(hull);
  g.add(cabinVolume(1.62, 0.92, 4.4, 0, 1.28, -0.08));
  g.add(box(1.7, 0.56, 0.03, glass, 0, 1.48, 2.34, -0.3));
  g.add(box(1.52, 0.42, 0.03, glass, 0, 1.44, -2.58));
  for (let i = 0; i < 4; i++) {
    const z = 1.18 - i * 0.88;
    g.add(box(0.03, 0.48, 0.7, glass, -1.0, 1.46, z));
    g.add(box(0.03, 0.48, 0.7, glass, 1.0, 1.46, z));
    g.add(box(0.04, 0.54, 0.05, paint, -1.02, 1.46, z - 0.4));
    g.add(box(0.04, 0.54, 0.05, paint, 1.02, 1.46, z - 0.4));
  }
  g.add(box(1.94, 0.12, 5.05, stripe, 0, 1.02, -0.02));
  g.add(box(1.95, 0.03, 5.06, gold, 0, 1.1, -0.02));
  g.add(box(0.035, 1.16, 0.78, paint, 0.98, 1.08, 1.42));
  g.add(box(0.03, 0.46, 0.6, glass, 1.01, 1.46, 1.42));
  g.add(box(0.02, 0.04, 0.12, chrome, 1.03, 1.02, 1.16));
  g.add(box(0.02, 1.14, 0.02, dark, 0.995, 1.08, 1.04));
  g.add(box(0.02, 1.14, 0.02, dark, 0.995, 1.08, 1.8));

  g.add(box(1.12, 0.2, 0.05, dark, 0, 0.68, 2.62));
  g.add(box(1.96, 0.13, 0.14, chrome, 0, 0.36, 2.66));
  g.add(box(1.92, 0.13, 0.14, chrome, 0, 0.36, -2.62));
  g.add(box(0.86, 0.12, 0.04, dark, 0, 1.78, 2.22));
  g.add(box(0.74, 0.07, 0.02, std(0xe8d7a0, { emissive: 0x6a5420, emissiveIntensity: 0.18 }), 0, 1.78, 2.25));
  [[-0.98, 1.64], [0.98, 1.64], [-0.98, -1.62], [0.98, -1.62]].forEach(([x, z]) => {
    g.add(arch(paint, x, 0.42, z, 0.46));
  });
  g.add(lampBox("head", -0.68, 0.74, 2.62, 0.28, 0.14));
  g.add(lampBox("head", 0.68, 0.74, 2.62, 0.28, 0.14));
  g.add(lampBox("amber", -0.88, 0.68, 2.54, 0.1, 0.08));
  g.add(lampBox("amber", 0.88, 0.68, 2.54, 0.1, 0.08));
  g.add(lampBox("tail", -0.7, 0.8, -2.62, 0.2, 0.14, -1));
  g.add(lampBox("tail", 0.7, 0.8, -2.62, 0.2, 0.14, -1));
  g.add(mirror(paint, -1.02, 1.3, 2.08, -1));
  g.add(mirror(paint, 1.02, 1.3, 2.08, 1));
  g.add(plate(0, 0.52, -2.68, 0.4, 0.12, true));
  g.add(dustBand(1.92, 5.0, 0.32));
  addWheels(g, [[-0.98, 1.64], [0.98, 1.64], [-0.98, -1.62], [0.98, -1.62]], 0.41, 0.26, { lugs: 6 });
  return g;
}
