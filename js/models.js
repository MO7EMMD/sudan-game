import * as THREE from "three";
import { makeCloth } from "./textures.js";

const skinTones = [0x6b4228, 0x7a4e30, 0x8a5836, 0x5c3822, 0x946444];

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
  });
}

function shadow(mesh) {
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  return mesh;
}

function wheel(radius = 0.34, width = 0.22) {
  const g = new THREE.Group();
  const tire = shadow(new THREE.Mesh(new THREE.CylinderGeometry(radius, radius, width, 16), std(0x1a1a1a, { roughness: 0.9 })));
  tire.rotation.z = Math.PI / 2;
  const rim = shadow(new THREE.Mesh(new THREE.CylinderGeometry(radius * 0.58, radius * 0.58, width + 0.02, 12), std(0xb9b3a6, { metalness: 0.55, roughness: 0.35 })));
  rim.rotation.z = Math.PI / 2;
  g.add(tire, rim);
  g.userData.spin = tire;
  return g;
}

export function makePerson(kind = "jalabiya", palette = {}) {
  const g = new THREE.Group();
  const skin = std(palette.skin ?? skinTones[Math.floor(Math.random() * skinTones.length)], { roughness: 0.62 });
  const clothColor = palette.cloth ?? 0xf3efe4;
  const cloth = std(clothColor, { map: makeCloth("#" + clothColor.toString(16).padStart(6, "0")), roughness: 0.85 });
  const accent = std(palette.accent ?? 0x2f4d3a, { roughness: 0.8 });

  const hips = shadow(new THREE.Mesh(new THREE.SphereGeometry(0.18, 10, 8), cloth));
  hips.position.y = 0.92;
  const torso = shadow(new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.24, 0.52, 10), cloth));
  torso.position.y = 1.18;
  const neck = shadow(new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.08, 0.1, 8), skin));
  neck.position.y = 1.48;
  const head = shadow(new THREE.Mesh(new THREE.SphereGeometry(0.16, 14, 12), skin));
  head.position.y = 1.64;
  const nose = shadow(new THREE.Mesh(new THREE.SphereGeometry(0.035, 8, 8), skin));
  nose.position.set(0, 1.62, 0.15);

  const armL = new THREE.Group();
  const armR = new THREE.Group();
  const upperL = shadow(new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.06, 0.34, 8), cloth));
  const upperR = upperL.clone();
  upperL.position.y = -0.16;
  upperR.position.y = -0.16;
  armL.add(upperL);
  armR.add(upperR);
  armL.position.set(-0.28, 1.36, 0);
  armR.position.set(0.28, 1.36, 0);

  const legL = new THREE.Group();
  const legR = new THREE.Group();
  const shinMat = kind === "casual" ? std(palette.pants ?? 0x3a3f46, { roughness: 0.8 }) : cloth;
  const shinL = shadow(new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.08, 0.78, 8), shinMat));
  const shinR = shinL.clone();
  shinL.position.y = -0.4;
  shinR.position.y = -0.4;
  const shoeL = shadow(new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.07, 0.24), std(0x2a2118)));
  const shoeR = shoeL.clone();
  shoeL.position.set(0, -0.8, 0.04);
  shoeR.position.set(0, -0.8, 0.04);
  legL.add(shinL, shoeL);
  legR.add(shinR, shoeR);
  legL.position.set(-0.1, 0.9, 0);
  legR.position.set(0.1, 0.9, 0);

  g.add(hips, torso, neck, head, nose, armL, armR, legL, legR);

  if (kind === "jalabiya") {
    const robe = shadow(new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.34, 1.05, 12), cloth));
    robe.position.y = 0.58;
    g.add(robe);
    const imma = shadow(new THREE.Mesh(new THREE.TorusGeometry(0.15, 0.055, 8, 16), std(palette.imma ?? 0xf7f3ea, { roughness: 0.9 })));
    imma.rotation.x = Math.PI / 2;
    imma.position.y = 1.74;
    const cap = shadow(new THREE.Mesh(new THREE.SphereGeometry(0.15, 12, 10), std(palette.imma ?? 0xf7f3ea)));
    cap.position.y = 1.76;
    cap.scale.y = 0.7;
    g.add(imma, cap);
  } else if (kind === "tobe") {
    const dress = shadow(new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.38, 1.12, 12), cloth));
    dress.position.y = 0.6;
    const wrap = shadow(new THREE.Mesh(new THREE.SphereGeometry(0.34, 12, 10, 0, Math.PI * 2, 0, Math.PI * 0.62), accent));
    wrap.position.set(0.02, 1.28, 0);
    wrap.scale.set(1.05, 1.15, 0.85);
    const veil = shadow(new THREE.Mesh(new THREE.SphereGeometry(0.2, 12, 10), accent));
    veil.position.set(0, 1.66, -0.02);
    veil.scale.set(1.05, 0.95, 1.1);
    g.add(dress, wrap, veil);
  } else {
    const shirt = shadow(new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.5, 0.24), cloth));
    shirt.position.y = 1.18;
    g.add(shirt);
    if (palette.cap) {
      const cap = shadow(new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.17, 0.08, 12), accent));
      cap.position.y = 1.8;
      g.add(cap);
    }
  }

  g.userData.limbs = { armL, armR, legL, legR };
  g.userData.kind = kind;
  return g;
}

export function animatePerson(mesh, t, moving) {
  const limbs = mesh.userData.limbs;
  if (!limbs) return;
  const swing = moving ? Math.sin(t * 8) * 0.55 : 0;
  limbs.armL.rotation.x = swing;
  limbs.armR.rotation.x = -swing;
  limbs.legL.rotation.x = -swing * 0.85;
  limbs.legR.rotation.x = swing * 0.85;
}

export function makeRaksha(colors = { body: 0xe0b000, canopy: 0x1f7a45 }) {
  const g = new THREE.Group();
  const bodyMat = std(colors.body, { roughness: 0.45, metalness: 0.2 });
  const canopyMat = std(colors.canopy, { roughness: 0.7 });
  const dark = std(0x222222);
  const chrome = std(0xc8c2b4, { metalness: 0.7, roughness: 0.3 });

  const chassis = shadow(new THREE.Mesh(new THREE.BoxGeometry(1.28, 0.28, 2.15), bodyMat));
  chassis.position.y = 0.48;
  const cabin = shadow(new THREE.Mesh(new THREE.BoxGeometry(1.22, 0.7, 1.35), bodyMat));
  cabin.position.set(0, 0.95, -0.28);
  const nose = shadow(new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.42, 0.7), bodyMat));
  nose.position.set(0, 0.78, 1.05);
  const fender = shadow(new THREE.Mesh(new THREE.TorusGeometry(0.3, 0.05, 8, 12, Math.PI), bodyMat));
  fender.rotation.y = Math.PI / 2;
  fender.position.set(0, 0.42, 1.22);
  const roof = shadow(new THREE.Mesh(new THREE.BoxGeometry(1.34, 0.08, 1.7), canopyMat));
  roof.position.set(0, 1.72, -0.18);
  const postL = shadow(new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.78, 8), canopyMat));
  const postR = postL.clone();
  postL.position.set(-0.58, 1.32, -0.85);
  postR.position.set(0.58, 1.32, -0.85);
  const wind = shadow(new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.38, 0.04), std(0x9ec9d8, { transparent: true, opacity: 0.45, roughness: 0.1, metalness: 0.2 })));
  wind.position.set(0, 1.22, 0.72);
  const seat = shadow(new THREE.Mesh(new THREE.BoxGeometry(1.05, 0.12, 0.55), dark));
  seat.position.set(0, 0.78, -0.45);
  const bar = shadow(new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.55, 8), chrome));
  bar.rotation.z = Math.PI / 2;
  bar.position.set(0, 1.05, 0.95);
  const lamp = shadow(new THREE.Mesh(new THREE.SphereGeometry(0.08, 10, 8), std(0xfff1c2, { emissive: 0xffe08a, emissiveIntensity: 0.4 })));
  lamp.position.set(0, 0.86, 1.4);
  g.add(chassis, cabin, nose, fender, roof, postL, postR, wind, seat, bar, lamp);

  const wheels = [];
  const front = wheel(0.28, 0.16);
  front.position.set(0, 0.28, 1.22);
  g.add(front);
  wheels.push(front);
  [[-0.68, -0.62], [0.68, -0.62]].forEach(([x, z]) => {
    const w = wheel(0.3, 0.18);
    w.position.set(x, 0.3, z);
    g.add(w);
    wheels.push(w);
  });
  g.userData.wheels = wheels;
  return g;
}

function addCarLights(g, zFront, zBack, y = 0.62) {
  const head = std(0xfff4cc, { emissive: 0xffe6a0, emissiveIntensity: 0.35 });
  const tail = std(0x8a1d1d, { emissive: 0x661111, emissiveIntensity: 0.25 });
  [[-0.62, zFront], [0.62, zFront]].forEach(([x, z]) => {
    const m = shadow(new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.12, 0.06), head));
    m.position.set(x, y, z);
    g.add(m);
  });
  [[-0.62, zBack], [0.62, zBack]].forEach(([x, z]) => {
    const m = shadow(new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.1, 0.05), tail));
    m.position.set(x, y, z);
    g.add(m);
  });
}

export function makeSedan(color = 0xf2f0ea) {
  const g = new THREE.Group();
  const paint = std(color, { roughness: 0.38, metalness: 0.28 });
  const glass = std(0x8eb7c8, { transparent: true, opacity: 0.5, roughness: 0.08, metalness: 0.35 });
  const lower = shadow(new THREE.Mesh(new THREE.BoxGeometry(1.72, 0.42, 4.15), paint));
  lower.position.y = 0.52;
  const hood = shadow(new THREE.Mesh(new THREE.BoxGeometry(1.62, 0.16, 1.15), paint));
  hood.position.set(0, 0.78, 1.28);
  const trunk = shadow(new THREE.Mesh(new THREE.BoxGeometry(1.62, 0.16, 0.85), paint));
  trunk.position.set(0, 0.78, -1.4);
  const cabin = shadow(new THREE.Mesh(new THREE.BoxGeometry(1.52, 0.48, 1.85), paint));
  cabin.position.set(0, 1.06, -0.12);
  const roof = shadow(new THREE.Mesh(new THREE.BoxGeometry(1.42, 0.08, 1.7), std(0xd8d2c6, { roughness: 0.45, metalness: 0.2 })));
  roof.position.set(0, 1.34, -0.12);
  const windshield = shadow(new THREE.Mesh(new THREE.BoxGeometry(1.46, 0.42, 0.06), glass));
  windshield.position.set(0, 1.12, 0.82);
  windshield.rotation.x = -0.35;
  const rearGlass = windshield.clone();
  rearGlass.position.set(0, 1.12, -1.02);
  rearGlass.rotation.x = 0.4;
  const sideL = shadow(new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.36, 1.55), glass));
  const sideR = sideL.clone();
  sideL.position.set(-0.8, 1.1, -0.08);
  sideR.position.set(0.8, 1.1, -0.08);
  const bumperF = shadow(new THREE.Mesh(new THREE.BoxGeometry(1.74, 0.16, 0.18), std(0x2c2c2c)));
  const bumperB = bumperF.clone();
  bumperF.position.set(0, 0.38, 2.1);
  bumperB.position.set(0, 0.38, -2.1);
  const mirrorL = shadow(new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.1, 0.08), paint));
  const mirrorR = mirrorL.clone();
  mirrorL.position.set(-0.92, 1.02, 0.55);
  mirrorR.position.set(0.92, 1.02, 0.55);
  g.add(lower, hood, trunk, cabin, roof, windshield, rearGlass, sideL, sideR, bumperF, bumperB, mirrorL, mirrorR);
  addCarLights(g, 2.08, -2.08, 0.62);
  const wheels = [];
  [[-0.82, 1.25], [0.82, 1.25], [-0.82, -1.25], [0.82, -1.25]].forEach(([x, z]) => {
    const w = wheel(0.34, 0.22);
    w.position.set(x, 0.34, z);
    g.add(w);
    wheels.push(w);
  });
  g.userData.wheels = wheels;
  return g;
}

export function makePickup(color = 0xe8e4d8) {
  const g = new THREE.Group();
  const paint = std(color, { roughness: 0.42, metalness: 0.22 });
  const glass = std(0x8eb7c8, { transparent: true, opacity: 0.5, roughness: 0.08, metalness: 0.3 });
  const chassis = shadow(new THREE.Mesh(new THREE.BoxGeometry(1.82, 0.38, 4.7), paint));
  chassis.position.y = 0.58;
  const cab = shadow(new THREE.Mesh(new THREE.BoxGeometry(1.74, 0.72, 1.55), paint));
  cab.position.set(0, 1.18, 0.85);
  const hood = shadow(new THREE.Mesh(new THREE.BoxGeometry(1.7, 0.18, 1.05), paint));
  hood.position.set(0, 0.86, 1.85);
  const bed = shadow(new THREE.Mesh(new THREE.BoxGeometry(1.7, 0.42, 2.05), std(0x4a453c, { roughness: 0.8 })));
  bed.position.set(0, 0.78, -1.15);
  const railL = shadow(new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.38, 2.05), paint));
  const railR = railL.clone();
  railL.position.set(-0.86, 1.05, -1.15);
  railR.position.set(0.86, 1.05, -1.15);
  const wind = shadow(new THREE.Mesh(new THREE.BoxGeometry(1.55, 0.42, 0.05), glass));
  wind.position.set(0, 1.28, 1.58);
  const grill = shadow(new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.28, 0.08), std(0x222222, { metalness: 0.4 })));
  grill.position.set(0, 0.62, 2.36);
  g.add(chassis, cab, hood, bed, railL, railR, wind, grill);
  addCarLights(g, 2.35, -2.35, 0.68);
  const wheels = [];
  [[-0.88, 1.45], [0.88, 1.45], [-0.88, -1.45], [0.88, -1.45]].forEach(([x, z]) => {
    const w = wheel(0.4, 0.26);
    w.position.set(x, 0.4, z);
    g.add(w);
    wheels.push(w);
  });
  g.userData.wheels = wheels;
  return g;
}

export function makeMinibus(color = 0xf4f1e8) {
  const g = new THREE.Group();
  const paint = std(color, { roughness: 0.4, metalness: 0.18 });
  const glass = std(0x7eabbd, { transparent: true, opacity: 0.55, roughness: 0.1, metalness: 0.25 });
  const body = shadow(new THREE.Mesh(new THREE.BoxGeometry(2.05, 1.55, 5.6), paint));
  body.position.y = 1.15;
  const stripe = shadow(new THREE.Mesh(new THREE.BoxGeometry(2.08, 0.16, 5.62), std(0x1f6b45)));
  stripe.position.y = 1.05;
  const roof = shadow(new THREE.Mesh(new THREE.BoxGeometry(1.95, 0.1, 5.4), std(0xd9d3c4)));
  roof.position.y = 1.96;
  for (let i = 0; i < 4; i++) {
    const winL = shadow(new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.55, 0.85), glass));
    const winR = winL.clone();
    winL.position.set(-1.04, 1.4, 1.6 - i * 1.05);
    winR.position.set(1.04, 1.4, 1.6 - i * 1.05);
    g.add(winL, winR);
  }
  const wind = shadow(new THREE.Mesh(new THREE.BoxGeometry(1.8, 0.7, 0.06), glass));
  wind.position.set(0, 1.45, 2.82);
  g.add(body, stripe, roof, wind);
  addCarLights(g, 2.82, -2.82, 0.7);
  const wheels = [];
  [[-0.95, 1.7], [0.95, 1.7], [-0.95, -1.7], [0.95, -1.7]].forEach(([x, z]) => {
    const w = wheel(0.42, 0.28);
    w.position.set(x, 0.42, z);
    g.add(w);
    wheels.push(w);
  });
  g.userData.wheels = wheels;
  return g;
}

export function spinWheels(mesh, speed, dt) {
  (mesh.userData.wheels || []).forEach((w) => {
    w.rotation.x += speed * dt * 2.6;
  });
}

export function makePalm() {
  const g = new THREE.Group();
  const trunkMat = std(0x6d4a2a, { roughness: 0.92 });
  for (let i = 0; i < 6; i++) {
    const seg = shadow(new THREE.Mesh(new THREE.CylinderGeometry(0.16 - i * 0.012, 0.2 - i * 0.012, 0.75, 7), trunkMat));
    seg.position.y = 0.4 + i * 0.7;
    seg.rotation.z = Math.sin(i) * 0.04;
    g.add(seg);
  }
  const leafMat = std(0x3c7a38, { roughness: 0.7 });
  for (let i = 0; i < 9; i++) {
    const leaf = shadow(new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.04, 2.5), leafMat));
    const a = (i / 9) * Math.PI * 2;
    leaf.position.set(Math.cos(a) * 1.05, 4.35, Math.sin(a) * 1.05);
    leaf.rotation.y = -a;
    leaf.rotation.z = 0.55;
    g.add(leaf);
  }
  return g;
}

export function makeBoat() {
  const g = new THREE.Group();
  const hull = shadow(new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.7, 4.4, 8, 1, false, 0, Math.PI), std(0x6a4324, { roughness: 0.8 })));
  hull.rotation.z = Math.PI / 2;
  hull.rotation.y = Math.PI / 2;
  hull.position.y = 0.2;
  const deck = shadow(new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.08, 3.6), std(0x8a5a32)));
  deck.position.y = 0.28;
  const mast = shadow(new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.05, 3.2, 6), std(0x4a3420)));
  mast.position.y = 1.8;
  const sail = shadow(new THREE.Mesh(new THREE.ConeGeometry(1.15, 2.5, 3), std(0xf3efe4, { roughness: 0.9 })));
  sail.position.set(0.15, 1.9, 0);
  g.add(hull, deck, mast, sail);
  return g;
}

export function makeLamp() {
  const g = new THREE.Group();
  const pole = shadow(new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.08, 4.4, 8), std(0x3d3a36, { metalness: 0.4, roughness: 0.5 })));
  pole.position.y = 2.2;
  const arm = shadow(new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.06, 0.06), std(0x3d3a36, { metalness: 0.4 })));
  arm.position.set(0.4, 4.3, 0);
  const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.12, 10, 8), std(0xfff1c4, { emissive: 0xffd27a, emissiveIntensity: 0.8 }));
  bulb.position.set(0.8, 4.15, 0);
  g.add(pole, arm, bulb);
  return g;
}
