export const ITEMS = [
  // --- FOOD (Shop + Cooked Kitchen Meals) ---
  { id: 'riceball', name: 'Onigiri', label: '🍙 Onigiri', icon: '🍙', category: 'food', rarity: 'common', cost: 8, hunger: 26, happiness: 6, energy: 5, desc: 'Warm seaweed riceball. Reliable everyday meal.' },
  { id: 'strawberry_mochi', name: 'Berry Mochi', label: '🍓 Berry Mochi', icon: '🍓', category: 'food', rarity: 'common', cost: 12, hunger: 18, happiness: 16, energy: 8, desc: 'Chewy sweet treat that lifts spirits fast.' },
  { id: 'ramen_bowl', name: 'Island Ramen', label: '🍜 Island Ramen', icon: '🍜', category: 'food', rarity: 'uncommon', cost: 18, hunger: 42, happiness: 12, energy: 14, desc: 'Hearty broth bowl for hungry workers and racers.' },
  { id: 'chili_skewer', name: 'Chili Skewer', label: '🌶️ Chili Skewer', icon: '🌶️', category: 'food', rarity: 'uncommon', cost: 16, hunger: 22, happiness: 10, energy: 20, chaosDelta: 3, desc: 'Spicy kick! Boosts energy and sparks chaos.' },
  { id: 'golden_melon', name: 'Sun Melon', label: '🍈 Sun Melon', icon: '🍈', category: 'food', rarity: 'rare', cost: 34, hunger: 38, happiness: 28, energy: 28, desc: 'Premium island fruit. Huge morale and vital boost.' },
  { id: 'herb_stew', name: 'Forager Stew', label: '🍲 Forager Stew', icon: '🍲', category: 'food', rarity: 'uncommon', cost: 26, hunger: 46, happiness: 18, energy: 20, cookedOnly: true, desc: 'Home-cooked turnip & herb stew from Town Kitchen.' },
  { id: 'grilled_fish', name: 'Lake Grill', label: '🐟 Lake Grill', icon: '🐟', category: 'food', rarity: 'uncommon', cost: 28, hunger: 40, happiness: 16, energy: 28, cookedOnly: true, desc: 'Fresh Silver Lake catch seared over cedar wood.' },
  { id: 'berry_tart', name: 'Sunberry Tart', label: '🥧 Sunberry Tart', icon: '🥧', category: 'food', rarity: 'rare', cost: 38, hunger: 32, happiness: 36, energy: 22, cookedOnly: true, desc: 'Sweet flaky tart that pets obsess over.' },
  { id: 'miners_pie', name: 'Miners Pie', label: '🥟 Miners Pie', icon: '🥟', category: 'food', rarity: 'rare', cost: 40, hunger: 55, happiness: 20, energy: 35, cookedOnly: true, desc: 'Dense savory pie built for long mine shifts.' },

  // --- CONSUMABLE ITEMS & RACE TRAINING ---
  { id: 'bubble_soap', name: 'Bubble Fizz', label: '🫧 Bubble Fizz', icon: '🫧', category: 'item', rarity: 'common', cost: 10, effect: { hygiene: 45, happiness: 10 }, desc: 'Instant sparkly bath anywhere on the island.' },
  { id: 'speed_treat', name: 'Sprint Biscuit', label: '⚡ Sprint Biscuit', icon: '⚡', category: 'item', rarity: 'uncommon', cost: 22, effect: { trainSpeed: 4, energy: 10 }, desc: 'Permanently trains +4 Speed for Derby races.' },
  { id: 'stamina_shake', name: 'Stamina Shake', label: '🥤 Stamina Shake', icon: '🥤', category: 'item', rarity: 'uncommon', cost: 22, effect: { trainStamina: 4, hunger: 12 }, desc: 'Permanently trains +4 Stamina for longer sprints.' },
  { id: 'cheer_horn', name: 'Hype Bell', label: '🔔 Hype Bell', icon: '🔔', category: 'item', rarity: 'rare', cost: 32, effect: { trainGrit: 5, happiness: 15 }, desc: 'Permanently trains +5 Grit so cheers hit harder.' },

  // --- EQUIPPABLE ACCESSORIES ---
  { id: 'red_bandana', name: 'Runner Bandana', label: '🧣 Runner Bandana', icon: '🧣', category: 'accessory', slot: 'neck', rarity: 'common', cost: 30, raceBonus: { speed: 4, stamina: 2, grit: 1 }, desc: 'Classic racer neckwear (+4 Speed, +2 Stamina).' },
  { id: 'sun_hat', name: 'Straw Sunhat', label: '👒 Straw Sunhat', icon: '👒', category: 'accessory', slot: 'head', rarity: 'common', cost: 35, raceBonus: { speed: 1, stamina: 5, grit: 2 }, desc: 'Keeps pets cool on long sprints (+5 Stamina).' },
  { id: 'star_shades', name: 'Star Shades', label: '🕶️ Star Shades', icon: '🕶️', category: 'accessory', slot: 'face', rarity: 'uncommon', cost: 55, raceBonus: { speed: 3, stamina: 1, grit: 6 }, desc: 'Crowd magnet (+6 Grit for bigger cheer boosts).' },
  { id: 'flower_crown', name: 'Meadow Crown', label: '🌸 Meadow Crown', icon: '🌸', category: 'accessory', slot: 'head', rarity: 'uncommon', cost: 50, raceBonus: { speed: 2, stamina: 3, grit: 5 }, desc: 'Woven island blossoms (+5 Grit, +3 Stamina).' },
  { id: 'turbo_scarf', name: 'Turbo Scarf', label: '🔥 Turbo Scarf', icon: '🔥', category: 'accessory', slot: 'neck', rarity: 'rare', cost: 85, raceBonus: { speed: 8, stamina: 4, grit: 3 }, desc: 'Streams behind fast runners (+8 Speed, +4 Stamina).' },
  { id: 'golden_crown', name: 'Derby Crown', label: '👑 Derby Crown', icon: '👑', category: 'accessory', slot: 'head', rarity: 'legendary', cost: 160, raceBonus: { speed: 6, stamina: 6, grit: 8 }, desc: 'Championship prestige (+6 SPD, +6 STA, +8 GRT).' },

  // --- GATHERED MATERIALS & CROPS (For Kitchen & Community Building) ---
  { id: 'timber', name: 'Cedar Timber', label: '🪵 Cedar Timber', icon: '🪵', category: 'material', rarity: 'common', cost: 6, desc: 'Fresh lumber from Whispering Forest.' },
  { id: 'forest_herbs', name: 'Wild Herbs', label: '🌿 Wild Herbs', icon: '🌿', category: 'material', rarity: 'common', cost: 8, desc: 'Fragrant herbs used in Town Kitchen stews.' },
  { id: 'stone_chunk', name: 'Island Stone', label: '🪨 Island Stone', icon: '🪨', category: 'material', rarity: 'common', cost: 6, desc: 'Solid masonry stone from Crystal Mines.' },
  { id: 'iron_ore', name: 'Iron Ore', label: '⛏️ Iron Ore', icon: '⛏️', category: 'material', rarity: 'uncommon', cost: 14, desc: 'Sturdy ore for town buildings and arena gear.' },
  { id: 'crystal_shard', name: 'Crystal Shard', label: '💎 Crystal Shard', icon: '💎', category: 'material', rarity: 'rare', cost: 36, desc: 'Glowing cavern gem prized by builders and collectors.' },
  { id: 'silver_fish', name: 'Silver Trout', label: '🐟 Silver Trout', icon: '🐟', category: 'material', rarity: 'common', cost: 10, desc: 'Fresh catch from Silver Lake.' },
  { id: 'turnip_crop', name: 'Crisp Turnip', label: '🥬 Crisp Turnip', icon: '🥬', category: 'material', rarity: 'common', cost: 9, desc: 'Harvested at Sunbeam Farmstead.' },
  { id: 'sunberry_crop', name: 'Sunberry', label: '🫐 Sunberry', icon: '🫐', category: 'material', rarity: 'uncommon', cost: 14, desc: 'Sweet bright berry from the Farmstead or Grove.' },

  // --- APARTMENT BEDROOM DECOR ---
  { id: 'cozy_rug', name: 'Woven Rug', label: '🧶 Woven Rug', icon: '🧶', category: 'decor', rarity: 'common', cost: 28, desc: 'Warm patchwork rug for your Apartment Bedroom.' },
  { id: 'star_lamp', name: 'Starlight Lamp', label: '🌟 Starlight Lamp', icon: '🌟', category: 'decor', rarity: 'uncommon', cost: 42, desc: 'Soft glowing bedroom lamp (+faster pet rest).' },
  { id: 'potted_bonsai', name: 'Mini Bonsai', label: '🪴 Mini Bonsai', icon: '🪴', category: 'decor', rarity: 'uncommon', cost: 38, desc: 'Tranquil miniature tree for your apartment windowsill.' },
  { id: 'plush_bed', name: 'Cloud Cushion', label: '🛏️ Cloud Cushion', icon: '🛏️', category: 'decor', rarity: 'rare', cost: 65, desc: 'Ultra-fluffy pet bed (+extra happiness on rest).' },

  // --- RARE COLLECTIBLES (Auction / Race / Deep Gathering Drops) ---
  { id: 'crystal_shell', name: 'Prism Shell', label: '🐚 Prism Shell', icon: '🐚', category: 'rare', rarity: 'rare', cost: 55, desc: 'Iridescent treasure prized on the Auction House.' },
  { id: 'lake_pearl', name: 'Lake Pearl', label: '🫧 Lake Pearl', icon: '🦪', category: 'rare', rarity: 'rare', cost: 68, desc: 'Rare shimmering pearl fished from Silver Lake.' },
  { id: 'starlight_ribbon', name: 'Starlight Ribbon', label: '🎀 Starlight Ribbon', icon: '🎀', category: 'rare', rarity: 'rare', cost: 75, desc: 'Awarded to standout racers and town contributors.' },
  { id: 'grand_prix_cup', name: 'Grand Derby Cup', label: '🏆 Grand Derby Cup', icon: '🏆', category: 'rare', rarity: 'legendary', cost: 140, desc: 'Gleaming championship trophy. Commands high bids!' },
  { id: 'ancient_amber', name: 'Island Amber', label: '🟠 Island Amber', icon: '🟠', category: 'rare', rarity: 'legendary', cost: 120, desc: 'Fossilized golden resin from deep woods and cliffs.' }
];

export const ITEM_BY_ID = Object.fromEntries(ITEMS.map((item) => [item.id, item]));

export function getItemById(id) {
  return ITEM_BY_ID[id] || null;
}

export function getItemsByCategory(category) {
  return ITEMS.filter((item) => item.category === category);
}

export function getMarketplaceItems(category = 'all') {
  const sellable = ITEMS.filter((item) => !item.cookedOnly && item.category !== 'rare' && item.category !== 'material');
  if (category === 'all') return sellable;
  return sellable.filter((item) => item.category === category);
}