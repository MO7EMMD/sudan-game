import * as THREE from "three";
import { getAccountState, initAccounts, onAccountChange, signIn, signOut, signUp, writeSave } from "./accounts.js";
import { animatePerson, makePerson, spinWheels } from "./models.js";
import { buildWorld, updateTraffic, updateWater } from "./world.js";

const canvas = document.getElementById("view");
const ui = {
  hud: document.getElementById("hud"),
  healthFill: document.getElementById("healthFill"),
  staminaFill: document.getElementById("staminaFill"),
  speedBox: document.getElementById("speedBox"),
  speedVal: document.getElementById("speedVal"),
  hint: document.getElementById("hint"),
  teaCount: document.getElementById("teaCount"),
  pauseBtn: document.getElementById("pauseBtn"),
  touch: document.getElementById("touch"),
  start: document.getElementById("startScreen"),
  help: document.getElementById("helpScreen"),
  pause: document.getElementById("pauseScreen"),
  win: document.getElementById("winScreen"),
  stickZone: document.getElementById("stickZone"),
  stickKnob: document.getElementById("stickKnob"),
  btnJump: document.getElementById("btnJump"),
  btnRun: document.getElementById("btnRun"),
  btnUse: document.getElementById("btnUse"),
  btnPush: document.getElementById("btnPush"),
  btnHonk: document.getElementById("btnHonk"),
  accountEmail: document.getElementById("accountEmail"),
  accountPassword: document.getElementById("accountPassword"),
  accountStatus: document.getElementById("accountStatus"),
  btnStart: document.getElementById("btnStart"),
  pauseAccount: document.getElementById("pauseAccount"),
  btnSignIn: document.getElementById("btnSignIn"),
  btnSignUp: document.getElementById("btnSignUp"),
  btnSignOut: document.getElementById("btnSignOut"),
  btnStartSaved: document.getElementById("btnStartSaved"),
  btnSaveNow: document.getElementById("btnSaveNow"),
};

const keys = new Set();
const pointer = { locked: false, dx: 0, dy: 0, dragging: false, lastX: 0, lastY: 0, lookAge: 99 };
const stick = { active: false, id: null, x: 0, y: 0 };
const touchButtons = { jump: false, run: false, use: false, push: false, honk: false };
const isTouch = matchMedia("(pointer: coarse)").matches || "ontouchstart" in window || navigator.maxTouchPoints > 0 || innerWidth < 820;

let audioCtx = null;
let mode = "start";
let helpFrom = "start";
const clock = new THREE.Clock();
let teaCollected = 0;
let won = false;
let pendingSave = null;
let saveTimer = 0;
let lastSaveAt = 0;

const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
renderer.setSize(innerWidth, innerHeight);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.12;

const scene = new THREE.Scene();
const pmrem = new THREE.PMREMGenerator(renderer);
const envScene = new THREE.Scene();
envScene.add(new THREE.Mesh(
  new THREE.SphereGeometry(30, 20, 14),
  new THREE.MeshBasicMaterial({ color: 0x9ec4dc, side: THREE.BackSide })
));
envScene.add(new THREE.Mesh(
  new THREE.SphereGeometry(28, 16, 10),
  new THREE.MeshBasicMaterial({ color: 0xd8bc8c, side: THREE.BackSide, transparent: true, opacity: 0.38 })
));
scene.environment = pmrem.fromScene(envScene, 0.05).texture;
pmrem.dispose();
const camera = new THREE.PerspectiveCamera(58, innerWidth / innerHeight, 0.1, 320);
const cam = { yaw: Math.PI, pitch: 0.24, dist: 4.55 };
const camPos = new THREE.Vector3(18, 10, 22);

const world = buildWorld(scene);
const { colliders, teas, vehicles, traffic, paths, water, waterMap } = world;

const player = {
  mesh: makePerson("jalabiya", { cloth: 0xf4efe4, imma: 0xf7f3ea, skin: 0x7a4e30 }),
  x: 14.6, z: 0, y: 0,
  vy: 0, heading: Math.PI,
  onGround: true,
  health: 100,
  stamina: 100,
  vehicle: null,
  walk: 0,
};
player.mesh.scale.setScalar(1.06);
scene.add(player.mesh);

const npcs = [];
const looks = [
  { kind: "jalabiya", cloth: 0xf3efe4, imma: 0xf7f3ea },
  { kind: "jalabiya", cloth: 0xe8d7b0, imma: 0xffffff },
  { kind: "tobe", cloth: 0x7a2f4a, accent: 0xc45b78 },
  { kind: "tobe", cloth: 0x2d4f78, accent: 0x4f7eae },
  { kind: "tobe", cloth: 0x8a4b22, accent: 0xd0893a },
  { kind: "casual", cloth: 0x3d6b8a, pants: 0x2c3138, cap: true, accent: 0x1f4d38 },
  { kind: "casual", cloth: 0xc9b48a, pants: 0x3a3328 },
  { kind: "casual", cloth: 0xf0ece2, pants: 0x445066 },
];

paths.forEach((path, pi) => {
  for (let i = 0; i < 3; i++) {
    const look = looks[(pi * 3 + i) % looks.length];
    const mesh = makePerson(look.kind, look);
    const start = path[i % path.length];
    mesh.position.set(start.x, 0, start.z);
    mesh.scale.setScalar(1.04);
    scene.add(mesh);
    npcs.push({
      mesh,
      x: start.x,
      z: start.z,
      heading: 0,
      vx: 0,
      vz: 0,
      down: 0,
      walk: Math.random() * 10,
      path,
      target: (i + 1) % path.length,
      dir: i % 2 === 0 ? 1 : -1,
      speed: 1.15 + (i % 3) * 0.2,
    });
  }
});

function beep(freq, dur, type = "square", gain = 0.04) {
  if (!audioCtx) return;
  const o = audioCtx.createOscillator();
  const g = audioCtx.createGain();
  o.type = type;
  o.frequency.value = freq;
  g.gain.value = gain;
  o.connect(g).connect(audioCtx.destination);
  o.start();
  g.gain.exponentialRampToValueAtTime(0.0001, audioCtx.currentTime + dur);
  o.stop(audioCtx.currentTime + dur);
}

function ensureAudio() {
  if (!audioCtx) audioCtx = new (window.AudioContext || window.webkitAudioContext)();
  if (audioCtx.state === "suspended") audioCtx.resume();
}

function circleHits(x, z, r) {
  for (const c of colliders) {
    const nx = Math.max(c.minX, Math.min(x, c.maxX));
    const nz = Math.max(c.minZ, Math.min(z, c.maxZ));
    const dx = x - nx;
    const dz = z - nz;
    if (dx * dx + dz * dz < r * r) return true;
  }
  if (x < -88 || x > 25.4 || z < -88 || z > 88) return true;
  return false;
}

function resolveMove(ent, nx, nz, r) {
  if (!circleHits(nx, ent.z, r)) ent.x = nx;
  if (!circleHits(ent.x, nz, r)) ent.z = nz;
}

function nearestVehicle(maxDist = 3.4) {
  let best = null;
  let bestD = maxDist;
  for (const v of vehicles) {
    const d = Math.hypot(v.x - player.x, v.z - player.z);
    if (d < bestD) {
      best = v;
      bestD = d;
    }
  }
  return best;
}

function nearestNpc(maxDist = 2.3) {
  let best = null;
  let bestD = maxDist;
  for (const n of npcs) {
    const d = Math.hypot(n.x - player.x, n.z - player.z);
    if (d < bestD) {
      best = n;
      bestD = d;
    }
  }
  return best;
}

function setHint(text) {
  ui.hint.textContent = text || "";
}

function updateHud() {
  ui.healthFill.style.width = `${player.health}%`;
  ui.staminaFill.style.width = `${player.stamina}%`;
  ui.teaCount.textContent = String(teaCollected);
  if (player.vehicle) {
    ui.speedBox.classList.remove("hidden");
    ui.speedVal.textContent = String(Math.round(Math.abs(player.vehicle.speed) * 3.6));
    ui.btnHonk.classList.remove("hidden");
    ui.btnJump.classList.add("hidden");
    ui.btnPush.classList.add("hidden");
  } else {
    ui.speedBox.classList.add("hidden");
    ui.btnHonk.classList.add("hidden");
    ui.btnJump.classList.remove("hidden");
    ui.btnPush.classList.remove("hidden");
  }
}

function showScreen(name) {
  ui.start.classList.toggle("hidden", name !== "start");
  ui.help.classList.toggle("hidden", name !== "help");
  ui.pause.classList.toggle("hidden", name !== "pause");
  ui.win.classList.toggle("hidden", name !== "win");
  const playing = name === "play";
  ui.hud.classList.toggle("hidden", !playing);
  ui.touch.classList.toggle("hidden", !(playing && isTouch));
}

function captureProgress() {
  return {
    x: player.x,
    y: player.y,
    z: player.z,
    heading: player.heading,
    teaCount: teaCollected,
    teaIds: teas.filter((t) => t.taken).map((t) => t.id),
    inVehicle: Boolean(player.vehicle),
    vehicleKind: player.vehicle ? player.vehicle.kind : null,
  };
}

function applySave(saved) {
  if (!saved) return;
  const x = Number(saved.x);
  const z = Number(saved.z);
  const y = Number(saved.y) || 0;
  if (!Number.isFinite(x) || !Number.isFinite(z)) return;
  player.vehicle = null;
  player.mesh.visible = true;
  player.x = Math.max(-87, Math.min(24.7, x));
  player.z = Math.max(-87, Math.min(87, z));
  player.y = Math.max(0, y);
  player.heading = Number.isFinite(Number(saved.heading)) ? Number(saved.heading) : Math.PI;
  cam.yaw = player.heading;
  const ids = Array.isArray(saved.tea_ids) ? saved.tea_ids.map(Number) : [];
  teaCollected = 0;
  teas.forEach((t) => {
    const taken = ids.length ? ids.includes(t.id) : t.id < Number(saved.tea_count || 0);
    t.taken = taken;
    t.mesh.visible = !taken;
    if (taken) teaCollected += 1;
  });
  won = teaCollected >= 5;
  const kind = saved.vehicle_kind;
  if (saved.in_vehicle && (kind === "sedan" || kind === "raksha" || kind === "pickup")) {
    const vehicle = vehicles.find((item) => item.kind === kind);
    if (vehicle && !circleHits(player.x, player.z, vehicle.radius)) {
      vehicle.x = player.x;
      vehicle.z = player.z;
      vehicle.heading = player.heading;
      vehicle.speed = 0;
      vehicle.mesh.position.set(vehicle.x, 0, vehicle.z);
      vehicle.mesh.rotation.y = vehicle.heading;
      player.vehicle = vehicle;
      player.mesh.visible = false;
    }
  }
  player.mesh.position.set(player.x, player.y, player.z);
  player.mesh.rotation.y = player.heading;
}

async function saveProgress(force = false) {
  const account = getAccountState();
  if (!account.signedIn) return { ok: false, reason: "guest" };
  const now = performance.now();
  if (!force && now - lastSaveAt < 4000) return { ok: false, reason: "wait" };
  lastSaveAt = now;
  return writeSave(captureProgress());
}

function startGame(reset = false) {
  ensureAudio();
  if (reset) {
    resetWorld();
    pendingSave = null;
  } else if (getAccountState().signedIn && pendingSave) {
    applySave(pendingSave);
    pendingSave = null;
  }
  mode = "play";
  showScreen("play");
  clock.getDelta();
  if (!isTouch) canvas.requestPointerLock?.();
  saveProgress(true);
}

function pauseGame() {
  if (mode !== "play") return;
  mode = "pause";
  showScreen("pause");
  document.exitPointerLock?.();
  const account = getAccountState();
  ui.pauseAccount.textContent = account.signedIn
    ? `الحساب: ${account.email}`
    : "تلعب كضيف. سجّل الدخول من الشاشة الأولى عشان تحفظ التقدم.";
  ui.btnSaveNow.classList.toggle("hidden", !account.signedIn);
  saveProgress(true);
}

function resumeGame() {
  mode = "play";
  showScreen("play");
  if (!isTouch) canvas.requestPointerLock?.();
}

function resetWorld() {
  player.x = 14.6; player.z = 0; player.y = 0; player.vy = 0;
  player.health = 100; player.stamina = 100; player.vehicle = null;
  player.mesh.visible = true;
  teaCollected = 0; won = false;
  teas.forEach((t) => { t.taken = false; t.mesh.visible = true; });
  vehicles.forEach((v) => {
    v.x = v.home.x; v.z = v.home.z; v.heading = v.home.heading; v.speed = 0;
    v.mesh.position.set(v.x, 0, v.z);
    v.mesh.rotation.y = v.heading;
  });
}

function tryUse() {
  if (player.vehicle) {
    const v = player.vehicle;
    const side = v.heading + Math.PI / 2;
    player.x = v.x + Math.sin(side) * 2.3;
    player.z = v.z + Math.cos(side) * 2.3;
    if (circleHits(player.x, player.z, 0.45)) {
      player.x = v.x - Math.sin(side) * 2.3;
      player.z = v.z - Math.cos(side) * 2.3;
    }
    player.vehicle = null;
    player.mesh.visible = true;
    v.speed = 0;
    beep(320, 0.08, "triangle");
    return;
  }
  const v = nearestVehicle();
  if (v) {
    player.vehicle = v;
    player.mesh.visible = false;
    v.speed = 0;
    beep(420, 0.1, "triangle");
    return;
  }
  const n = nearestNpc(2.6);
  if (n) {
    const talk = {
      jalabiya: "الزول: مرحب، السوق هناك جنب المظلات.",
      tobe: "الأخت: الكورنيش هادي العصر، امشي على مهلك.",
      casual: "الزول: الركشة واقفة جنب النيل.",
    };
    setHint(talk[n.mesh.userData.kind] || talk.casual);
  }
}

function tryPush() {
  if (player.vehicle || mode !== "play") return;
  beep(180, 0.07, "sawtooth", 0.03);
  const reachX = player.x + Math.sin(player.heading) * 1.4;
  const reachZ = player.z + Math.cos(player.heading) * 1.4;
  for (const n of npcs) {
    if (Math.hypot(n.x - reachX, n.z - reachZ) < 1.3) {
      n.vx += Math.sin(player.heading) * 7;
      n.vz += Math.cos(player.heading) * 7;
      n.down = 1.1;
    }
  }
}

function tryHonk() {
  if (!player.vehicle) return;
  beep(520, 0.18, "square", 0.05);
  setTimeout(() => beep(390, 0.16, "square", 0.04), 90);
}

function tryJump() {
  if (player.vehicle || !player.onGround) return;
  player.vy = 6.4;
  player.onGround = false;
}

function inputAxes() {
  let x = 0;
  let y = 0;
  if (keys.has("KeyA") || keys.has("ArrowLeft")) x -= 1;
  if (keys.has("KeyD") || keys.has("ArrowRight")) x += 1;
  if (keys.has("KeyW") || keys.has("ArrowUp")) y += 1;
  if (keys.has("KeyS") || keys.has("ArrowDown")) y -= 1;
  x += stick.x;
  y += -stick.y;
  const mag = Math.hypot(x, y);
  if (mag > 1) { x /= mag; y /= mag; }
  return { x, y, mag: Math.min(1, mag) };
}

function hitTraffic(x, z, r) {
  return traffic.some((t) => Math.hypot(t.x - x, t.z - z) < r + 1.6);
}

function updatePlayer(dt) {
  const axes = inputAxes();
  const wantRun = keys.has("ShiftLeft") || keys.has("ShiftRight") || touchButtons.run || axes.mag > 0.92;

  if (player.vehicle) {
    const v = player.vehicle;
    const throttle = axes.y;
    const steer = axes.x;
    if (throttle > 0) v.speed += v.accel * (wantRun ? 1.25 : 1) * throttle * dt;
    else if (throttle < 0) {
      if (v.speed > 0.4) v.speed -= v.accel * 1.6 * dt;
      else v.speed += v.accel * 0.55 * throttle * dt;
    } else v.speed *= Math.pow(0.18, dt);
    v.speed = Math.max(-7, Math.min(v.maxSpeed, v.speed));
    if (Math.abs(v.speed) > 0.3) v.heading -= steer * v.turn * dt * Math.sign(v.speed || 1);
    const steps = 3;
    for (let i = 0; i < steps; i++) {
      const nx = v.x + Math.sin(v.heading) * v.speed * dt / steps;
      const nz = v.z + Math.cos(v.heading) * v.speed * dt / steps;
      if (!circleHits(nx, nz, v.radius) && !hitTraffic(nx, nz, v.radius)) {
        v.x = nx; v.z = nz;
      } else {
        v.speed *= -0.18;
        beep(90, 0.06, "square", 0.03);
        break;
      }
    }
    v.mesh.position.set(v.x, 0, v.z);
    v.mesh.rotation.y = v.heading;
    spinWheels(v.mesh, v.speed, dt);
    player.x = v.x; player.z = v.z;
    player.heading = v.heading;
    for (const n of npcs) {
      if (Math.hypot(n.x - v.x, n.z - v.z) < v.radius + 0.6 && Math.abs(v.speed) > 3) {
        n.vx += Math.sin(v.heading) * 6;
        n.vz += Math.cos(v.heading) * 6;
        n.down = 1.2;
        player.health = Math.max(20, player.health - 4);
      }
    }
    setHint(`راكب ${v.name} — E للنزول، H للزمارة`);
    return;
  }

  const camForwardX = Math.sin(cam.yaw);
  const camForwardZ = Math.cos(cam.yaw);
  const camRightX = Math.sin(cam.yaw + Math.PI / 2);
  const camRightZ = Math.cos(cam.yaw + Math.PI / 2);
  let mx = camRightX * axes.x + camForwardX * axes.y;
  let mz = camRightZ * axes.x + camForwardZ * axes.y;
  const mlen = Math.hypot(mx, mz);
  if (mlen > 0.001) {
    mx /= mlen; mz /= mlen;
    player.heading = Math.atan2(mx, mz);
  }

  let speed = 4.2;
  if (wantRun && player.stamina > 1 && mlen > 0.1) {
    speed = 7.4;
    player.stamina = Math.max(0, player.stamina - 22 * dt);
  } else {
    player.stamina = Math.min(100, player.stamina + 16 * dt);
  }

  const nx = player.x + mx * speed * (mlen ? 1 : 0) * dt;
  const nz = player.z + mz * speed * (mlen ? 1 : 0) * dt;
  resolveMove(player, nx, nz, 0.45);

  player.vy -= 18 * dt;
  player.y += player.vy * dt;
  if (player.y <= 0) {
    player.y = 0;
    player.vy = 0;
    player.onGround = true;
  }

  if (player.x > 25.1) {
    player.x = 24.7;
    setHint("النيل عميق هنا، امشِ على الكورنيش.");
  }

  player.walk += dt * (mlen ? speed : 0);
  animatePerson(player.mesh, player.walk, mlen > 0.05);
  player.mesh.position.set(player.x, player.y, player.z);
  player.mesh.rotation.y = player.heading;

  teas.forEach((t) => {
    if (!t.taken && Math.hypot(t.mesh.position.x - player.x, t.mesh.position.z - player.z) < 1.3) {
      t.taken = true;
      t.mesh.visible = false;
      teaCollected += 1;
      beep(660, 0.12, "triangle", 0.05);
      if (teaCollected >= 5 && !won) {
        won = true;
        mode = "win";
        showScreen("win");
        document.exitPointerLock?.();
      }
    } else if (!t.taken) {
      t.mesh.position.y = 0.95 + Math.sin(clock.elapsedTime * 3 + t.id) * 0.08;
      t.mesh.rotation.y += dt;
    }
  });

  const v = nearestVehicle();
  const n = nearestNpc(2.6);
  if (v) setHint(`E عشان تركب ${v.name}`);
  else if (n) setHint("E للكلام، والدفشة زر الفأرة أو J");
  else setHint("لفّ الحي، واجمع أكواب الشاي");
}

function updateNpcs(dt) {
  for (const n of npcs) {
    let moving = false;
    if (n.down > 0) {
      n.down -= dt;
      n.x += n.vx * dt;
      n.z += n.vz * dt;
      n.vx *= 0.9;
      n.vz *= 0.9;
      n.mesh.rotation.z = Math.min(1.15, n.mesh.rotation.z + dt * 4);
    } else {
      n.mesh.rotation.z *= 0.82;
      const goal = n.path[n.target];
      const dx = goal.x - n.x;
      const dz = goal.z - n.z;
      const dist = Math.hypot(dx, dz);
      if (dist < 0.45) {
        n.target = (n.target + n.dir + n.path.length) % n.path.length;
      } else {
        n.heading = Math.atan2(dx, dz);
        const nx = n.x + Math.sin(n.heading) * n.speed * dt;
        const nz = n.z + Math.cos(n.heading) * n.speed * dt;
        if (!circleHits(nx, nz, 0.38)) {
          n.x = nx; n.z = nz; moving = true;
        } else {
          n.target = (n.target + n.dir + n.path.length) % n.path.length;
        }
      }
      n.walk += dt * (moving ? n.speed : 0.2);
      const d = Math.hypot(n.x - player.x, n.z - player.z);
      if (!player.vehicle && d < 0.85) player.health = Math.max(25, player.health - 5 * dt);
    }
    animatePerson(n.mesh, n.walk, moving);
    n.mesh.position.set(n.x, 0, n.z);
    n.mesh.rotation.y = n.heading;
  }
  player.health = Math.min(100, player.health + 4 * dt);
}

function cameraBlocked(x, y, z) {
  return circleHits(x, z, 0.4) && y < 8;
}

function updateCamera(dt) {
  cam.yaw -= pointer.dx * 0.0024;
  cam.pitch -= pointer.dy * 0.002;
  pointer.lookAge += dt;
  if (pointer.dx || pointer.dy) pointer.lookAge = 0;
  pointer.dx = 0;
  pointer.dy = 0;
  cam.pitch = Math.max(0.1, Math.min(1.05, cam.pitch));

  if (player.vehicle && pointer.lookAge > 1.1) {
    const want = player.vehicle.heading;
    let diff = want - cam.yaw;
    while (diff > Math.PI) diff -= Math.PI * 2;
    while (diff < -Math.PI) diff += Math.PI * 2;
    cam.yaw += diff * Math.min(1, dt * 2.2);
  }

  const dist = player.vehicle ? 8.1 : cam.dist;
  const targetY = player.vehicle ? 1.18 : 1.12 + player.y;
  let useDist = dist;
  for (let i = 0; i < 6; i++) {
    const tx = player.x - Math.sin(cam.yaw) * Math.cos(cam.pitch) * useDist;
    const tz = player.z - Math.cos(cam.yaw) * Math.cos(cam.pitch) * useDist;
    if (!cameraBlocked(tx, targetY, tz)) break;
    useDist *= 0.78;
  }
  const cx = player.x - Math.sin(cam.yaw) * Math.cos(cam.pitch) * useDist;
  const cz = player.z - Math.cos(cam.yaw) * Math.cos(cam.pitch) * useDist;
  const cy = targetY + Math.sin(cam.pitch) * useDist;
  const follow = 1 - Math.exp(-dt * 7.5);
  camPos.lerp(new THREE.Vector3(cx, cy, cz), follow);
  camera.position.copy(camPos);
  camera.lookAt(player.x, targetY, player.z);
  const speed = player.vehicle ? Math.abs(player.vehicle.speed) : 0;
  camera.fov = 58 + Math.min(8, speed * 0.28);
  camera.updateProjectionMatrix();
}

function tick() {
  requestAnimationFrame(tick);
  const dt = Math.min(0.033, clock.getDelta());
  updateWater(water, waterMap, clock.elapsedTime, dt);
  updateTraffic(traffic, dt);
  if (mode === "play") {
    updatePlayer(dt);
    updateNpcs(dt);
    updateCamera(dt);
    updateHud();
    saveTimer += dt;
    if (saveTimer > 8) {
      saveTimer = 0;
      saveProgress(false);
    }
    if (touchButtons.jump) { tryJump(); touchButtons.jump = false; }
    if (touchButtons.use) { tryUse(); touchButtons.use = false; }
    if (touchButtons.push) { tryPush(); touchButtons.push = false; }
    if (touchButtons.honk) { tryHonk(); touchButtons.honk = false; }
  } else {
    updateNpcs(dt);
    camera.position.set(8, 6.2, 14);
    camera.lookAt(22, 1.1, -2);
  }
  renderer.render(scene, camera);
}

function renderAccount(account) {
  ui.accountStatus.textContent = account.status;
  ui.btnSignOut.classList.toggle("hidden", !account.signedIn);
  ui.btnStartSaved.classList.toggle("hidden", !(account.signedIn && account.save));
  ui.btnSignIn.classList.toggle("hidden", account.signedIn);
  ui.btnSignUp.classList.toggle("hidden", account.signedIn);
  ui.btnStart.textContent = account.signedIn ? "ابدأ اللعب" : "العب كضيف";
  if (account.signedIn && account.save) pendingSave = account.save;
  if (!account.signedIn) pendingSave = null;
}

function accountFields() {
  return {
    email: ui.accountEmail.value.trim(),
    password: ui.accountPassword.value,
  };
}

function bindUi() {
  document.getElementById("btnStart").onclick = () => startGame(false);
  document.getElementById("btnHelpStart").onclick = () => { helpFrom = "start"; mode = "help"; showScreen("help"); };
  document.getElementById("btnHelpClose").onclick = () => {
    if (helpFrom === "pause") { mode = "pause"; showScreen("pause"); }
    else { mode = "start"; showScreen("start"); }
  };
  document.getElementById("btnResume").onclick = resumeGame;
  document.getElementById("btnHelpPause").onclick = () => { helpFrom = "pause"; mode = "help"; showScreen("help"); };
  document.getElementById("btnRestart").onclick = () => startGame(true);
  document.getElementById("btnWinClose").onclick = resumeGame;
  ui.pauseBtn.onclick = pauseGame;
  ui.btnSignIn.onclick = async () => {
    const { email, password } = accountFields();
    await signIn(email, password);
  };
  ui.btnSignUp.onclick = async () => {
    const { email, password } = accountFields();
    await signUp(email, password);
  };
  ui.btnSignOut.onclick = async () => {
    await signOut();
    pendingSave = null;
  };
  ui.btnStartSaved.onclick = () => {
    pendingSave = getAccountState().save;
    startGame(false);
  };
  ui.btnSaveNow.onclick = () => { saveProgress(true); };
  document.getElementById("accountForm").addEventListener("submit", (e) => e.preventDefault());
  onAccountChange(renderAccount);
}

function bindInput() {
  addEventListener("keydown", (e) => {
    keys.add(e.code);
    if (e.code === "Escape") {
      if (mode === "play") pauseGame();
      else if (mode === "pause") resumeGame();
    }
    if (mode !== "play") return;
    if (e.code === "KeyE") tryUse();
    if (e.code === "KeyJ") tryPush();
    if (e.code === "KeyH") tryHonk();
    if (e.code === "Space") { e.preventDefault(); tryJump(); }
  });
  addEventListener("keyup", (e) => keys.delete(e.code));
  canvas.addEventListener("mousedown", (e) => {
    if (mode !== "play") return;
    if (!isTouch && !pointer.locked) canvas.requestPointerLock?.();
    if (e.button === 0) tryPush();
  });
  document.addEventListener("pointerlockchange", () => {
    pointer.locked = document.pointerLockElement === canvas;
  });
  addEventListener("mousemove", (e) => {
    if (pointer.locked) {
      pointer.dx += e.movementX;
      pointer.dy += e.movementY;
    }
  });
  canvas.addEventListener("touchstart", (e) => {
    if (mode !== "play") return;
    const t = [...e.changedTouches].find((p) => p.clientX < innerWidth * 0.55);
    if (!t) return;
    pointer.dragging = true;
    pointer.lastX = t.clientX;
    pointer.lastY = t.clientY;
  }, { passive: true });
  canvas.addEventListener("touchmove", (e) => {
    if (!pointer.dragging) return;
    const t = e.changedTouches[0];
    pointer.dx += t.clientX - pointer.lastX;
    pointer.dy += t.clientY - pointer.lastY;
    pointer.lastX = t.clientX;
    pointer.lastY = t.clientY;
  }, { passive: true });
  canvas.addEventListener("touchend", () => { pointer.dragging = false; });

  const setStick = (clientX, clientY) => {
    const rect = ui.stickZone.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    let dx = (clientX - cx) / 52;
    let dy = (clientY - cy) / 52;
    const m = Math.hypot(dx, dy);
    if (m > 1) { dx /= m; dy /= m; }
    stick.x = dx; stick.y = dy;
    ui.stickKnob.style.left = `${37 + dx * 34}px`;
    ui.stickKnob.style.top = `${37 + dy * 34}px`;
  };
  ui.stickZone.addEventListener("pointerdown", (e) => {
    stick.active = true; stick.id = e.pointerId;
    ui.stickZone.setPointerCapture(e.pointerId);
    setStick(e.clientX, e.clientY);
  });
  ui.stickZone.addEventListener("pointermove", (e) => {
    if (stick.active && e.pointerId === stick.id) setStick(e.clientX, e.clientY);
  });
  const endStick = () => {
    stick.active = false; stick.x = 0; stick.y = 0;
    ui.stickKnob.style.left = "37px";
    ui.stickKnob.style.top = "37px";
  };
  ui.stickZone.addEventListener("pointerup", endStick);
  ui.stickZone.addEventListener("pointercancel", endStick);

  const hold = (el, key) => {
    el.addEventListener("pointerdown", (e) => { e.preventDefault(); touchButtons[key] = true; if (key === "run") keys.add("ShiftLeft"); });
    el.addEventListener("pointerup", () => { if (key === "run") keys.delete("ShiftLeft"); });
  };
  hold(ui.btnJump, "jump");
  hold(ui.btnRun, "run");
  hold(ui.btnUse, "use");
  hold(ui.btnPush, "push");
  hold(ui.btnHonk, "honk");
}

addEventListener("resize", () => {
  camera.aspect = innerWidth / innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(innerWidth, innerHeight);
});

player.mesh.position.set(player.x, 0, player.z);
bindUi();
bindInput();
showScreen("start");
tick();
initAccounts();
addEventListener("pagehide", () => { saveProgress(true); });

window.__NILE_GAME__ = {
  start: () => startGame(true),
  pause: pauseGame,
  resume: resumeGame,
  getState: () => ({
    mode,
    x: player.x,
    z: player.z,
    y: player.y,
    health: player.health,
    stamina: player.stamina,
    vehicle: player.vehicle ? player.vehicle.kind : null,
    speed: player.vehicle ? player.vehicle.speed : 0,
    tea: teaCollected,
    heading: player.heading,
    inVehicle: Boolean(player.vehicle),
    signedIn: getAccountState().signedIn,
    accountConfigured: getAccountState().configured,
    title: document.title,
    startVisible: !ui.start.classList.contains("hidden"),
    arabic: document.documentElement.lang === "ar",
    pedestrians: npcs.length,
    pedestrianKinds: [...new Set(npcs.map((n) => n.mesh.userData.kind))],
    vehicles: vehicles.map((v) => v.kind),
    traffic: traffic.length,
    samplePed: npcs[0] ? { x: npcs[0].x, z: npcs[0].z } : null,
  }),
  holdKey: (code, down) => { if (down) keys.add(code); else keys.delete(code); },
  use: tryUse,
  honk: tryHonk,
  push: tryPush,
  jump: tryJump,
  teleportNearVehicle: (kind = "sedan") => {
    const v = vehicles.find((item) => item.kind === kind) || vehicles[0];
    player.x = v.x + 1.7;
    player.z = v.z;
  },
  saveNow: () => saveProgress(true),
  place: (x, z, heading) => {
    player.vehicle = null;
    player.mesh.visible = true;
    player.x = x;
    player.z = z;
    if (heading != null) {
      player.heading = heading;
      cam.yaw = heading;
    }
    player.mesh.position.set(player.x, player.y, player.z);
    player.mesh.rotation.y = player.heading;
  },
};
