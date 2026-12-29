import * as THREE from "three";

export function canvasTexture(draw, size = 256, repeat = 1) {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = size;
  draw(canvas.getContext("2d"), size);
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeat, repeat);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}

function noise(ctx, size, alpha = 0.08) {
  const img = ctx.getImageData(0, 0, size, size);
  for (let i = 0; i < img.data.length; i += 4) {
    const n = (Math.random() - 0.5) * 255 * alpha;
    img.data[i] = Math.max(0, Math.min(255, img.data[i] + n));
    img.data[i + 1] = Math.max(0, Math.min(255, img.data[i + 1] + n));
    img.data[i + 2] = Math.max(0, Math.min(255, img.data[i + 2] + n));
  }
  ctx.putImageData(img, 0, 0);
}

export function makeAsphalt() {
  return canvasTexture((ctx, s) => {
    ctx.fillStyle = "#3d3a36";
    ctx.fillRect(0, 0, s, s);
    noise(ctx, s, 0.18);
    ctx.strokeStyle = "rgba(20,18,16,0.35)";
    for (let i = 0; i < 18; i++) {
      ctx.beginPath();
      ctx.moveTo(Math.random() * s, Math.random() * s);
      ctx.lineTo(Math.random() * s, Math.random() * s);
      ctx.stroke();
    }
    ctx.fillStyle = "rgba(210,190,140,0.08)";
    for (let i = 0; i < 40; i++) ctx.fillRect(Math.random() * s, Math.random() * s, 8, 2);
  }, 256, 8);
}

export function makeSidewalk() {
  return canvasTexture((ctx, s) => {
    ctx.fillStyle = "#cbb892";
    ctx.fillRect(0, 0, s, s);
    ctx.strokeStyle = "rgba(90,70,45,0.28)";
    for (let y = 0; y < s; y += 32) {
      for (let x = 0; x < s; x += 32) ctx.strokeRect(x + 1, y + 1, 30, 30);
    }
    noise(ctx, s, 0.1);
  }, 256, 6);
}

export function makeSand() {
  return canvasTexture((ctx, s) => {
    ctx.fillStyle = "#c9a56a";
    ctx.fillRect(0, 0, s, s);
    noise(ctx, s, 0.16);
    ctx.fillStyle = "rgba(160,120,70,0.12)";
    for (let i = 0; i < 30; i++) {
      ctx.beginPath();
      ctx.ellipse(Math.random() * s, Math.random() * s, 18, 6, Math.random(), 0, Math.PI * 2);
      ctx.fill();
    }
  }, 256, 18);
}

export function makePlaster(base) {
  return canvasTexture((ctx, s) => {
    ctx.fillStyle = base;
    ctx.fillRect(0, 0, s, s);
    noise(ctx, s, 0.12);
    ctx.fillStyle = "rgba(90,60,30,0.08)";
    ctx.fillRect(0, s * 0.78, s, s * 0.22);
    ctx.strokeStyle = "rgba(70,50,30,0.12)";
    for (let i = 0; i < 8; i++) {
      ctx.beginPath();
      ctx.moveTo(0, 20 + i * 28);
      ctx.lineTo(s, 24 + i * 28);
      ctx.stroke();
    }
  }, 256, 2);
}

export function makeFacade(wall, glass = "#6f93a4") {
  return canvasTexture((ctx, s) => {
    ctx.fillStyle = wall;
    ctx.fillRect(0, 0, s, s);
    noise(ctx, s, 0.08);
    const cols = 4;
    const rows = 5;
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const x = 18 + c * 58;
        const y = 16 + r * 46;
        ctx.fillStyle = "#5a4634";
        ctx.fillRect(x - 3, y - 3, 34, 30);
        ctx.fillStyle = glass;
        ctx.fillRect(x, y, 28, 24);
        ctx.fillStyle = "rgba(255,255,255,0.18)";
        ctx.fillRect(x, y, 12, 24);
        if ((r + c) % 3 === 0) {
          ctx.fillStyle = "#8a8f86";
          ctx.fillRect(x + 30, y + 8, 10, 8);
        }
      }
    }
  }, 256, 1);
}

export function makeWater() {
  return canvasTexture((ctx, s) => {
    const g = ctx.createLinearGradient(0, 0, s, s);
    g.addColorStop(0, "#1d5d78");
    g.addColorStop(0.5, "#2d7d96");
    g.addColorStop(1, "#1a4f68");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, s, s);
    ctx.strokeStyle = "rgba(230,245,255,0.22)";
    for (let i = 0; i < 28; i++) {
      ctx.beginPath();
      const y = i * 10;
      ctx.moveTo(0, y);
      ctx.bezierCurveTo(40, y + 8, 90, y - 8, s, y + 3);
      ctx.stroke();
    }
    noise(ctx, s, 0.06);
  }, 512, 6);
}

export function makeCloth(color) {
  return canvasTexture((ctx, s) => {
    ctx.fillStyle = color;
    ctx.fillRect(0, 0, s, s);
    ctx.strokeStyle = "rgba(255,255,255,0.12)";
    for (let i = 0; i < s; i += 6) {
      ctx.beginPath();
      ctx.moveTo(i, 0);
      ctx.lineTo(i + 10, s);
      ctx.stroke();
    }
    noise(ctx, s, 0.08);
  }, 128, 2);
}

export function makeSky() {
  const canvas = document.createElement("canvas");
  canvas.width = 16;
  canvas.height = 256;
  const ctx = canvas.getContext("2d");
  const g = ctx.createLinearGradient(0, 0, 0, 256);
  g.addColorStop(0, "#4f8fbe");
  g.addColorStop(0.42, "#9ec4dc");
  g.addColorStop(0.7, "#e7c99a");
  g.addColorStop(1, "#d7b07a");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 16, 256);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}
