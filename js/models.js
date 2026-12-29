import * as THREE from "three";
import { makeCloth } from "./textures.js";

export { makeMinibus, makePickup, makeRaksha, makeSedan } from "./vehicles.js";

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
    side: extras.side || THREE.FrontSide,
  });
}

function shadow(mesh) {
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  return mesh;
}

function clothMat(color) {
  const hex = "#" + color.toString(16).padStart(6, "0");
  return std(color, { map: makeCloth(hex), roughness: 0.86 });
}

function makeFace(skin, female = false) {
  const g = new THREE.Group();
  const head = shadow(new THREE.Mesh(new THREE.SphereGeometry(0.118, 16, 14), skin));
  head.scale.set(0.9, 1.08, 0.96);
  const jaw = shadow(new THREE.Mesh(new THREE.SphereGeometry(0.07, 10, 8), skin));
  jaw.position.set(0, -0.05, 0.024);
  jaw.scale.set(0.9, 0.7, 0.86);
  const earL = shadow(new THREE.Mesh(new THREE.SphereGeometry(0.024, 8, 8), skin));
  const earR = earL.clone();
  earL.position.set(-0.108, 0.0, 0);
  earR.position.set(0.108, 0.0, 0);
  earL.scale.set(0.42, 1, 0.68);
  earR.scale.set(0.42, 1, 0.68);
  const eyeWhite = std(0xf4efe6, { roughness: 0.35 });
  const pupil = std(0x1a120c, { roughness: 0.3 });
  [-0.034, 0.034].forEach((x) => {
    const white = shadow(new THREE.Mesh(new THREE.SphereGeometry(0.016, 8, 8), eyeWhite));
    white.position.set(x, 0.016, 0.09);
    white.scale.set(1.15, 0.82, 0.55);
    const iris = shadow(new THREE.Mesh(new THREE.SphereGeometry(0.008, 8, 8), pupil));
    iris.position.set(x, 0.016, 0.104);
    g.add(white, iris);
  });
  const browMat = std(0x2a1a10, { roughness: 0.8 });
  const browL = shadow(new THREE.Mesh(new THREE.BoxGeometry(0.038, 0.007, 0.01), browMat));
  const browR = browL.clone();
  browL.position.set(-0.034, 0.04, 0.094);
  browR.position.set(0.034, 0.04, 0.094);
  const nose = shadow(new THREE.Mesh(new THREE.SphereGeometry(0.018, 8, 8), skin));
  nose.position.set(0, -0.006, 0.104);
  nose.scale.set(0.68, 0.9, 1.15);
  const lip = shadow(new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.01, 0.012), std(female ? 0x8a4038 : 0x6e3a32, { roughness: 0.55 })));
  lip.position.set(0, -0.046, 0.092);
  g.add(head, jaw, earL, earR, browL, browR, nose, lip);
  return g;
}

function makeHand(skin) {
  const g = new THREE.Group();
  const palm = shadow(new THREE.Mesh(new THREE.SphereGeometry(0.032, 8, 8), skin));
  palm.scale.set(0.8, 1.2, 0.5);
  const thumb = shadow(new THREE.Mesh(new THREE.SphereGeometry(0.013, 6, 6), skin));
  thumb.position.set(0.022, -0.004, 0.008);
  g.add(palm, thumb);
  return g;
}

function makeShoe(color = 0x2a2118) {
  const shoe = shadow(new THREE.Mesh(new THREE.BoxGeometry(0.085, 0.05, 0.2), std(color, { roughness: 0.7 })));
  shoe.position.z = 0.03;
  return shoe;
}

function makeArm(sleeveMat, lowerMat, skin, thick = 1) {
  const arm = new THREE.Group();
  const shoulder = shadow(new THREE.Mesh(new THREE.SphereGeometry(0.058 * thick, 8, 8), sleeveMat));
  const upper = shadow(new THREE.Mesh(new THREE.CylinderGeometry(0.046 * thick, 0.04 * thick, 0.28, 8), sleeveMat));
  const lower = shadow(new THREE.Mesh(new THREE.CylinderGeometry(0.036 * thick, 0.03 * thick, 0.26, 8), lowerMat));
  shoulder.position.y = -0.02;
  upper.position.y = -0.16;
  lower.position.y = -0.42;
  const hand = makeHand(skin);
  hand.position.y = -0.57;
  arm.add(shoulder, upper, lower, hand);
  return arm;
}

function makeLeg(mat, shoeColor) {
  const leg = new THREE.Group();
  const thigh = shadow(new THREE.Mesh(new THREE.CylinderGeometry(0.058, 0.05, 0.38, 8), mat));
  const shin = shadow(new THREE.Mesh(new THREE.CylinderGeometry(0.044, 0.036, 0.36, 8), mat));
  thigh.position.y = -0.2;
  shin.position.y = -0.56;
  const shoe = makeShoe(shoeColor);
  shoe.position.y = -0.76;
  leg.add(thigh, shin, shoe);
  return leg;
}

function addTurban(g, mat) {
  const cap = shadow(new THREE.Mesh(new THREE.SphereGeometry(0.124, 14, 10), mat));
  cap.position.y = 1.78;
  cap.scale.set(1.18, 0.68, 1.12);
  const wrapA = shadow(new THREE.Mesh(new THREE.TorusGeometry(0.108, 0.03, 8, 16), mat));
  wrapA.rotation.x = Math.PI / 2;
  wrapA.rotation.z = 0.35;
  wrapA.position.y = 1.735;
  const wrapB = shadow(new THREE.Mesh(new THREE.TorusGeometry(0.098, 0.024, 8, 16), mat));
  wrapB.rotation.x = Math.PI / 2.15;
  wrapB.rotation.y = 0.5;
  wrapB.position.y = 1.8;
  const tail = shadow(new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.18, 0.022), mat));
  tail.position.set(0.04, 1.6, -0.11);
  tail.rotation.x = 0.28;
  g.add(cap, wrapA, wrapB, tail);
}

export function makePerson(kind = "jalabiya", palette = {}) {
  const g = new THREE.Group();
  const skinColor = palette.skin ?? skinTones[Math.floor(Math.random() * skinTones.length)];
  const skin = std(skinColor, { roughness: 0.58 });
  const clothColor = palette.cloth ?? 0xf3efe4;
  const cloth = clothMat(clothColor);
  const accent = clothMat(palette.accent ?? 0x2f4d3a);
  const pants = clothMat(palette.pants ?? 0x3a3f46);
  const robe = kind !== "casual";
  const trouser = kind === "casual" ? pants : clothMat(kind === "tobe" ? 0x3d2c24 : 0xe6dcc8);
  const sleeve = cloth;
  const forearm = kind === "casual" ? skin : cloth;
  const shoeColor = kind === "tobe" ? 0x3a2a22 : 0x2a2118;

  const pelvis = shadow(new THREE.Mesh(new THREE.CylinderGeometry(0.145, 0.15, 0.16, 12), trouser));
  pelvis.position.y = 0.86;
  pelvis.scale.z = 0.72;
  const waist = shadow(new THREE.Mesh(new THREE.CylinderGeometry(0.125, 0.135, 0.16, 12), cloth));
  waist.position.y = 1.02;
  waist.scale.z = 0.7;
  const torso = shadow(new THREE.Mesh(new THREE.CylinderGeometry(0.155, 0.135, 0.36, 12), cloth));
  torso.position.y = 1.22;
  torso.scale.z = 0.7;
  const chest = shadow(new THREE.Mesh(new THREE.CylinderGeometry(0.165, 0.15, 0.16, 12), cloth));
  chest.position.y = 1.38;
  chest.scale.z = 0.68;
  const shoulders = shadow(new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.09, 0.16), cloth));
  shoulders.position.y = 1.45;
  const shoulderL = shadow(new THREE.Mesh(new THREE.SphereGeometry(0.07, 8, 8), cloth));
  const shoulderR = shoulderL.clone();
  shoulderL.position.set(-0.2, 1.44, 0);
  shoulderR.position.set(0.2, 1.44, 0);

  const armThick = robe ? 1.1 : 1;
  const armL = makeArm(sleeve, forearm, skin, armThick);
  const armR = makeArm(sleeve, forearm, skin, armThick);
  armL.position.set(-0.255, 1.43, 0.01);
  armR.position.set(0.255, 1.43, 0.01);
  armL.rotation.z = 0.12;
  armR.rotation.z = -0.12;
  armL.rotation.x = 0.08;
  armR.rotation.x = 0.08;

  const legL = makeLeg(trouser, shoeColor);
  const legR = makeLeg(trouser, shoeColor);
  legL.position.set(-0.085, 0.86, 0);
  legR.position.set(0.085, 0.86, 0);

  const neck = shadow(new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.048, 0.09, 8), skin));
  neck.position.y = 1.53;
  const face = makeFace(skin, kind === "tobe");
  face.position.y = 1.67;

  g.add(pelvis, waist, torso, chest, shoulders, shoulderL, shoulderR, armL, armR, legL, legR, neck, face);

  if (kind === "jalabiya") {
    const tunic = shadow(new THREE.Mesh(new THREE.CylinderGeometry(0.178, 0.168, 0.52, 14), cloth));
    tunic.position.y = 1.16;
    tunic.scale.z = 0.7;
    const skirt = shadow(new THREE.Mesh(new THREE.CylinderGeometry(0.168, 0.205, 0.46, 14), cloth));
    skirt.position.y = 0.64;
    skirt.scale.z = 0.74;
    const hem = shadow(new THREE.Mesh(new THREE.TorusGeometry(0.2, 0.016, 6, 16), cloth));
    hem.rotation.x = Math.PI / 2;
    hem.scale.z = 0.74;
    hem.position.y = 0.42;
    const belt = shadow(new THREE.Mesh(new THREE.TorusGeometry(0.155, 0.018, 6, 16), std(0xd8c8a4, { roughness: 0.7 })));
    belt.rotation.x = Math.PI / 2;
    belt.scale.z = 0.72;
    belt.position.y = 0.98;
    const collar = shadow(new THREE.Mesh(new THREE.TorusGeometry(0.062, 0.012, 6, 14), std(0xe8e0d0)));
    collar.rotation.x = Math.PI / 2;
    collar.position.y = 1.47;
    const placket = shadow(new THREE.Mesh(new THREE.BoxGeometry(0.028, 0.3, 0.016), std(0xe8e0d0)));
    placket.position.set(0, 1.26, 0.12);
    const pocket = shadow(new THREE.Mesh(new THREE.BoxGeometry(0.065, 0.075, 0.012), std(0xe7dcc8)));
    pocket.position.set(0.08, 1.16, 0.12);
    g.add(tunic, skirt, hem, belt, collar, placket, pocket);
    addTurban(g, clothMat(palette.imma ?? 0xf7f3ea));
  } else if (kind === "tobe") {
    const bodice = shadow(new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.15, 0.34, 12), cloth));
    bodice.position.y = 1.24;
    bodice.scale.z = 0.7;
    const skirt = shadow(new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.22, 0.5, 14), cloth));
    skirt.position.y = 0.62;
    skirt.scale.z = 0.76;
    const hem = shadow(new THREE.Mesh(new THREE.TorusGeometry(0.21, 0.016, 6, 16), cloth));
    hem.rotation.x = Math.PI / 2;
    hem.scale.z = 0.76;
    hem.position.y = 0.38;
    const wrap = shadow(new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.07, 0.26), accent));
    wrap.position.set(0.1, 1.4, 0);
    wrap.rotation.z = -0.28;
    const fall = shadow(new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.7, 0.028), accent));
    fall.position.set(0.16, 1.0, -0.12);
    fall.rotation.z = -0.08;
    const scarf = shadow(new THREE.Mesh(new THREE.SphereGeometry(0.132, 12, 10, 0, Math.PI * 2, 0, Math.PI * 0.72), accent));
    scarf.position.set(0, 1.71, -0.01);
    scarf.scale.set(1.1, 0.86, 1.12);
    const scarfTail = shadow(new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.4, 0.028), accent));
    scarfTail.position.set(-0.08, 1.42, -0.12);
    g.add(bodice, skirt, hem, wrap, fall, scarf, scarfTail);
  } else {
    if (!palette.cap) {
      const hair = shadow(new THREE.Mesh(new THREE.SphereGeometry(0.124, 12, 10), std(0x1c120c, { roughness: 0.85 })));
      hair.position.y = 1.73;
      hair.scale.set(1.04, 0.66, 1.08);
      g.add(hair);
    } else {
      const cap = shadow(new THREE.Mesh(new THREE.SphereGeometry(0.126, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2), accent));
      cap.position.y = 1.74;
      const brim = shadow(new THREE.Mesh(new THREE.CylinderGeometry(0.148, 0.148, 0.014, 12), accent));
      brim.position.set(0, 1.73, 0.04);
      g.add(cap, brim);
    }
  }

  g.userData.limbs = { armL, armR, legL, legR, longRobe: robe };
  g.userData.kind = kind;
  return g;
}

export function animatePerson(mesh, t, moving) {
  const limbs = mesh.userData.limbs;
  if (!limbs) return;
  const swing = moving ? Math.sin(t * 8) * 0.42 : Math.sin(t * 1.4) * 0.03;
  limbs.armL.rotation.x = 0.08 + swing;
  limbs.armR.rotation.x = 0.08 - swing;
  const legSwing = limbs.longRobe ? 0.38 : 0.85;
  limbs.legL.rotation.x = -swing * legSwing;
  limbs.legR.rotation.x = swing * legSwing;
}

export function spinWheels(mesh, speed, dt) {
  (mesh.userData.wheels || []).forEach((w) => {
    w.rotation.x += speed * dt * 2.6;
  });
}

function makeFrond() {
  const frond = new THREE.Group();
  const stemMat = std(0x4a6a30, { roughness: 0.78 });
  const leafMat = std(0x2c6a34, { roughness: 0.68, side: THREE.DoubleSide });
  let y = 0;
  let z = 0;
  let pitch = 0.12;
  for (let i = 0; i < 6; i++) {
    const len = 0.42;
    const stem = shadow(new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.018, len), stemMat));
    stem.position.set(0, y, z);
    stem.rotation.x = pitch;
    frond.add(stem);
    const width = 0.42 - i * 0.045;
    [-1, 1].forEach((side) => {
      const blade = shadow(new THREE.Mesh(new THREE.BoxGeometry(width, 0.012, 0.16), leafMat));
      blade.position.set(side * (width * 0.42), y - 0.02, z);
      blade.rotation.z = side * 0.55;
      blade.rotation.y = side * 0.25;
      blade.rotation.x = pitch;
      frond.add(blade);
    });
    z += Math.cos(pitch) * len;
    y += Math.sin(pitch) * len;
    pitch -= 0.18;
  }
  return frond;
}

export function makePalm() {
  const g = new THREE.Group();
  const trunkMat = std(0x6a4828, { roughness: 0.92 });
  const trunk = shadow(new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.2, 4.15, 10), trunkMat));
  trunk.position.y = 2.08;
  g.add(trunk);
  for (let i = 0; i < 9; i++) {
    const ring = shadow(new THREE.Mesh(new THREE.TorusGeometry(0.145 - i * 0.006, 0.018, 6, 10), std(0x5a3c20, { roughness: 0.9 })));
    ring.rotation.x = Math.PI / 2;
    ring.position.y = 0.35 + i * 0.4;
    g.add(ring);
  }
  const crown = shadow(new THREE.Mesh(new THREE.SphereGeometry(0.18, 10, 8), std(0x3d5a28, { roughness: 0.8 })));
  crown.position.y = 4.12;
  g.add(crown);
  for (let i = 0; i < 9; i++) {
    const frond = makeFrond();
    const a = (i / 9) * Math.PI * 2;
    frond.position.set(Math.sin(a) * 0.08, 4.22, Math.cos(a) * 0.08);
    frond.rotation.y = a;
    frond.rotation.z = -0.18 - (i % 3) * 0.05;
    g.add(frond);
  }
  return g;
}

export function makeBoat() {
  const g = new THREE.Group();
  const hull = shadow(new THREE.Mesh(new THREE.SphereGeometry(1.15, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2), std(0x6a4324, { roughness: 0.8 })));
  hull.scale.set(0.72, 0.38, 2.15);
  hull.rotation.x = Math.PI;
  hull.position.y = 0.28;
  const deck = shadow(new THREE.Mesh(new THREE.BoxGeometry(1.08, 0.06, 3.5), std(0x8a5a32)));
  deck.position.y = 0.26;
  const mast = shadow(new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.045, 3.2, 6), std(0x4a3420)));
  mast.position.y = 1.8;
  const sail = shadow(new THREE.Mesh(new THREE.ConeGeometry(1.08, 2.5, 3), std(0xf3efe4, { roughness: 0.9 })));
  sail.position.set(0.12, 1.9, 0);
  g.add(hull, deck, mast, sail);
  return g;
}

export function makeLamp() {
  const g = new THREE.Group();
  const pole = shadow(new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.075, 4.6, 10), std(0x3a3834, { metalness: 0.48, roughness: 0.46 })));
  pole.position.y = 2.3;
  const arm = shadow(new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.028, 1.15, 8), std(0x3a3834, { metalness: 0.48 })));
  arm.rotation.z = Math.PI / 2;
  arm.position.set(0.52, 4.48, 0);
  const shade = shadow(new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.24, 0.12, 10), std(0x2a2a2a, { metalness: 0.3 })));
  shade.position.set(1.05, 4.36, 0);
  const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.09, 10, 8), std(0xfff1c4, { emissive: 0xffd27a, emissiveIntensity: 0.95 }));
  bulb.position.set(1.05, 4.26, 0);
  g.add(pole, arm, shade, bulb);
  return g;
}

export function makeSign(text, bg = "#1f4f3a", fg = "#f6edd8") {
  const canvas = document.createElement("canvas");
  canvas.width = 768;
  canvas.height = 192;
  const ctx = canvas.getContext("2d");
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, 768, 192);
  ctx.strokeStyle = "#e8c27a";
  ctx.lineWidth = 12;
  ctx.strokeRect(10, 10, 748, 172);
  ctx.fillStyle = fg;
  ctx.font = "bold 78px 'Segoe UI', Tahoma, Arial";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.direction = "rtl";
  ctx.fillText(text, 384, 100);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  const mesh = shadow(new THREE.Mesh(
    new THREE.PlaneGeometry(3.6, 0.9),
    new THREE.MeshBasicMaterial({ map: tex, side: THREE.DoubleSide })
  ));
  return mesh;
}
