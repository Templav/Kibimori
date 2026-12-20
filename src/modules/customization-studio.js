// src/modules/customization-studio.js
export const CUSTOM_OPTIONS = {
  player: {
    skinTones: ["#fde5cf", "#f5cba7", "#e3ae82", "#c68a5c", "#9b643e", "#6d4228"],
    hairColors: ["#1f2228", "#473123", "#7b4b2a", "#b87a3d", "#e3c078", "#a43832", "#475f77", "#6b5578"],
    eyeColors: ["#23262b", "#4e342e", "#2d6a4f", "#2563eb", "#7c3aed", "#0f766e"],
    wardrobeSwatches: ["#23354f", "#206a62", "#b84a39", "#d99326", "#4b5563", "#5b4b73", "#3b6ea5", "#f2ebe0", "#1e293b"],
    hairStyles: [["crop","Classic Crop"],["textured","Textured Fringe"],["quiff","Swept Quiff"],["sidepart","Side Part"],["bob","Soft Bob"],["long","Long Straight"],["wavy","Wavy Shoulder"],["ponytail","High Ponytail"],["braids","Twin Braids"],["curly","Curly Volume"],["messy","Windblown Waves"],["topknot","High Bun"]],
    eyeStyles: [["classic","Classic Round"],["expressive","Bright Expressive"],["calm","Relaxed"],["sharp","Focused"],["cheerful","Happy Arch"],["wink","Playful Wink"]],
    expressions: [["smile","Warm Smile"],["grin","Open Grin"],["calm","Calm Neutral"],["smirk","Confident Smirk"],["whistle","Cheerful"]],
    faceDetails: [["none","None"],["blush","Soft Blush"],["freckles","Sun Freckles"],["bandage","Cheek Bandage"],["stubble","Light Stubble"],["beard","Short Beard"]],
    outfits: [["trench","Double-Breasted Trench"],["hoodie","Fleece Hoodie"],["denim","Denim Jacket"],["tee","Coastal Crewneck"],["overalls","Gardener Overalls"],["cardigan","Knit Cardigan"],["varsity","Varsity Jacket"],["vest","Explorer Vest"],["striped","Harbor Striped Knit"],["blazer","Tailored Blazer"]],
    bottoms: [["chinos","Slim Chinos"],["cargo","Cargo Trousers"],["shorts","Denim Shorts"],["skirt","Pleated Skirt"],["joggers","Cuffed Joggers"],["slacks","Tailored Slacks"]],
    footwear: [["sneakers","Canvas Sneakers"],["boots","Leather Boots"],["loafers","Town Loafers"],["sandals","Coastal Sandals"],["hightops","High-Tops"]],
    hats: [["none","None"],["headphones","Clip-On Headphones"],["sunhat","Woven Sunhat"],["cap","Street Cap"],["beanie","Ribbed Beanie"],["bucket","Bucket Hat"],["beret","Artist Beret"],["captain","Harbor Captain Cap"],["flowers","Wildflower Crown"],["crown","Mayor Crown"]],
    eyewear: [["none","None"],["round","Round Wireframes"],["tortoise","Classic Square"],["shades","Aviator Shades"],["visor","Sport Visor"],["monocle","Brass Monocle"]],
    backpacks: [["none","None"],["satchel","Explorer Satchel"],["hiking","Trail Pack"],["bass","Bass Case"],["acoustic","Acoustic Guitar"],["cape","Traveler Cloak"],["wings","Crafted Wings"]],
  },
  pet: {
    bodyShapes: [["cloud","Cloud Puff (Smooth)"],["round","Plush Round"],["bean","Jelly Bean"],["teardrop","Dewdrop Spirit"],["loaf","Cozy Loaf"],["star_puff","Star Puff"],["acorn","Woodland Acorn"]],
    ears: [["cat","Cat Ears"],["bunny","Lop Bunny"],["sprout","Island Sprout"],["fox","Pointed Fox"],["bear","Round Bear"],["antlers","Tiny Antlers"],["halo","Golden Halo"],["none","None"]],
    eyes: [["star","Starry"],["sparkle","Bright Sparkle"],["sleepy","Cozy Sleepy"],["wink","Playful Wink"],["button","Plush Button"],["determined","Focused"]],
    mouths: [["cat","Cat :3"],["smile","Warm Smile"],["happy","Open Happy"],["blep","Cheeky :P"],["tiny","Tiny o"]],
    markings: [["rosy_blush","Rosy Blush"],["belly_patch","Cream Belly"],["stripes","Tabby Stripes"],["forehead_star","Forehead Star"],["freckles","Cute Freckles"],["spots","Spotted Coat"],["none","None"]],
    tails: [["mini_wings","Mini Wings"],["cat_tail","Curled Tail"],["fluffy","Fox Plume"],["cape","Hero Cape"],["ribbon","Back Ribbon"],["puff","Cotton Tail"],["none","None"]],
    hats: [["none","None"],["leaf","Dew Leaf"],["chef","Bistro Chef Hat"],["crown","Tiny Crown"],["bandana","Field Bandana"],["headphones","Mini Headphones"],["sailor","Sailor Cap"]],
    neckwear: [["none","None"],["scarf","Cozy Scarf"],["bell","Bell Collar"],["bowtie","Dapper Bowtie"]],
  },
  island: {
    roofStyles: [["gabled","Coastal Gable"],["cottage","Steep Timber"],["modern","Glass Pavilion"]],
    pathStyles: [["cobble","Harbor Cobblestone"],["dirt","Warm Sand Trail"],["brick","Terracotta Brick"],["slate","Garden Flagstone"]],
  },
};

export const STYLE_PRESETS = {
  player: [
    { label: "Harbor Trench", cfg: { hairStyle: "messy", hairColor: "#1f2228", outfit: "trench", outfitPrimary: "#23354f", outfitAccent: "#d99326", bottoms: "chinos", bottomsColor: "#2e3640", footwear: "boots", hat: "headphones", eyewear: "none", backpack: "bass" } },
    { label: "Sunlit Explorer", cfg: { hairStyle: "wavy", hairColor: "#7b4b2a", outfit: "vest", outfitPrimary: "#206a62", outfitAccent: "#f2ebe0", bottoms: "cargo", bottomsColor: "#6d5c48", footwear: "boots", hat: "sunhat", eyewear: "round", backpack: "hiking" } },
    { label: "Cozy Gardener", cfg: { hairStyle: "ponytail", hairColor: "#473123", outfit: "overalls", outfitPrimary: "#3b6ea5", outfitAccent: "#f2ebe0", bottoms: "chinos", bottomsColor: "#3b6ea5", footwear: "sneakers", hat: "flowers", eyewear: "none", backpack: "satchel" } },
    { label: "Town Mayor", cfg: { hairStyle: "sidepart", hairColor: "#475f77", outfit: "blazer", outfitPrimary: "#1e293b", outfitAccent: "#e5a93b", bottoms: "slacks", bottomsColor: "#1e293b", footwear: "loafers", hat: "crown", eyewear: "round", backpack: "cape" } },
  ],
};

export function createDefaultCustomization() {
  return {
    player: { name: "Islander", skinTone: "#f5cba7", hairStyle: "messy", hairColor: "#1f2228", eyeStyle: "classic", eyeColor: "#23262b", expression: "smile", faceDetail: "none", outfit: "trench", outfitPrimary: "#23354f", outfitAccent: "#e5a93b", bottoms: "chinos", bottomsColor: "#2b3440", footwear: "boots", hat: "headphones", eyewear: "none", backpack: "satchel" },
    pet: { name: "Pip", primaryColor: "#f4a3b8", accentColor: "#f5d782", bodyShape: "cloud", ears: "cat", eyes: "star", mouth: "cat", markings: "rosy_blush", tail: "mini_wings", hat: "none", neckwear: "none", widthScale: 1.0, heightScale: 1.0, voicePitch: 1.15 },
    island: { name: "Suncrest Isle", flagPrimary: "#206a62", flagAccent: "#e5a93b", roofStyle: "gabled", roofColor: "#b84a39", wallColor: "#f6efe2", pathStyle: "cobble" },
  };
}

function shadeHex(hex, pct) {
  const clean = String(hex || "#888888").replace("#", "");
  if (clean.length !== 6) return hex;
  const num = parseInt(clean, 16), amt = Math.round(2.55 * pct);
  const c = (shift) => Math.max(0, Math.min(255, ((num >> shift) & 0xff) + amt));
  return `#${((1 << 24) + (c(16) << 16) + (c(8) << 8) + c(0)).toString(16).slice(1)}`;
}

export class PlayerAvatarRenderer {
  static draw(ctx, x, y, rawCfg, anim = { moving: false, facing: 1, t: 0, scale: 1 }) {
    const cfg = { ...createDefaultCustomization().player, ...(rawCfg || {}) };
    const scale = anim.scale ?? 1, t = anim.t || 0, facing = anim.facing < 0 ? -1 : 1;
    const stride = anim.moving ? Math.sin(t * 10) : 0;
    const bob = anim.moving ? Math.abs(Math.sin(t * 10)) * 3.2 : Math.sin(t * 2.4) * 1.1;
    const ink = "#1e2629", skin = cfg.skinTone, skinShadow = shadeHex(skin, -14);
    const primary = cfg.outfitPrimary, primaryDark = shadeHex(primary, -16), accent = cfg.outfitAccent;
    const bottomsCol = cfg.bottomsColor, hair = cfg.hairColor, hairDark = shadeHex(hair, -18);

    ctx.save(); ctx.translate(x, y); ctx.scale(scale, scale);
    ctx.fillStyle = "rgba(20,32,36,0.22)"; ctx.beginPath(); ctx.ellipse(0, 29, 17, 6.2, 0, 0, Math.PI * 2); ctx.fill();
    ctx.translate(0, -bob); ctx.scale(facing, 1);

    if (cfg.backpack === "satchel" || cfg.backpack === "hiking") {
      ctx.fillStyle = cfg.backpack === "hiking" ? "#2f6b56" : "#8b5a34"; ctx.strokeStyle = ink; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.roundRect(-17, -4, 11, 18, 4); ctx.fill(); ctx.stroke();
    } else if (cfg.backpack === "bass" || cfg.backpack === "acoustic") {
      ctx.save(); ctx.translate(-11, 2); ctx.rotate(-0.34); ctx.fillStyle = cfg.backpack === "bass" ? "#272a30" : "#b5763c"; ctx.strokeStyle = ink; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.roundRect(-6, -24, 12, 36, 6); ctx.fill(); ctx.stroke(); ctx.restore();
    }

    ctx.fillStyle = hairDark; ctx.strokeStyle = ink; ctx.lineWidth = 2;
    if (cfg.hairStyle === "long" || cfg.hairStyle === "wavy") { ctx.beginPath(); ctx.roundRect(-14.5, -18, 29, 26, 10); ctx.fill(); ctx.stroke(); }
    else if (cfg.hairStyle === "ponytail") { ctx.beginPath(); ctx.moveTo(-11, -21); ctx.quadraticCurveTo(-23, -17, -20, -3); ctx.closePath(); ctx.fill(); ctx.stroke(); }

    const shoeCol = cfg.footwear === "boots" ? "#4a2f1e" : cfg.footwear === "loafers" ? "#2d2623" : "#f5f5f4";
    [[-4.5, stride, true], [4.5, -stride, false]].forEach(([ox, ph, back]) => {
      ctx.save(); ctx.translate(ox, 13); ctx.rotate(ph * 0.34);
      ctx.fillStyle = back ? shadeHex(bottomsCol, -12) : bottomsCol; ctx.strokeStyle = ink; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.roundRect(-4, 0, 8, cfg.bottoms === "shorts" ? 6.5 : 12.5, 3); ctx.fill(); ctx.stroke();
      ctx.fillStyle = shoeCol; ctx.beginPath(); ctx.roundRect(-4.2, 10.5, 9.6, 5, 2.4); ctx.fill(); ctx.stroke(); ctx.restore();
    });

    ctx.fillStyle = primary; ctx.strokeStyle = ink; ctx.lineWidth = 2.2;
    ctx.beginPath(); ctx.roundRect(-10.5, -4, 21, 19, 6); ctx.fill(); ctx.stroke();
    if (cfg.outfit === "trench") { ctx.fillStyle = accent; ctx.fillRect(-11.5, 7, 23, 3.2); }

    ctx.save(); ctx.translate(9.5, -1); ctx.rotate(stride * 0.42 - 0.1);
    ctx.fillStyle = primary; ctx.beginPath(); ctx.roundRect(-3.5, 0, 7, 13, 3.5); ctx.fill(); ctx.stroke();
    ctx.fillStyle = skin; ctx.beginPath(); ctx.arc(0, 13.5, 3.3, 0, Math.PI * 2); ctx.fill(); ctx.stroke(); ctx.restore();

    ctx.fillStyle = skin; ctx.beginPath(); ctx.ellipse(0, -17.5, 13.2, 12.6, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.fillStyle = cfg.eyeColor;
    ctx.beginPath(); ctx.ellipse(-3.8, -16, 2.2, 2.5, 0, 0, Math.PI * 2); ctx.ellipse(5.8, -16, 2.2, 2.5, 0, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = ink; ctx.lineWidth = 1.6; ctx.beginPath(); ctx.arc(1.2, -11, 3.2, 0.15 * Math.PI, 0.85 * Math.PI); ctx.stroke();

    ctx.fillStyle = hair; ctx.beginPath(); ctx.arc(0, -18.5, 14, Math.PI * 0.96, Math.PI * 2.04); ctx.closePath(); ctx.fill(); ctx.stroke();
    if (cfg.hat === "headphones") {
      ctx.strokeStyle = "#dbe2e8"; ctx.lineWidth = 3.2; ctx.beginPath(); ctx.arc(0, -18.5, 14.8, Math.PI * 1.06, Math.PI * 1.94); ctx.stroke();
    } else if (cfg.hat === "sunhat") {
      ctx.fillStyle = "#ebd088"; ctx.strokeStyle = ink; ctx.lineWidth = 2; ctx.beginPath(); ctx.ellipse(0, -26.5, 20, 4.8, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    } else if (cfg.hat === "crown") {
      ctx.fillStyle = "#f5c518"; ctx.strokeStyle = ink; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(-9,-27); ctx.lineTo(-10,-37); ctx.lineTo(0,-31); ctx.lineTo(10,-37); ctx.lineTo(9,-27); ctx.closePath(); ctx.fill(); ctx.stroke();
    }
    ctx.restore();
  }
}

export class PetRendererV2 {
  static draw(ctx, x, y, rawPet, anim = { state: "idle", t: 0, hunger: 80, scale: 1 }) {
    const pet = { ...createDefaultCustomization().pet, ...(rawPet || {}) };
    const scale = anim.scale ?? 1, hungry = (anim.hunger ?? 80) < 25, t = anim.t || 0;
    const bobY = Math.sin(t * (hungry ? 1.8 : 4.2)) * (hungry ? 1.4 : 4.0) - (anim.state === "celebrate" ? Math.abs(Math.sin(t * 9)) * 12 : 0);
    const rx = 38 * (pet.widthScale || 1), ry = 32 * (pet.heightScale || 1), stroke = "#1e2629";

    ctx.save(); ctx.translate(x, y); ctx.scale(scale, scale);
    ctx.fillStyle = "rgba(24,34,38,0.18)"; ctx.beginPath(); ctx.ellipse(0, ry + 11, rx * 0.85, 8, 0, 0, Math.PI * 2); ctx.fill();
    ctx.translate(0, bobY);

    if (pet.bodyShape === "cloud") {
      const puffs = [{ox:0,oy:0,r:Math.min(rx,ry)*0.96},{ox:-rx*0.58,oy:ry*0.12,r:ry*0.56},{ox:rx*0.58,oy:ry*0.12,r:ry*0.56},{ox:-rx*0.34,oy:-ry*0.44,r:ry*0.54},{ox:rx*0.34,oy:-ry*0.44,r:ry*0.54}];
      ctx.fillStyle = stroke; for (const p of puffs) { ctx.beginPath(); ctx.arc(p.ox, p.oy, p.r + 4, 0, Math.PI * 2); ctx.fill(); }
      ctx.fillStyle = pet.primaryColor; for (const p of puffs) { ctx.beginPath(); ctx.arc(p.ox, p.oy, p.r, 0, Math.PI * 2); ctx.fill(); }
    } else {
      ctx.fillStyle = pet.primaryColor; ctx.strokeStyle = stroke; ctx.lineWidth = 4;
      ctx.beginPath(); ctx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    }

    ctx.fillStyle = stroke;
    ctx.beginPath(); ctx.arc(-rx * 0.33, -4, 5.2, 0, Math.PI * 2); ctx.arc(rx * 0.33, -4, 5.2, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = stroke; ctx.lineWidth = 2.6; ctx.beginPath(); ctx.arc(-4.2, 7, 4.2, 0.1 * Math.PI, 0.9 * Math.PI); ctx.arc(4.2, 7, 4.2, 0.1 * Math.PI, 0.9 * Math.PI); ctx.stroke();
    ctx.restore();
  }
}

export const OUTFIT_PERKS = {
  hat: {
    sunhat:     { label: "Sunshade",       desc: "-15% midday energy drain",        energySave: 0.15 },
    headphones: { label: "Lo-Fi Focus",    desc: "+10% skill XP & calm vibes",       xpMult: 1.10 },
    captain:    { label: "Harbor Command", desc: "+10% fishing & trade gold",       tradeMult: 1.10 },
    crown:      { label: "Civic Presence", desc: "+15% villager affinity",          bondMult: 1.15 },
    flowers:    { label: "Meadow Charm",   desc: "+10% forage & farm yields",       forageMult: 1.10 },
  },
  backpack: {
    satchel:    { label: "Field Satchel",  desc: "+10% gathering crit chance",      critBonus: 0.10 },
    hiking:     { label: "Trail Pack",     desc: "+8% walking speed",               speedMult: 1.08 },
    bass:       { label: "Stage Rig",      desc: "+15% Bistro tips & morale",       bistroMult: 1.15 },
    acoustic:   { label: "Busker Case",    desc: "+12% social & fun recovery",      bondMult: 1.12 },
    cape:       { label: "Story Cloak",    desc: "+10% Era & event prestige",      eventMult: 1.10 },
  },
};

export function computeOutfitPerks(playerCfg, transmogFashionOnly = false) {
  const out = { energySave: 0, xpMult: 1, tradeMult: 1, bondMult: 1, forageMult: 1, critBonus: 0, speedMult: 1, bistroMult: 1, eventMult: 1, activeLabels: [] };
  if (!playerCfg || transmogFashionOnly) return out;
  const h = OUTFIT_PERKS.hat[playerCfg.hat];
  if (h) { out.activeLabels.push(h.label); if (h.energySave) out.energySave += h.energySave; if (h.xpMult) out.xpMult *= h.xpMult; if (h.tradeMult) out.tradeMult *= h.tradeMult; if (h.bondMult) out.bondMult *= h.bondMult; if (h.forageMult) out.forageMult *= h.forageMult; }
  const b = OUTFIT_PERKS.backpack[playerCfg.backpack];
  if (b) { out.activeLabels.push(b.label); if (b.critBonus) out.critBonus += b.critBonus; if (b.speedMult) out.speedMult *= b.speedMult; if (b.bistroMult) out.bistroMult *= b.bistroMult; if (b.bondMult) out.bondMult *= b.bondMult; if (b.eventMult) out.eventMult *= b.eventMult; }
  return out;
}
