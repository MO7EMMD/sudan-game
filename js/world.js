import * as THREE from "three";
import { makeAsphalt, makeBank, makeDustHaze, makeFacade, makeSand, makeSidewalk, makeSky, makeWater } from "./textures.js";
import { makeBoat, makeLamp, makeMinibus, makePalm, makePickup, makeRaksha, makeSedan, makeSign } from "./models.js";

function tilePlane(geo, width, depth, tile) {
  const uv = geo.attributes.uv;
  for (let i = 0; i < uv.count; i++) {
    uv.setXY(i, uv.getX(i) * (width / tile), uv.getY(i) * (depth / tile));
  }
  uv.needsUpdate = true;
}

function tileBox(geo, tile) {
  const pos = geo.attributes.position;
  const nor = geo.attributes.normal;
  const uv = geo.attributes.uv;
  for (let i = 0; i < pos.count; i++) {
    const ax = Math.abs(nor.getX(i));
    const ay = Math.abs(nor.getY(i));
    const az = Math.abs(nor.getZ(i));
    let u;
    let v;
    if (ay >= ax && ay >= az) {
      u = pos.getX(i);
      v = pos.getZ(i);
    } else if (ax >= az) {
      u = pos.getZ(i);
      v = pos.getY(i);
    } else {
      u = pos.getX(i);
      v = pos.getY(i);
    }
    uv.setXY(i, u / tile, v / tile);
  }
  uv.needsUpdate = true;
}

export function buildWorld(scene) {
  const colliders = [];
  const teas = [];
  const vehicles = [];
  const traffic = [];
  const paths = [];

  const asphalt = makeAsphalt();
  const sidewalk = makeSidewalk();
  const sand = makeSand();
  const waterMap = makeWater();

  scene.background = makeSky();
  scene.fog = new THREE.Fog(0xd4b888, 58, 210);

  const hemi = new THREE.HemisphereLight(0xfff1d2, 0x6a5a40, 0.78);
  scene.add(hemi);
  const sun = new THREE.DirectionalLight(0xffe2b4, 1.48);
  sun.position.set(-34, 48, 18);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  sun.shadow.camera.near = 2;
  sun.shadow.camera.far = 160;
  sun.shadow.camera.left = -80;
  sun.shadow.camera.right = 80;
  sun.shadow.camera.top = 80;
  sun.shadow.camera.bottom = -80;
  sun.shadow.bias = -0.00025;
  scene.add(sun);
  const fill = new THREE.DirectionalLight(0x9ec4e0, 0.28);
  fill.position.set(30, 18, -20);
  scene.add(fill);

  const groundGeo = new THREE.PlaneGeometry(150, 240);
  tilePlane(groundGeo, 150, 240, 3.4);
  const ground = new THREE.Mesh(
    groundGeo,
    new THREE.MeshStandardMaterial({ map: sand, roughness: 0.95, metalness: 0 })
  );
  ground.rotation.x = -Math.PI / 2;
  ground.position.x = -49;
  ground.receiveShadow = true;
  scene.add(ground);

  const roadMat = new THREE.MeshStandardMaterial({ map: asphalt, roughness: 0.88, metalness: 0.04 });
  const walkMat = new THREE.MeshStandardMaterial({ map: sidewalk, roughness: 0.9 });
  const markMat = new THREE.MeshStandardMaterial({ color: 0xd9c27a, roughness: 0.6 });

  function addRoad(w, d, x, z) {
    const geo = new THREE.PlaneGeometry(w, d);
    tilePlane(geo, w, d, 3.2);
    const road = new THREE.Mesh(geo, roadMat);
    road.rotation.x = -Math.PI / 2;
    road.position.set(x, 0.03, z);
    road.receiveShadow = true;
    scene.add(road);
  }
  function addWalk(w, d, x, z) {
    const geo = new THREE.BoxGeometry(w, 0.12, d);
    tileBox(geo, 1.15);
    const mesh = new THREE.Mesh(geo, walkMat);
    mesh.position.set(x, 0.06, z);
    mesh.receiveShadow = true;
    mesh.castShadow = true;
    scene.add(mesh);
  }

  for (let z = -72; z <= 72; z += 18) addRoad(96, 8.2, -32, z);
  for (let x = -72; x <= 12; x += 18) addRoad(8.2, 156, x, 0);
  addRoad(9, 164, 18.2, 0);

  for (let z = -72; z <= 72; z += 18) {
    addWalk(96, 1.6, -32, z + 4.8);
    addWalk(96, 1.6, -32, z - 4.8);
  }
  addWalk(2.2, 164, 14.4, 0);
  addWalk(2.4, 164, 23.4, 0);

  for (let z = -70; z <= 70; z += 8) {
    const dash = new THREE.Mesh(new THREE.PlaneGeometry(0.18, 2.4), markMat);
    dash.rotation.x = -Math.PI / 2;
    dash.position.set(18.2, 0.045, z);
    scene.add(dash);
  }

  const dustMap = makeDustHaze();
  const dustMat = new THREE.MeshStandardMaterial({
    map: dustMap,
    transparent: true,
    opacity: 0.42,
    roughness: 1,
    depthWrite: false,
  });
  [[18.2, -8, 8.4, 18], [18.2, 22, 8.2, 16], [8.5, 18.5, 7.2, 10], [-18, -20, 8, 14]].forEach(([x, z, w, d]) => {
    const dust = new THREE.Mesh(new THREE.PlaneGeometry(w, d), dustMat);
    dust.rotation.x = -Math.PI / 2;
    dust.position.set(x, 0.038, z);
    dust.receiveShadow = true;
    scene.add(dust);
  });

  const bankMap = makeBank();
  const bankMat = new THREE.MeshStandardMaterial({ map: bankMap, roughness: 0.98 });
  const bankGeo = new THREE.BufferGeometry();
  const bankPos = [];
  const bankUv = [];
  const bankIdx = [];
  const cols = 10;
  const rows = 48;
  for (let iz = 0; iz <= rows; iz++) {
    for (let ix = 0; ix <= cols; ix++) {
      const u = ix / cols;
      const v = iz / rows;
      const x = 25.2 + u * 10.2;
      const z = -90 + v * 180;
      const y = 0.06 - u * u * 0.55;
      bankPos.push(x, y, z);
      bankUv.push((x - 25.2) / 2.4, z / 2.4);
    }
  }
  for (let iz = 0; iz < rows; iz++) {
    for (let ix = 0; ix < cols; ix++) {
      const a = iz * (cols + 1) + ix;
      const b = a + 1;
      const c = a + (cols + 1);
      const d = c + 1;
      bankIdx.push(a, c, b, b, c, d);
    }
  }
  bankGeo.setAttribute("position", new THREE.Float32BufferAttribute(bankPos, 3));
  bankGeo.setAttribute("uv", new THREE.Float32BufferAttribute(bankUv, 2));
  bankGeo.setIndex(bankIdx);
  bankGeo.computeVertexNormals();
  const bank = new THREE.Mesh(bankGeo, bankMat);
  bank.receiveShadow = true;
  scene.add(bank);
  for (let z = -72; z <= 72; z += 3.2) {
    const clump = new THREE.Group();
    for (let k = 0; k < 4; k++) {
      const reed = new THREE.Mesh(
        new THREE.CylinderGeometry(0.015, 0.03, 0.85 + ((z + k) % 3) * 0.12, 5),
        new THREE.MeshStandardMaterial({ color: k % 2 ? 0x3f6d34 : 0x6a8a45, roughness: 0.82 })
      );
      reed.position.set((k - 1.5) * 0.08, 0.4, (k % 2) * 0.1);
      reed.rotation.z = 0.08 * (k - 1.5);
      clump.add(reed);
    }
    clump.position.set(32.4 + (Math.abs(z) % 5) * 0.08, -0.15, z);
    scene.add(clump);
    if (Math.round(z) % 9 === 0) {
      const rock = new THREE.Mesh(
        new THREE.DodecahedronGeometry(0.22 + (Math.abs(z) % 5) * 0.03, 0),
        new THREE.MeshStandardMaterial({ color: 0x8a7a62, roughness: 0.95 })
      );
      rock.position.set(31.4, -0.08, z + 1.1);
      rock.castShadow = true;
      scene.add(rock);
    }
  }

  const waterGeo = new THREE.PlaneGeometry(64, 210, 36, 36);
  tilePlane(waterGeo, 64, 210, 14);
  const water = new THREE.Mesh(
    waterGeo,
    new THREE.MeshStandardMaterial({
      map: waterMap,
      color: 0xc5e4ee,
      roughness: 0.18,
      metalness: 0.32,
      transparent: true,
      opacity: 0.94,
    })
  );
  water.rotation.x = -Math.PI / 2;
  water.position.set(66.5, -0.22, 0);
  scene.add(water);

  const foam = new THREE.Mesh(
    new THREE.PlaneGeometry(3.4, 188),
    new THREE.MeshStandardMaterial({ color: 0xcfe4ea, roughness: 0.4, transparent: true, opacity: 0.22 })
  );
  foam.rotation.x = -Math.PI / 2;
  foam.position.set(35.4, -0.18, 0);
  scene.add(foam);

  const wallMat = new THREE.MeshStandardMaterial({ color: 0xc4b296, roughness: 0.88 });
  const capMat = new THREE.MeshStandardMaterial({ color: 0xd8c8aa, roughness: 0.8 });
  const wall = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.78, 158), wallMat);
  wall.position.set(24.85, 0.39, 0);
  wall.castShadow = true;
  wall.receiveShadow = true;
  const cap = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.08, 158.2), capMat);
  cap.position.set(24.85, 0.82, 0);
  scene.add(wall, cap);
  for (let z = -78; z <= 78; z += 8) {
    const pier = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.92, 0.28), wallMat);
    pier.position.set(24.85, 0.46, z);
    pier.castShadow = true;
    scene.add(pier);
  }

  const plasterColors = ["#e6d3b0", "#d7c09a", "#efe4cc", "#c9a57c", "#dcc7a6"];
  let seed = 23;
  const rnd = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };

  function addCollider(x, z, w, d, h) {
    colliders.push({ minX: x - w / 2, maxX: x + w / 2, minZ: z - d / 2, maxZ: z + d / 2, h });
  }

  for (let gx = -63; gx <= -9; gx += 18) {
    for (let gz = -63; gz <= 63; gz += 18) {
      if (gx >= -9 && Math.abs(gz) < 14) continue;
      const w = 9.2 + rnd() * 2.2;
      const d = 9.2 + rnd() * 2.2;
      const floors = 2 + Math.floor(rnd() * 4);
      const h = floors * 2.7;
      const wall = plasterColors[Math.floor(rnd() * plasterColors.length)];
      const facade = makeFacade(wall);
      const side = makeFacade(wall);
      const mats = [
        new THREE.MeshStandardMaterial({ map: side, roughness: 0.86 }),
        new THREE.MeshStandardMaterial({ map: side, roughness: 0.86 }),
        new THREE.MeshStandardMaterial({ color: 0x8a5a38, roughness: 0.8 }),
        new THREE.MeshStandardMaterial({ color: 0x6b5340, roughness: 0.9 }),
        new THREE.MeshStandardMaterial({ map: facade, roughness: 0.78 }),
        new THREE.MeshStandardMaterial({ map: facade, roughness: 0.78 }),
      ];
      const building = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mats);
      building.position.set(gx, h / 2, gz);
      building.castShadow = true;
      building.receiveShadow = true;
      scene.add(building);
      addCollider(gx, gz, w, d, h);
      const plinth = new THREE.Mesh(
        new THREE.BoxGeometry(w + 0.18, 0.42, d + 0.18),
        new THREE.MeshStandardMaterial({ color: 0x8a6848, roughness: 0.86 })
      );
      plinth.position.set(gx, 0.21, gz);
      plinth.receiveShadow = true;
      scene.add(plinth);

      const frameMat = new THREE.MeshStandardMaterial({ color: 0x5a4634, roughness: 0.7 });
      const glassMat = new THREE.MeshStandardMaterial({ color: 0x7ea8b8, roughness: 0.12, metalness: 0.25, transparent: true, opacity: 0.72 });
      const cols = Math.max(2, Math.floor(w / 2.6));
      const addWindow = (wx, wy, wz, axis) => {
        const frame = new THREE.Mesh(
          axis === "z" ? new THREE.BoxGeometry(0.95, 1.15, 0.12) : new THREE.BoxGeometry(0.12, 1.15, 0.95),
          frameMat
        );
        frame.position.set(wx, wy, wz);
        const pane = new THREE.Mesh(
          axis === "z" ? new THREE.BoxGeometry(0.72, 0.9, 0.05) : new THREE.BoxGeometry(0.05, 0.9, 0.72),
          glassMat
        );
        pane.position.set(
          wx + (axis === "x" ? (wx > gx ? 0.05 : -0.05) : 0),
          wy,
          wz + (axis === "z" ? (wz > gz ? 0.05 : -0.05) : 0)
        );
        const sill = new THREE.Mesh(
          axis === "z" ? new THREE.BoxGeometry(1.05, 0.08, 0.2) : new THREE.BoxGeometry(0.2, 0.08, 1.05),
          frameMat
        );
        sill.position.set(wx, wy - 0.58, wz);
        scene.add(frame, pane, sill);
      };
      for (let floor = 1; floor < floors; floor++) {
        for (let c = 0; c < cols; c++) {
          const wx = gx - w / 2 + 1.1 + c * ((w - 2.2) / Math.max(1, cols - 1));
          const wy = 1.55 + floor * 2.35;
          addWindow(wx, wy, gz + d / 2 + 0.05, "z");
          addWindow(wx, wy, gz - d / 2 - 0.05, "z");
          if (floor === 1 && rnd() > 0.45) {
            const balcony = new THREE.Mesh(new THREE.BoxGeometry(1.3, 0.08, 0.55), frameMat);
            balcony.position.set(wx, wy - 0.7, gz + d / 2 + 0.32);
            const rail = new THREE.Mesh(new THREE.BoxGeometry(1.3, 0.28, 0.05), frameMat);
            rail.position.set(wx, wy - 0.52, gz + d / 2 + 0.56);
            scene.add(balcony, rail);
          }
        }
        const sideCols = Math.max(2, Math.floor(d / 2.8));
        for (let c = 0; c < sideCols; c++) {
          const wz = gz - d / 2 + 1.1 + c * ((d - 2.2) / Math.max(1, sideCols - 1));
          const wy = 1.55 + floor * 2.35;
          addWindow(gx + w / 2 + 0.05, wy, wz, "x");
          addWindow(gx - w / 2 - 0.05, wy, wz, "x");
        }
      }
      if (rnd() > 0.4) {
        const ac = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.32, 0.28), new THREE.MeshStandardMaterial({ color: 0xd9d3c6, roughness: 0.45, metalness: 0.2 }));
        ac.position.set(gx + w / 2 + 0.18, 2.4, gz + 0.6);
        scene.add(ac);
      }

      const roof = new THREE.Mesh(new THREE.BoxGeometry(w + 0.45, 0.18, d + 0.45), new THREE.MeshStandardMaterial({ color: 0x7a4e32, roughness: 0.85 }));
      roof.position.set(gx, h + 0.08, gz);
      roof.castShadow = true;
      scene.add(roof);
      const parapet = new THREE.Mesh(new THREE.BoxGeometry(w + 0.5, 0.38, 0.16), new THREE.MeshStandardMaterial({ color: 0x8a5a38, roughness: 0.8 }));
      parapet.position.set(gx, h + 0.28, gz + d / 2 + 0.1);
      scene.add(parapet);

      const tank = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.55, 0.9, 12), new THREE.MeshStandardMaterial({ color: 0x2f6f8a, metalness: 0.25, roughness: 0.45 }));
      tank.position.set(gx + w * 0.22, h + 0.65, gz - d * 0.18);
      tank.castShadow = true;
      scene.add(tank);

      if (rnd() > 0.28) {
        const shopColor = rnd() > 0.5 ? 0x1f6b45 : 0xb33a2b;
        const labels = ["بقالة النيل", "شاي الصباح", "مخبز الحي", "عصير قصب", "خردوات أم درمان"];
        const label = labels[Math.floor(rnd() * labels.length)];
        const signBg = shopColor === 0x1f6b45 ? "#1f4f3a" : "#7a2a22";
        const shop = new THREE.Mesh(
          new THREE.BoxGeometry(w * 0.7, 1.55, 0.16),
          new THREE.MeshStandardMaterial({ color: shopColor, roughness: 0.58 })
        );
        shop.position.set(gx, 1.05, gz + d / 2 + 0.1);
        const door = new THREE.Mesh(new THREE.BoxGeometry(0.7, 1.25, 0.08), new THREE.MeshStandardMaterial({ color: 0x3a2a20, roughness: 0.7 }));
        door.position.set(gx, 0.85, gz + d / 2 + 0.18);
        const awning = new THREE.Mesh(
          new THREE.BoxGeometry(w * 0.78, 0.07, 0.95),
          new THREE.MeshStandardMaterial({ color: shopColor, roughness: 0.7 })
        );
        awning.position.set(gx, 1.95, gz + d / 2 + 0.52);
        awning.rotation.x = 0.16;
        const sign = makeSign(label, signBg);
        sign.position.set(gx, 2.35, gz + d / 2 + 0.2);
        scene.add(shop, door, awning, sign);
        if (gx >= -12) {
          const sideShop = new THREE.Mesh(
            new THREE.BoxGeometry(0.16, 1.55, d * 0.62),
            new THREE.MeshStandardMaterial({ color: shopColor, roughness: 0.58 })
          );
          sideShop.position.set(gx + w / 2 + 0.1, 1.05, gz);
          const sideAwning = new THREE.Mesh(
            new THREE.BoxGeometry(0.95, 0.07, d * 0.68),
            new THREE.MeshStandardMaterial({ color: shopColor, roughness: 0.7 })
          );
          sideAwning.position.set(gx + w / 2 + 0.52, 1.95, gz);
          sideAwning.rotation.z = -0.16;
          const sideSign = makeSign(label, signBg);
          sideSign.rotation.y = Math.PI / 2;
          sideSign.position.set(gx + w / 2 + 0.22, 2.4, gz);
          scene.add(sideShop, sideAwning, sideSign);
        }
      }
      if (rnd() > 0.7) {
        const dome = new THREE.Mesh(
          new THREE.SphereGeometry(1.15, 14, 10, 0, Math.PI * 2, 0, Math.PI / 2),
          new THREE.MeshStandardMaterial({ color: 0xf2eee4, roughness: 0.55 })
        );
        dome.position.set(gx, h + 0.15, gz);
        scene.add(dome);
      }
    }
  }

  const plazaGeo = new THREE.CircleGeometry(9, 28);
  tilePlane(plazaGeo, 18, 18, 1.15);
  const plaza = new THREE.Mesh(plazaGeo, new THREE.MeshStandardMaterial({ map: sidewalk, roughness: 0.9 }));
  plaza.rotation.x = -Math.PI / 2;
  plaza.position.set(-9, 0.04, 0);
  scene.add(plaza);

  const stallColors = [0xc44536, 0xd4a017, 0x2f7d4a, 0x3a6ea5, 0xc46b2c];
  [[-14, -6], [-10, -6], [-6, -6], [-14, 6], [-6, 6]].forEach(([x, z], i) => {
    const table = new THREE.Mesh(new THREE.BoxGeometry(2.3, 0.9, 1.5), new THREE.MeshStandardMaterial({ color: 0x7a4e2a, roughness: 0.8 }));
    table.position.set(x, 0.45, z);
    table.castShadow = true;
    scene.add(table);
    addCollider(x, z, 2.3, 1.5, 1);
    const canopy = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.08, 2.0), new THREE.MeshStandardMaterial({ color: stallColors[i], roughness: 0.75 }));
    canopy.position.set(x, 1.85, z);
    canopy.rotation.z = 0.04;
    canopy.castShadow = true;
    scene.add(canopy);
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 1.6, 6), new THREE.MeshStandardMaterial({ color: 0x4a3420 }));
    pole.position.set(x, 1.1, z);
    scene.add(pole);
    for (let g = 0; g < 4; g++) {
      const goods = new THREE.Mesh(
        new THREE.BoxGeometry(0.38, 0.22, 0.32),
        new THREE.MeshStandardMaterial({ color: stallColors[(i + g) % stallColors.length], roughness: 0.7 })
      );
      goods.position.set(x - 0.7 + g * 0.45, 1.02, z);
      goods.castShadow = true;
      scene.add(goods);
    }
  });

  [[16.8, -42], [16.8, -20], [16.8, 6], [16.8, 30], [16.8, 52], [-22, 22], [-40, -22], [4, 30], [-58, 8]].forEach(([x, z]) => {
    const palm = makePalm();
    palm.position.set(x, 0, z);
    scene.add(palm);
    addCollider(x, z, 0.7, 0.7, 4);
  });

  [[-54, 20], [-36, -20], [-18, 20], [0, -20], [18.2, -30], [18.2, 16], [18.2, 48]].forEach(([x, z]) => {
    const lamp = makeLamp();
    lamp.position.set(x, 0, z);
    scene.add(lamp);
  });

  [[40, -18], [48, 20], [39, 46], [52, -40]].forEach(([x, z], i) => {
    const boat = makeBoat();
    boat.position.set(x, 0.02, z);
    boat.rotation.y = 0.3 * i;
    scene.add(boat);
  });

  const teaSpots = [[-9, -2], [-12, 8], [12, 4], [18, -24], [-28, 18]];
  teaSpots.forEach(([x, z], i) => {
    const cup = new THREE.Group();
    const body = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.13, 0.26, 12), new THREE.MeshStandardMaterial({ color: 0xf4efe4, roughness: 0.4 }));
    const tea = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.13, 0.05, 12), new THREE.MeshStandardMaterial({ color: 0x6b3a1f }));
    tea.position.y = 0.09;
    cup.add(body, tea);
    cup.position.set(x, 0.95, z);
    scene.add(cup);
    teas.push({ mesh: cup, taken: false, id: i });
  });

  function parkVehicle(kind, name, mesh, x, z, heading, stats) {
    mesh.position.set(x, 0, z);
    mesh.rotation.y = heading;
    scene.add(mesh);
    vehicles.push({ kind, name, mesh, x, z, heading, speed: 0, ...stats, home: { x, z, heading } });
  }

  parkVehicle("sedan", "العربية", makeSedan(0xf3efe4), 16.4, 10, 0, { radius: 1.85, maxSpeed: 24, accel: 17, turn: 1.65 });
  parkVehicle("raksha", "الركشة", makeRaksha(), 16.4, -10, Math.PI, { radius: 1.4, maxSpeed: 15, accel: 12, turn: 2.2 });
  parkVehicle("pickup", "البيكب", makePickup(0xe4dcc8), 8.5, 18.5, Math.PI / 2, { radius: 2.05, maxSpeed: 21, accel: 14, turn: 1.45 });
  parkVehicle("raksha", "الركشة", makeRaksha({ body: 0xd9a012, canopy: 0x245c38 }), -18, 12, 0, { radius: 1.4, maxSpeed: 15, accel: 12, turn: 2.2 });
  const parkedBus = makeMinibus();
  parkedBus.position.set(8.2, 0, -18);
  parkedBus.rotation.y = Math.PI / 2;
  scene.add(parkedBus);
  colliders.push({ minX: 5.4, maxX: 11.0, minZ: -19.2, maxZ: -16.8, h: 2.1 });

  const bus = makeMinibus();
  bus.position.set(-18, 0, -36);
  scene.add(bus);
  traffic.push({ mesh: bus, x: -18, z: -36, heading: 0, speed: 7.5, axis: "z", min: -70, max: 70, lane: -18 });

  const ambientCar = makeSedan(0xefe6d2);
  ambientCar.position.set(-45, 0, 18);
  scene.add(ambientCar);
  traffic.push({ mesh: ambientCar, x: -45, z: 18, heading: Math.PI / 2, speed: 8.5, axis: "x", min: -70, max: 10, lane: 18 });

  const ambientPickup = makePickup(0xdcc9a4);
  ambientPickup.position.set(18.2, 0, 40);
  scene.add(ambientPickup);
  traffic.push({ mesh: ambientPickup, x: 18.2, z: 40, heading: Math.PI, speed: 7, axis: "z", min: -68, max: 68, lane: 18.2, reverse: true });

  paths.push(
    [{ x: 15.2, z: -60 }, { x: 15.2, z: 60 }],
    [{ x: 22.2, z: 55 }, { x: 22.2, z: -55 }],
    [{ x: -60, z: 4.8 }, { x: 8, z: 4.8 }],
    [{ x: 8, z: -4.8 }, { x: -60, z: -4.8 }],
    [{ x: -9, z: -8 }, { x: -9, z: 8 }, { x: -4, z: 8 }, { x: -4, z: -8 }],
    [{ x: -36, z: 22.8 }, { x: -36, z: -22.8 }],
    [{ x: -54, z: -4.8 }, { x: 4, z: -4.8 }]
  );

  return { colliders, teas, vehicles, traffic, paths, water, waterMap };
}

export function updateTraffic(traffic, dt) {
  for (const t of traffic) {
    if (t.axis === "z") {
      t.z += (t.reverse ? -1 : 1) * t.speed * dt;
      if (t.z > t.max) t.z = t.min;
      if (t.z < t.min) t.z = t.max;
      t.heading = t.reverse ? Math.PI : 0;
    } else {
      t.x += t.speed * dt;
      if (t.x > t.max) t.x = t.min;
      t.heading = Math.PI / 2;
    }
    t.mesh.position.set(t.x, 0, t.z);
    t.mesh.rotation.y = t.heading;
    (t.mesh.userData.wheels || []).forEach((w) => { w.rotation.x += t.speed * dt * 2.4; });
  }
}

export function updateWater(water, waterMap, time, dt) {
  if (waterMap) {
    waterMap.offset.x += dt * 0.025;
    waterMap.offset.y += dt * 0.012;
  }
  if (!water) return;
  water.position.y = -0.22 + Math.sin(time * 0.8) * 0.025;
}
