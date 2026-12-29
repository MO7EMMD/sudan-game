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
    ctx.fillStyle = "#3a3c3e";
    ctx.fillRect(0, 0, s, s);
    noise(ctx, s, 0.14);
    for (let i = 0; i < 900; i++) {
      const g = 40 + Math.floor(Math.random() * 50);
      ctx.fillStyle = `rgba(${g},${g + 2},${g + 4},${0.18 + Math.random() * 0.25})`;
      ctx.fillRect(Math.random() * s, Math.random() * s, 1 + Math.random() * 2, 1 + Math.random() * 2);
    }
    ctx.strokeStyle = "rgba(18,18,18,0.22)";
    ctx.lineWidth = 1;
    for (let i = 0; i < 7; i++) {
      ctx.beginPath();
      let x = Math.random() * s;
      let y = Math.random() * s;
      ctx.moveTo(x, y);
      for (let k = 0; k < 4; k++) {
        x += (Math.random() - 0.5) * 28;
        y += (Math.random() - 0.5) * 28;
        ctx.lineTo(x, y);
      }
      ctx.stroke();
    }
  }, 256, 1);
}

export function makeSidewalk() {
  return canvasTexture((ctx, s) => {
    ctx.fillStyle = "#b7a07a";
    ctx.fillRect(0, 0, s, s);
    const tile = 64;
    for (let y = 0; y < s; y += tile) {
      for (let x = 0; x < s; x += tile) {
        const shade = 168 + Math.floor(Math.random() * 22);
        ctx.fillStyle = `rgb(${shade + 18},${shade},${shade - 28})`;
        ctx.fillRect(x + 2, y + 2, tile - 4, tile - 4);
        ctx.fillStyle = "rgba(255,255,255,0.06)";
        ctx.fillRect(x + 2, y + 2, tile - 4, 8);
      }
    }
    noise(ctx, s, 0.08);
  }, 256, 1);
}

export function makeSand() {
  return canvasTexture((ctx, s) => {
    ctx.fillStyle = "#c6a36a";
    ctx.fillRect(0, 0, s, s);
    noise(ctx, s, 0.18);
    for (let i = 0; i < 500; i++) {
      const shade = 150 + Math.floor(Math.random() * 40);
      ctx.fillStyle = `rgba(${shade},${shade - 28},${shade - 62},0.22)`;
      ctx.fillRect(Math.random() * s, Math.random() * s, 2, 2);
    }
  }, 256, 1);
}

export function makePlaster(base) {
  return canvasTexture((ctx, s) => {
    ctx.fillStyle = base;
    ctx.fillRect(0, 0, s, s);
    noise(ctx, s, 0.1);
    ctx.fillStyle = "rgba(90,60,30,0.1)";
    ctx.fillRect(0, s * 0.82, s, s * 0.18);
  }, 256, 1);
}

export function makeFacade(wall, glass = "#6f93a4") {
  return canvasTexture((ctx, s) => {
    ctx.fillStyle = wall;
    ctx.fillRect(0, 0, s, s);
    noise(ctx, s, 0.07);
    ctx.fillStyle = "rgba(90,58,36,0.16)";
    ctx.fillRect(0, s - 28, s, 28);
    const cols = 4;
    const rows = 5;
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const x = 16 + c * 60;
        const y = 14 + r * 46;
        ctx.fillStyle = "#4e3b2c";
        ctx.fillRect(x - 4, y - 4, 38, 34);
        ctx.fillStyle = glass;
        ctx.fillRect(x, y, 30, 26);
        ctx.fillStyle = "rgba(255,255,255,0.2)";
        ctx.fillRect(x, y, 11, 26);
        ctx.strokeStyle = "rgba(40,28,18,0.45)";
        ctx.strokeRect(x, y, 30, 26);
        if ((r + c) % 3 === 0) {
          ctx.fillStyle = "#cfc8ba";
          ctx.fillRect(x + 32, y + 10, 12, 9);
          ctx.fillStyle = "#8d877c";
          ctx.fillRect(x + 34, y + 12, 8, 5);
        }
      }
    }
  }, 256, 1);
}

export function makeBank() {
  return canvasTexture((ctx, s) => {
    ctx.fillStyle = "#a67c4e";
    ctx.fillRect(0, 0, s, s);
    noise(ctx, s, 0.2);
    for (let i = 0; i < 80; i++) {
      const shade = 110 + Math.floor(Math.random() * 55);
      ctx.fillStyle = `rgba(${shade}, ${shade - 30}, ${shade - 58}, 0.32)`;
      ctx.beginPath();
      ctx.arc(Math.random() * s, Math.random() * s, 1.4 + Math.random() * 4.2, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = "rgba(62,84,46,0.14)";
    for (let i = 0; i < 14; i++) {
      ctx.beginPath();
      ctx.ellipse(Math.random() * s, Math.random() * s, 10 + Math.random() * 12, 5 + Math.random() * 6, Math.random(), 0, Math.PI * 2);
      ctx.fill();
    }
  }, 256, 1);
}

export function makeWater() {
  return canvasTexture((ctx, s) => {
    const g = ctx.createLinearGradient(0, 0, 0, s);
    g.addColorStop(0, "#1a6280");
    g.addColorStop(0.45, "#2a86a0");
    g.addColorStop(1, "#174e68");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, s, s);
    ctx.strokeStyle = "rgba(236,248,255,0.28)";
    ctx.lineWidth = 2;
    for (let i = 0; i < 36; i++) {
      ctx.beginPath();
      const y = i * 14 + Math.random() * 4;
      ctx.moveTo(0, y);
      ctx.bezierCurveTo(s * 0.25, y + 10, s * 0.7, y - 10, s, y + 4);
      ctx.stroke();
    }
    ctx.fillStyle = "rgba(255,255,255,0.08)";
    for (let i = 0; i < 40; i++) {
      ctx.beginPath();
      ctx.ellipse(Math.random() * s, Math.random() * s, 18, 3, 0.2, 0, Math.PI * 2);
      ctx.fill();
    }
    noise(ctx, s, 0.05);
  }, 512, 1);
}

export function makeCloth(color) {
  return canvasTexture((ctx, s) => {
    ctx.fillStyle = color;
    ctx.fillRect(0, 0, s, s);
    ctx.strokeStyle = "rgba(255,255,255,0.1)";
    for (let i = 0; i < s; i += 5) {
      ctx.beginPath();
      ctx.moveTo(i, 0);
      ctx.lineTo(i + 8, s);
      ctx.stroke();
    }
    noise(ctx, s, 0.07);
  }, 128, 2);
}

export function makeSky() {
  const canvas = document.createElement("canvas");
  canvas.width = 16;
  canvas.height = 256;
  const ctx = canvas.getContext("2d");
  const g = ctx.createLinearGradient(0, 0, 0, 256);
  g.addColorStop(0, "#3f84b8");
  g.addColorStop(0.38, "#8eb9d6");
  g.addColorStop(0.68, "#e4c89a");
  g.addColorStop(1, "#d2ae78");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 16, 256);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}
