import * as THREE from "three";
import {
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
    roughness: 0.38 + wear * 0.14,
    metalness: 0.18,
    clearcoat: 0.4,
    clearcoatRoughness: 0.28 + wear * 0.16,
  });
}

function glassMat() {
  return new THREE.MeshPhysicalMaterial({
    color: 0x6f97a8,
    roughness: 0.04,
    metalness: 0.28,
    transparent: true,
    opacity: 0.62,
    clearcoat: 1,
    clearcoatRoughness: 0.04,
    side: THREE.DoubleSide,
  });
}

function cabinShade() {
  return std(0x1a2226, { roughness: 0.7 });
}

function rubberMat() {
  return std(0xffffff, { map: makeRubber(), roughness: 0.95, metalness: 0.02 });
}

function chromeMat() {
  return std(0xd4cfc3, { metalness: 0.84, roughness: 0.2 });
}

function darkMat() {
  return std(0x1a1a1a, { roughness: 0.58, metalness: 0.2 });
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
  const mesh = shadow(new THREE.Mesh(new THREE.SphereGeometry(r, 16, 12), mat));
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
    ? { color: 0xfff6d4, emissive: 0xffe4a8, i: 0.8 }
    : kind === "amber"
      ? { color: 0xe0a020, emissive: 0xb56d12, i: 0.5 }
      : { color: 0xb51f1f, emissive: 0x7c1212, i: 0.55 };
  const lens = shadow(new THREE.Mesh(
    new THREE.BoxGeometry(w, h, 0.03),
    std(spec.color, { roughness: 0.14, metalness: 0.18, emissive: spec.emissive, emissiveIntensity: spec.i })
  ));
  lens.position.z = 0.045 * face;
  g.add(housing, lens);
  g.position.set(x, y, z);
  if (face < 0) g.rotation.y = Math.PI;
  return g;
}

function roundLamp(x, y, z, r = 0.09) {
  const g = new THREE.Group();
  g.add(cyl(r + 0.018, r + 0.022, 0.05, darkMat(), 0, 0, 0, Math.PI / 2, 0, 0, 16));
  const lens = shadow(new THREE.Mesh(
    new THREE.SphereGeometry(r, 14, 10),
    std(0xfff4c8, { roughness: 0.12, emissive: 0xffe08a, emissiveIntensity: 0.85 })
  ));
  lens.scale.z = 0.42;
  lens.position.z = 0.035;
  g.add(lens);
  g.position.set(x, y, z);
  return g;
}

function mirror(paint, x, y, z, side) {
  const g = new THREE.Group();
  g.add(box(0.12, 0.022, 0.022, paint, side * 0.06, 0, 0));
  g.add(box(0.045, 0.09, 0.13, paint, side * 0.12, 0.01, 0));
  g.add(box(0.01, 0.07, 0.1, glassMat(), side * 0.145, 0.01, 0));
  g.position.set(x, y, z);
  return g;
}

function arch(mat, x, y, z, radius) {
  const mesh = shadow(new THREE.Mesh(new THREE.TorusGeometry(radius, 0.045, 8, 14, Math.PI), mat));
  mesh.rotation.y = Math.PI / 2;
  mesh.position.set(x, y, z);
  return mesh;
}

function makeWheel(radius = 0.34, width = 0.22, opts = {}) {
  const g = new THREE.Group();
  const rubber = rubberMat();
  const steel = opts.steel
    ? std(0xb4aea2, { metalness: 0.72, roughness: 0.32 })
    : std(0xd0cbc0, { metalness: 0.7, roughness: 0.28 });
  const tire = shadow(new THREE.Mesh(new THREE.TorusGeometry(radius * 0.7, radius * 0.3, 12, 22), rubber));
  tire.rotation.y = Math.PI / 2;
  const rim = shadow(new THREE.Mesh(new THREE.CylinderGeometry(radius * 0.48, radius * 0.48, width * 0.62, 18), steel));
  rim.rotation.z = Math.PI / 2;
  const dish = shadow(new THREE.Mesh(new THREE.CylinderGeometry(radius * 0.34, radius * 0.4, width * 0.16, 16), steel));
  dish.rotation.z = Math.PI / 2;
  dish.position.x = width * 0.22;
  const hub = shadow(new THREE.Mesh(new THREE.CylinderGeometry(radius * 0.12, radius * 0.12, width * 0.78, 12), chromeMat()));
  hub.rotation.z = Math.PI / 2;
  g.add(tire, rim, dish, hub);
  const spokes = opts.spokes ?? 6;
  for (let i = 0; i < spokes; i++) {
    const spoke = box(width * 0.1, radius * 0.07, radius * 0.62, steel, width * 0.16, 0, 0);
    spoke.rotation.x = (i / spokes) * Math.PI;
    g.add(spoke);
  }
  const lugs = opts.lugs ?? 5;
  for (let i = 0; i < lugs; i++) {
    const a = (i / lugs) * Math.PI * 2;
    const lug = shadow(new THREE.Mesh(new THREE.CylinderGeometry(radius * 0.04, radius * 0.04, width * 0.12, 6), chromeMat()));
    lug.rotation.z = Math.PI / 2;
    lug.position.set(width * 0.32, Math.cos(a) * radius * 0.18, Math.sin(a) * radius * 0.18);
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
  return box(width, 0.07, length, std(0x8d7348, { roughness: 0.96, transparent: true, opacity: 0.3 }), 0, y, 0);
}

export function makeRaksha(colors = { body: 0xe0b000, canopy: 0x1f7a45 }) {
  const g = new THREE.Group();
  g.name = "raksha";
  const body = paintMat(colors.body, 0.3);
  const canopy = std(colors.canopy, { roughness: 0.86 });
  const dark = darkMat();
  const chrome = chromeMat();
  const glass = glassMat();
  const seat = std(0x3f2c22, { roughness: 0.84 });

  g.add(box(1.12, 0.06, 1.62, dark, 0, 0.4, -0.06));
  g.add(sphere(0.58, body, 0, 0.7, -0.18, 0.98, 0.58, 1.22));
  g.add(box(1.08, 0.42, 1.18, body, 0, 0.68, -0.22));
  g.add(sphere(0.46, body, 0, 0.76, -0.88, 1.12, 0.68, 0.38));
  g.add(box(0.78, 0.4, 0.52, body, 0, 0.74, 0.62));
  g.add(sphere(0.28, body, 0, 0.66, 0.96, 1.05, 0.72, 0.9));
  g.add(box(0.66, 0.1, 0.2, body, 0, 0.98, 0.56));
  g.add(box(0.7, 0.4, 0.03, chrome, 0, 1.24, 0.66, -0.16));
  g.add(box(0.62, 0.34, 0.02, glass, 0, 1.24, 0.68, -0.16));
  g.add(cyl(0.018, 0.022, 0.48, chrome, -0.065, 0.48, 1.12, 0.16));
  g.add(cyl(0.018, 0.022, 0.48, chrome, 0.065, 0.48, 1.12, 0.16));
  g.add(cyl(0.028, 0.032, 0.26, chrome, 0, 0.9, 0.98, 0.38));
  g.add(cyl(0.016, 0.016, 0.58, chrome, 0, 1.08, 0.86, 0, 0, Math.PI / 2));
  g.add(cyl(0.022, 0.022, 0.11, dark, -0.32, 1.08, 0.86, 0, 0, Math.PI / 2, 8));
  g.add(cyl(0.022, 0.022, 0.11, dark, 0.32, 1.08, 0.86, 0, 0, Math.PI / 2, 8));
  g.add(box(0.94, 0.09, 0.44, seat, 0, 0.72, -0.32));
  g.add(box(0.94, 0.34, 0.07, seat, 0, 0.94, -0.56));
  g.add(sphere(0.72, canopy, 0, 1.58, -0.12, 0.86, 0.28, 1.08));
  g.add(box(1.2, 0.07, 1.48, canopy, 0, 1.66, -0.12));
  g.add(box(1.08, 0.42, 0.03, canopy, 0, 1.38, -0.88));
  g.add(box(0.03, 0.34, 0.86, canopy, -0.58, 1.36, -0.28));
  g.add(box(0.03, 0.34, 0.86, canopy, 0.58, 1.36, -0.28));
  [[-0.5, 0.46], [0.5, 0.46], [-0.5, -0.76], [0.5, -0.76]].forEach(([x, z]) => {
    g.add(cyl(0.018, 0.018, 0.8, canopy, x, 1.24, z, 0, 0, 0, 8));
  });
  const fender = shadow(new THREE.Mesh(new THREE.TorusGeometry(0.29, 0.032, 8, 14, Math.PI), body));
  fender.rotation.x = Math.PI / 2;
  fender.position.set(0, 0.34, 1.14);
  g.add(fender);
  [[-0.64, -0.54], [0.64, -0.54]].forEach(([x, z]) => {
    const guard = shadow(new THREE.Mesh(new THREE.TorusGeometry(0.31, 0.028, 8, 12, Math.PI), body));
    guard.rotation.x = Math.PI / 2;
    guard.position.set(x, 0.32, z);
    g.add(guard);
  });
  g.add(roundLamp(0, 0.8, 1.08, 0.09));
  g.add(lampBox("amber", -0.4, 0.76, 0.9, 0.08, 0.06));
  g.add(lampBox("amber", 0.4, 0.76, 0.9, 0.08, 0.06));
  g.add(lampBox("tail", -0.36, 0.64, -1.06, 0.15, 0.08, -1));
  g.add(lampBox("tail", 0.36, 0.64, -1.06, 0.15, 0.08, -1));
  g.add(plate(0, 0.5, -1.1, 0.28, 0.1, true));
  g.add(mirror(body, -0.4, 1.12, 0.76, -1));
  g.add(mirror(body, 0.4, 1.12, 0.76, 1));
  g.add(box(1.1, 0.035, 1.2, canopy, 0, 0.9, -0.16));
  g.add(dustBand(1.05, 1.5, 0.36));

  const wheels = [];
  const front = makeWheel(0.26, 0.12, { lugs: 4, spokes: 5 });
  front.position.set(0, 0.26, 1.14);
  g.add(front);
  wheels.push(front);
  [[-0.64, -0.54], [0.64, -0.54]].forEach(([x, z]) => {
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
  const paint = paintMat(color, 0.2);
  const glass = glassMat();
  const dark = darkMat();
  const chrome = chromeMat();

  g.add(box(1.68, 0.38, 3.72, paint, 0, 0.52, 0));
  g.add(box(1.74, 0.1, 3.4, dark, 0, 0.3, 0));
  g.add(box(1.58, 0.22, 0.42, paint, 0, 0.5, 1.92));
  g.add(sphere(0.28, paint, 0, 0.52, 2.02, 2.7, 0.7, 0.7));
  g.add(box(1.56, 0.24, 0.34, paint, 0, 0.52, -1.92));
  g.add(box(1.5, 0.07, 1.12, paint, 0, 0.74, 1.18, 0.07));
  g.add(box(1.48, 0.07, 0.78, paint, 0, 0.76, -1.38, -0.05));
  g.add(box(1.7, 0.05, 2.1, paint, 0, 0.78, -0.06));
  g.add(box(1.42, 0.5, 1.62, paint, 0, 1.08, -0.1));
  g.add(box(1.28, 0.42, 1.42, cabinShade(), 0, 1.06, -0.1));
  g.add(box(1.36, 0.07, 1.48, paint, 0, 1.36, -0.12));
  g.add(box(1.28, 0.4, 0.03, glass, 0, 1.08, 0.7, -0.48));
  g.add(box(1.24, 0.34, 0.03, glass, 0, 1.08, -0.9, 0.46));
  g.add(box(0.03, 0.32, 0.7, glass, -0.73, 1.08, 0.22));
  g.add(box(0.03, 0.32, 0.7, glass, 0.73, 1.08, 0.22));
  g.add(box(0.03, 0.32, 0.62, glass, -0.73, 1.08, -0.52));
  g.add(box(0.03, 0.32, 0.62, glass, 0.73, 1.08, -0.52));
  g.add(box(0.05, 0.42, 0.05, paint, -0.7, 1.08, 0.58));
  g.add(box(0.05, 0.42, 0.05, paint, 0.7, 1.08, 0.58));
  g.add(box(0.05, 0.4, 0.05, paint, -0.7, 1.08, -0.12));
  g.add(box(0.05, 0.4, 0.05, paint, 0.7, 1.08, -0.12));
  g.add(box(0.05, 0.4, 0.05, paint, -0.7, 1.08, -0.82));
  g.add(box(0.05, 0.4, 0.05, paint, 0.7, 1.08, -0.82));
  g.add(box(0.012, 0.4, 0.02, dark, -0.85, 0.7, 0.1));
  g.add(box(0.012, 0.4, 0.02, dark, 0.85, 0.7, 0.1));
  g.add(box(0.03, 0.025, 0.13, chrome, -0.87, 0.78, 0.2));
  g.add(box(0.03, 0.025, 0.13, chrome, 0.87, 0.78, 0.2));
  g.add(box(0.78, 0.14, 0.05, dark, 0, 0.5, 2.12));
  for (let i = 0; i < 5; i++) g.add(box(0.7, 0.012, 0.018, chrome, 0, 0.45 + i * 0.026, 2.15));
  g.add(box(1.74, 0.12, 0.14, chrome, 0, 0.3, 2.12));
  g.add(box(1.7, 0.12, 0.12, chrome, 0, 0.3, -2.08));
  [[-0.84, 1.18], [0.84, 1.18], [-0.84, -1.18], [0.84, -1.18]].forEach(([x, z]) => {
    g.add(arch(paint, x, 0.34, z, 0.38));
  });
  g.add(lampBox("head", -0.56, 0.56, 2.1, 0.26, 0.12));
  g.add(lampBox("head", 0.56, 0.56, 2.1, 0.26, 0.12));
  g.add(lampBox("amber", -0.76, 0.52, 2.04, 0.1, 0.08));
  g.add(lampBox("amber", 0.76, 0.52, 2.04, 0.1, 0.08));
  g.add(lampBox("tail", -0.58, 0.56, -2.06, 0.24, 0.1, -1));
  g.add(lampBox("tail", 0.58, 0.56, -2.06, 0.24, 0.1, -1));
  g.add(mirror(paint, -0.88, 0.96, 0.46, -1));
  g.add(mirror(paint, 0.88, 0.96, 0.46, 1));
  g.add(plate(0, 0.44, -2.14, 0.4, 0.12, true));
  g.add(plate(0, 0.4, 2.18, 0.36, 0.11, false));
  g.add(cyl(0.032, 0.032, 0.14, chrome, 0.46, 0.24, -2.1, Math.PI / 2, 0, 0, 10));
  g.add(box(0.16, 0.2, 0.025, dark, -0.78, 0.22, -1.5));
  g.add(box(0.16, 0.2, 0.025, dark, 0.78, 0.22, -1.5));
  g.add(dustBand(1.7, 3.5, 0.28));
  addWheels(g, [[-0.84, 1.18], [0.84, 1.18], [-0.84, -1.18], [0.84, -1.18]], 0.33, 0.22);
  return g;
}

export function makePickup(color = 0xe8e4d8) {
  const g = new THREE.Group();
  g.name = "pickup";
  const paint = paintMat(color, 0.42);
  const glass = glassMat();
  const dark = darkMat();
  const chrome = chromeMat();
  const bed = std(0x4a4338, { roughness: 0.92 });

  g.add(box(1.72, 0.22, 4.35, paint, 0, 0.5, 0.02));
  g.add(box(1.78, 0.1, 4.0, dark, 0, 0.34, 0));
  g.add(box(1.62, 0.12, 1.12, paint, 0, 0.76, 1.68, 0.04));
  g.add(box(1.64, 0.28, 0.28, paint, 0, 0.6, 2.2));
  g.add(box(1.64, 0.42, 1.28, paint, 0, 0.96, 0.58));
  g.add(box(1.48, 0.4, 1.1, cabinShade(), 0, 1.16, 0.54));
  g.add(box(1.52, 0.07, 1.16, paint, 0, 1.46, 0.54));
  g.add(box(1.42, 0.4, 0.03, glass, 0, 1.16, 1.18, -0.26));
  g.add(box(1.36, 0.3, 0.03, glass, 0, 1.16, -0.04));
  g.add(box(0.03, 0.32, 0.7, glass, -0.84, 1.16, 0.56));
  g.add(box(0.03, 0.32, 0.7, glass, 0.84, 1.16, 0.56));
  g.add(box(0.05, 0.4, 0.05, paint, -0.78, 1.16, 1.08));
  g.add(box(0.05, 0.4, 0.05, paint, 0.78, 1.16, 1.08));
  g.add(box(0.05, 0.38, 0.05, paint, -0.78, 1.16, 0.04));
  g.add(box(0.05, 0.38, 0.05, paint, 0.78, 1.16, 0.04));
  g.add(box(1.5, 0.05, 1.82, bed, 0, 0.74, -1.16));
  g.add(box(1.58, 0.4, 0.07, paint, 0, 0.94, -0.26));
  g.add(box(1.64, 0.38, 0.07, paint, 0, 0.92, -2.1));
  g.add(box(0.07, 0.36, 1.82, paint, -0.82, 0.92, -1.16));
  g.add(box(0.07, 0.36, 1.82, paint, 0.82, 0.92, -1.16));
  g.add(box(0.1, 0.04, 1.86, paint, -0.82, 1.12, -1.16));
  g.add(box(0.1, 0.04, 1.86, paint, 0.82, 1.12, -1.16));
  g.add(box(1.02, 0.22, 0.06, dark, 0, 0.58, 2.36));
  for (let i = 0; i < 4; i++) g.add(box(0.92, 0.014, 0.018, chrome, 0, 0.5 + i * 0.042, 2.4));
  g.add(box(1.8, 0.13, 0.14, chrome, 0, 0.36, 2.4));
  g.add(box(1.72, 0.12, 0.12, chrome, 0, 0.36, -2.2));
  [[-0.88, 1.42], [0.88, 1.42], [-0.88, -1.42], [0.88, -1.42]].forEach(([x, z]) => {
    g.add(arch(paint, x, 0.4, z, 0.44));
  });
  g.add(box(0.03, 0.025, 0.13, chrome, -0.88, 0.96, 0.64));
  g.add(box(0.03, 0.025, 0.13, chrome, 0.88, 0.96, 0.64));
  g.add(lampBox("head", -0.64, 0.64, 2.36, 0.28, 0.13));
  g.add(lampBox("head", 0.64, 0.64, 2.36, 0.28, 0.13));
  g.add(lampBox("amber", -0.84, 0.58, 2.28, 0.1, 0.08));
  g.add(lampBox("amber", 0.84, 0.58, 2.28, 0.1, 0.08));
  g.add(lampBox("tail", -0.66, 0.8, -2.16, 0.18, 0.12, -1));
  g.add(lampBox("tail", 0.66, 0.8, -2.16, 0.18, 0.12, -1));
  g.add(mirror(paint, -0.92, 1.1, 0.94, -1));
  g.add(mirror(paint, 0.92, 1.1, 0.94, 1));
  g.add(plate(0, 0.56, -2.16, 0.4, 0.12, true));
  g.add(box(0.2, 0.24, 0.025, dark, -0.84, 0.22, -1.82));
  g.add(box(0.2, 0.24, 0.025, dark, 0.84, 0.22, -1.82));
  g.add(cyl(0.038, 0.038, 0.16, chrome, -0.48, 0.26, -2.22, Math.PI / 2, 0, 0, 10));
  g.add(box(0.28, 0.04, 0.36, std(0x8a4c2a, { roughness: 0.92 }), 0.58, 0.74, -1.96));
  g.add(dustBand(1.74, 4.1, 0.3));
  addWheels(g, [[-0.9, 1.42], [0.9, 1.42], [-0.9, -1.42], [0.9, -1.42]], 0.4, 0.26, { steel: true, lugs: 6 });
  return g;
}

export function makeMinibus(color = 0xf4f1e8) {
  const g = new THREE.Group();
  g.name = "minibus";
  const paint = paintMat(color, 0.18);
  const glass = glassMat();
  const dark = darkMat();
  const chrome = chromeMat();
  const stripe = std(0x1f6b45, { roughness: 0.48, metalness: 0.12 });
  const gold = std(0xd4bc72, { roughness: 0.46 });

  g.add(box(1.92, 1.28, 5.05, paint, 0, 1.12, 0));
  g.add(box(1.78, 1.05, 4.7, cabinShade(), 0, 1.28, -0.06));
  g.add(box(1.84, 0.1, 4.85, paint, 0, 1.82, -0.04));
  g.add(box(1.78, 0.08, 4.7, paint, 0, 1.9, -0.04));
  g.add(box(1.96, 0.12, 5.12, stripe, 0, 1.08, 0));
  g.add(box(1.97, 0.035, 5.13, gold, 0, 1.17, 0));
  g.add(box(1.7, 0.58, 0.03, glass, 0, 1.42, 2.54, -0.08));
  g.add(box(1.52, 0.42, 0.03, glass, 0, 1.4, -2.54));
  g.add(box(1.86, 0.28, 0.42, paint, 0, 0.7, 2.42));
  for (let i = 0; i < 4; i++) {
    const z = 1.28 - i * 0.96;
    g.add(box(0.035, 0.5, 0.78, glass, -0.98, 1.42, z));
    g.add(box(0.035, 0.5, 0.78, glass, 0.98, 1.42, z));
    g.add(box(0.045, 0.54, 0.05, paint, -0.99, 1.42, z - 0.42));
    g.add(box(0.045, 0.54, 0.05, paint, 0.99, 1.42, z - 0.42));
  }
  g.add(box(0.04, 1.2, 0.8, paint, 0.98, 1.08, 1.5));
  g.add(box(0.03, 0.48, 0.62, glass, 1.01, 1.42, 1.5));
  g.add(box(0.02, 0.04, 0.12, chrome, 1.03, 1.02, 1.26));
  g.add(box(0.02, 1.18, 0.02, dark, 0.995, 1.08, 1.12));
  g.add(box(0.02, 1.18, 0.02, dark, 0.995, 1.08, 1.88));
  g.add(box(1.08, 0.2, 0.05, dark, 0, 0.68, 2.58));
  g.add(box(1.96, 0.13, 0.12, chrome, 0, 0.38, 2.62));
  g.add(box(1.92, 0.13, 0.12, chrome, 0, 0.38, -2.58));
  g.add(box(0.88, 0.14, 0.04, dark, 0, 1.76, 2.52));
  g.add(box(0.76, 0.07, 0.02, std(0xe8d7a0, { emissive: 0x6a5420, emissiveIntensity: 0.18 }), 0, 1.76, 2.55));
  [[-0.96, 1.62], [0.96, 1.62], [-0.96, -1.62], [0.96, -1.62]].forEach(([x, z]) => {
    g.add(arch(paint, x, 0.42, z, 0.46));
  });
  g.add(lampBox("head", -0.68, 0.74, 2.58, 0.28, 0.13));
  g.add(lampBox("head", 0.68, 0.74, 2.58, 0.28, 0.13));
  g.add(lampBox("amber", -0.88, 0.68, 2.5, 0.1, 0.08));
  g.add(lampBox("amber", 0.88, 0.68, 2.5, 0.1, 0.08));
  g.add(lampBox("tail", -0.7, 0.8, -2.56, 0.2, 0.14, -1));
  g.add(lampBox("tail", 0.7, 0.8, -2.56, 0.2, 0.14, -1));
  g.add(mirror(paint, -1.0, 1.28, 2.18, -1));
  g.add(mirror(paint, 1.0, 1.28, 2.18, 1));
  g.add(plate(0, 0.56, -2.64, 0.4, 0.12, true));
  g.add(dustBand(1.94, 4.9, 0.32));
  addWheels(g, [[-0.96, 1.62], [0.96, 1.62], [-0.96, -1.62], [0.96, -1.62]], 0.41, 0.26, { lugs: 6 });
  return g;
}
