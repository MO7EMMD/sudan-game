import * as THREE from "three";
import { makeAsphalt, makeFacade, makePlaster, makeSand, makeSidewalk, makeSky, makeWater } from "./textures.js";
import { makeBoat, makeLamp, makeMinibus, makePalm, makePickup, makeRaksha, makeSedan } from "./models.js";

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
  scene.fog = new THREE.Fog(0xd7be96, 70, 220);

  const hemi = new THREE.HemisphereLight(0xfff1d2, 0x6d7b58, 0.72);
  scene.add(hemi);
  const sun = new THREE.DirectionalLight(0xffe0b0, 1.35);
  sun.position.set(-38, 52, 22);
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

  const ground = new THREE.Mesh(
    new THREE.PlaneGeometry(150, 240),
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
    const road = new THREE.Mesh(new THREE.PlaneGeometry(w, d), roadMat);
    road.rotation.x = -Math.PI / 2;
    road.position.set(x, 0.03, z);
    road.receiveShadow = true;
    scene.add(road);
  }
  function addWalk(w, d, x, z) {
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, 0.12, d), walkMat);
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

  const bank = new THREE.Mesh(
    new THREE.PlaneGeometry(8, 180),
    new THREE.MeshStandardMaterial({ color: 0xb08958, roughness: 0.95 })
  );
  bank.rotation.x = -Math.PI / 2;
  bank.position.set(26.4, 0.01, 0);
  bank.receiveShadow = true;
  scene.add(bank);

  const water = new THREE.Mesh(
    new THREE.PlaneGeometry(70, 210, 36, 36),
    new THREE.MeshStandardMaterial({
      map: waterMap,
      color: 0xb7d7e4,
      roughness: 0.22,
      metalness: 0.28,
      transparent: true,
      opacity: 0.96,
    })
  );
  water.rotation.x = -Math.PI / 2;
  water.position.set(61, 0.02, 0);
  scene.add(water);

  for (let z = -78; z <= 78; z += 6) {
    const post = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.9, 0.08), new THREE.MeshStandardMaterial({ color: 0x6d6254 }));
    post.position.set(24.7, 0.5, z);
    post.castShadow = true;
    scene.add(post);
  }
  const rail = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.08, 158), new THREE.MeshStandardMaterial({ color: 0x8a7b66, metalness: 0.2 }));
  rail.position.set(24.7, 0.92, 0);
  scene.add(rail);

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
      const side = makePlaster(wall);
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

      const roof = new THREE.Mesh(new THREE.BoxGeometry(w + 0.35, 0.22, d + 0.35), new THREE.MeshStandardMaterial({ color: 0x7a4e32, roughness: 0.85 }));
      roof.position.set(gx, h + 0.1, gz);
      roof.castShadow = true;
      scene.add(roof);

      const tank = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.55, 0.9, 12), new THREE.MeshStandardMaterial({ color: 0x2f6f8a, metalness: 0.25, roughness: 0.45 }));
      tank.position.set(gx + w * 0.22, h + 0.65, gz - d * 0.18);
      tank.castShadow = true;
      scene.add(tank);

      if (rnd() > 0.55) {
        const shop = new THREE.Mesh(
          new THREE.BoxGeometry(w * 0.72, 1.5, 0.18),
          new THREE.MeshStandardMaterial({ color: rnd() > 0.5 ? 0x1f6b45 : 0xb33a2b, roughness: 0.6 })
        );
        shop.position.set(gx, 1.1, gz + d / 2 + 0.05);
        scene.add(shop);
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

  const plaza = new THREE.Mesh(new THREE.CircleGeometry(9, 24), new THREE.MeshStandardMaterial({ map: sidewalk, roughness: 0.9 }));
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
    const canopy = new THREE.Mesh(new THREE.ConeGeometry(1.7, 0.55, 4), new THREE.MeshStandardMaterial({ color: stallColors[i], roughness: 0.7 }));
    canopy.position.set(x, 1.85, z);
    canopy.rotation.y = Math.PI / 4;
    canopy.castShadow = true;
    scene.add(canopy);
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 1.6, 6), new THREE.MeshStandardMaterial({ color: 0x4a3420 }));
    pole.position.set(x, 1.1, z);
    scene.add(pole);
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

  parkVehicle("sedan", "العربية", makeSedan(0xf4f1ea), 16.4, 10, 0, { radius: 1.85, maxSpeed: 24, accel: 17, turn: 1.65 });
  parkVehicle("raksha", "الركشة", makeRaksha(), 16.4, -10, Math.PI, { radius: 1.4, maxSpeed: 15, accel: 12, turn: 2.2 });
  parkVehicle("pickup", "البيكب", makePickup(0xe7e1d2), 8.5, 18.5, Math.PI / 2, { radius: 2.05, maxSpeed: 21, accel: 14, turn: 1.45 });
  parkVehicle("raksha", "الركشة", makeRaksha({ body: 0xd9a012, canopy: 0x245c38 }), -18, 12, 0, { radius: 1.4, maxSpeed: 15, accel: 12, turn: 2.2 });

  const bus = makeMinibus();
  bus.position.set(-18, 0, -36);
  scene.add(bus);
  traffic.push({ mesh: bus, x: -18, z: -36, heading: 0, speed: 7.5, axis: "z", min: -70, max: 70, lane: -18 });

  const ambientCar = makeSedan(0xc9d0d4);
  ambientCar.position.set(-45, 0, 18);
  scene.add(ambientCar);
  traffic.push({ mesh: ambientCar, x: -45, z: 18, heading: Math.PI / 2, speed: 8.5, axis: "x", min: -70, max: 10, lane: 18 });

  const ambientPickup = makePickup(0xd8c7a2);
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
  water.position.y = -0.08 + Math.sin(time * 0.8) * 0.03;
}
