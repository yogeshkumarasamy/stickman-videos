import * as THREE from "three";

function canvas(size: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const c = document.createElement("canvas");
  c.width = size;
  c.height = size;
  const ctx = c.getContext("2d");
  if (!ctx) throw new Error("2D canvas unavailable");
  return [c, ctx];
}

export function makeWoodTexture(): THREE.CanvasTexture {
  const [c, ctx] = canvas(512);
  ctx.fillStyle = "#6b4326";
  ctx.fillRect(0, 0, 512, 512);
  for (let y = 0; y < 512; y += 1) {
    const shade = 90 + Math.sin(y * 0.08) * 12 + Math.sin(y * 0.31) * 6;
    ctx.fillStyle = `rgb(${shade + 28}, ${shade - 8}, ${shade - 36})`;
    ctx.fillRect(0, y, 512, 1);
  }
  ctx.strokeStyle = "rgba(40, 22, 10, 0.28)";
  ctx.lineWidth = 2;
  for (let x = 0; x < 512; x += 64) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, 512);
    ctx.stroke();
  }
  for (let i = 0; i < 80; i += 1) {
    ctx.strokeStyle = `rgba(30, 16, 8, ${0.05 + (i % 5) * 0.02})`;
    ctx.beginPath();
    const y = (i * 47) % 512;
    ctx.moveTo(0, y);
    ctx.bezierCurveTo(160, y + 8, 320, y - 6, 512, y + 3);
    ctx.stroke();
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(8, 8);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}

export function makeShojiTexture(): THREE.CanvasTexture {
  const [c, ctx] = canvas(512);
  ctx.fillStyle = "#f3d7a4";
  ctx.fillRect(0, 0, 512, 512);
  const grd = ctx.createRadialGradient(256, 220, 40, 256, 256, 300);
  grd.addColorStop(0, "rgba(255, 236, 190, 0.95)");
  grd.addColorStop(1, "rgba(214, 150, 78, 0.9)");
  ctx.fillStyle = grd;
  ctx.fillRect(0, 0, 512, 512);
  ctx.strokeStyle = "#5a3418";
  ctx.lineWidth = 10;
  ctx.strokeRect(8, 8, 496, 496);
  ctx.lineWidth = 6;
  for (let i = 1; i < 4; i += 1) {
    ctx.beginPath();
    ctx.moveTo((512 / 4) * i, 0);
    ctx.lineTo((512 / 4) * i, 512);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(0, (512 / 4) * i);
    ctx.lineTo(512, (512 / 4) * i);
    ctx.stroke();
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function makeLanternTexture(): THREE.CanvasTexture {
  const [c, ctx] = canvas(256);
  ctx.fillStyle = "#f0c27a";
  ctx.fillRect(0, 0, 256, 256);
  ctx.fillStyle = "rgba(180, 40, 30, 0.85)";
  ctx.fillRect(0, 18, 256, 18);
  ctx.fillRect(0, 220, 256, 18);
  ctx.fillStyle = "#7a1d16";
  ctx.font = "bold 72px serif";
  ctx.textAlign = "center";
  ctx.fillText("武", 128, 150);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}
