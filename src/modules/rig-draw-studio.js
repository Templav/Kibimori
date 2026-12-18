// src/modules/rig-draw-studio.js
export function createDefaultCustomRig() {
  return {
    enabled: false, mode: "parts",
    parts: { head: null, torso: null, armL: null, armR: null, legs: null, full: null },
    bones: { head: { ox: 0, oy: -20 }, torso: { ox: 0, oy: 0 }, armL: { ox: -12, oy: -4 }, armR: { ox: 12, oy: -4 }, legs: { ox: 0, oy: 14 } },
  };
}

const IMAGE_CACHE = new Map();
function getCachedImg(dataUrl) {
  if (!dataUrl) return null;
  if (!IMAGE_CACHE.has(dataUrl)) { const img = new Image(); img.src = dataUrl; IMAGE_CACHE.set(dataUrl, img); }
  const img = IMAGE_CACHE.get(dataUrl);
  return img.complete ? img : null;
}

export class SkeletonRigRenderer {
  static draw(ctx, x, y, rig, anim = { clip: "idle", t: 0, facing: 1, scale: 1 }) {
    const t = anim.t || 0, scale = anim.scale ?? 1, facing = anim.facing < 0 ? -1 : 1;
    let bob = Math.sin(t * 3) * 1.5, torsoRot = 0, headRot = 0, armLRot = 0.1, armRRot = -0.1, legSwing = 0;
    if (anim.clip === "walk") { bob = Math.abs(Math.sin(t * 9)) * 4; torsoRot = Math.sin(t * 9) * 0.06; armLRot = Math.sin(t * 9) * 0.65; armRRot = -Math.sin(t * 9) * 0.65; legSwing = Math.sin(t * 9) * 0.45; }
    else if (anim.clip === "chop") { armRRot = -1.1 + Math.sin(t * 14) * 1.2; torsoRot = Math.sin(t * 14) * 0.16; }
    else if (anim.clip === "kick") { legSwing = Math.sin(t * 12) * 0.9; armLRot = -0.6; armRRot = 0.6; }
    else if (anim.clip === "celebrate") { bob = Math.abs(Math.sin(t * 8)) * 11; armLRot = -2.4 + Math.sin(t * 10) * 0.25; armRRot = 2.4 - Math.sin(t * 10) * 0.25; headRot = Math.sin(t * 8) * 0.14; }

    ctx.save(); ctx.translate(x, y); ctx.scale(scale * facing, scale);
    ctx.fillStyle = "rgba(0,0,0,0.22)"; ctx.beginPath(); ctx.ellipse(0, 27, 16, 6, 0, 0, Math.PI * 2); ctx.fill();
    ctx.translate(0, -bob);

    if (rig.mode === "full" && rig.parts.full) {
      const img = getCachedImg(rig.parts.full);
      if (img) { ctx.rotate(torsoRot); const sq = 1 + Math.sin(t * (anim.clip === "walk" ? 9 : 3)) * 0.04; ctx.scale(sq, 1 / sq); ctx.drawImage(img, -28, -34, 56, 62); }
      ctx.restore(); return;
    }

    const drawPart = (key, bx, by, rot, w, h, fallback) => {
      ctx.save(); ctx.translate(bx, by); ctx.rotate(rot);
      const img = getCachedImg(rig.parts[key]);
      if (img) ctx.drawImage(img, -w / 2, -h / 2, w, h);
      else { ctx.fillStyle = fallback; ctx.strokeStyle = "#1e292b"; ctx.lineWidth = 2; ctx.beginPath(); ctx.roundRect(-w / 2, -h / 2, w, h, 6); ctx.fill(); ctx.stroke(); }
      ctx.restore();
    };
    const b = rig.bones;
    ctx.rotate(torsoRot);
    drawPart("legs", b.legs.ox, b.legs.oy, legSwing * 0.4, 24, 20, "#334155");
    drawPart("armL", b.armL.ox, b.armL.oy, armLRot, 14, 20, "#64748b");
    drawPart("torso", b.torso.ox, b.torso.oy, 0, 26, 26, "#206a62");
    drawPart("head", b.head.ox, b.head.oy, headRot, 28, 28, "#f5cba7");
    drawPart("armR", b.armR.ox, b.armR.oy, armRRot, 14, 20, "#64748b");

    if (anim.showBones) {
      ctx.strokeStyle = "#22c55e"; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(b.legs.ox, b.legs.oy); ctx.lineTo(b.torso.ox, b.torso.oy); ctx.lineTo(b.head.ox, b.head.oy);
      ctx.moveTo(b.armL.ox, b.armL.oy); ctx.lineTo(b.torso.ox, b.torso.oy); ctx.lineTo(b.armR.ox, b.armR.oy); ctx.stroke();
      ctx.fillStyle = "#fde047";
      for (const pt of Object.values(b)) { ctx.beginPath(); ctx.arc(pt.ox, pt.oy, 3.2, 0, Math.PI * 2); ctx.fill(); }
    }
    ctx.restore();
  }
}

export class SpriteDrawController {
  constructor(canvas, onSavePart) {
    this.canvas = canvas; this.ctx = canvas.getContext("2d"); this.onSavePart = onSavePart;
    this.color = "#206a62"; this.size = 6; this.eraser = false; this.mirror = false; this.drawing = false; this.last = null;
    const pos = (e) => { const r = canvas.getBoundingClientRect(); return { x: ((e.clientX - r.left) / r.width) * canvas.width, y: ((e.clientY - r.top) / r.height) * canvas.height }; };
    canvas.addEventListener("pointerdown", (e) => { this.drawing = true; this.last = pos(e); this.stroke(this.last, this.last); });
    canvas.addEventListener("pointermove", (e) => { if (!this.drawing) return; const p = pos(e); this.stroke(this.last, p); this.last = p; });
    window.addEventListener("pointerup", () => { if (this.drawing) { this.drawing = false; this.onSavePart?.(this.canvas.toDataURL("image/png")); } });
  }
  stroke(a, b) {
    const ctx = this.ctx; ctx.save();
    ctx.globalCompositeOperation = this.eraser ? "destination-out" : "source-over";
    ctx.strokeStyle = this.color; ctx.lineWidth = this.size; ctx.lineCap = "round";
    ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
    if (this.mirror) { const w = this.canvas.width; ctx.beginPath(); ctx.moveTo(w - a.x, a.y); ctx.lineTo(w - b.x, b.y); ctx.stroke(); }
    ctx.restore();
  }
  clear() { this.ctx.clearRect(0, 0, this.canvas.width, this.canvas.height); this.onSavePart?.(null); }
  loadDataUrl(url) {
    this.ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);
    if (!url) return;
    const img = new Image(); img.onload = () => this.ctx.drawImage(img, 0, 0, this.canvas.width, this.canvas.height); img.src = url;
  }
}
