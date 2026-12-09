import { ISLAND_SPOTS } from './zones.js';

export const SCENE_MAPS = {
  overworld: { id: 'overworld', label: 'Kibimori Central Hub', icon: '🏝️', spotId: null, desc: 'Shared sandbox town hub.' },
  apartments: { id: 'apartments', label: 'Personal Bedroom (Apartments)', icon: '🏢', spotId: 'apartments', desc: 'Your cozy bedroom & pet rest loft inside the town hub.' },
  farm_valley: { id: 'farm_valley', label: 'Sunbeam Farmstead', icon: '🌱', spotId: 'farm', desc: 'Interactive crop beds & Farm Duty.' },
  forest: { id: 'forest', label: 'Whispering Forest', icon: '🌲', spotId: 'forest', desc: 'Chop Cedar Timber, forage Wild Herbs & Lumberjack Jobs.' },
  mines: { id: 'mines', label: 'Crystal Mines', icon: '⛏️', spotId: 'mines', desc: 'Mine Stone, Iron Ore, Crystal Shards & Miner Jobs.' },
  lake: { id: 'lake', label: 'Silver Lake', icon: '🎣', spotId: 'pond', desc: 'Fish Silver Trout, Lake Pearls & Angler Jobs.' },
  kitchen: { id: 'kitchen', label: 'Town Kitchen', icon: '🍳', spotId: 'kitchen', desc: 'Cook meals from gathered ingredients & Chef Jobs.' },
  plaza_town: { id: 'plaza_town', label: 'Lantern Plaza', icon: '🏮', spotId: 'plaza', desc: 'Central town square, bulletin & hangouts.' },
  grove_market: { id: 'grove_market', label: 'Berry Grove', icon: '🍓', spotId: 'grove', desc: 'Forage Sunberries & woodland picnic clearing.' },
  derby_arena: { id: 'derby_arena', label: 'Derby Stadium', icon: '🏁', spotId: 'race', desc: 'Pet race track, training lanes & cheering grandstands.' },
  sparring_dojo: { id: 'sparring_dojo', label: 'Sparring Dojo', icon: '🥊', spotId: 'dojo', desc: 'Friendly Smash/Fighter ring with customizable abilities & parries.' },
  sports_complex: { id: 'sports_complex', label: 'Sports Complex', icon: '⚽', spotId: 'sports', desc: 'Mini Football, Basketball, Volleyball & 8-Ball Pool.' },
  obstacle_course: { id: 'obstacle_course', label: 'Crown Gauntlet', icon: '🏃', spotId: 'gauntlet', desc: 'Fall Guys-style obstacle course with bumpers, tiles & crown!' },
  casino_lounge: { id: 'casino_lounge', label: 'Starlight Casino', icon: '🎰', spotId: 'casino', desc: 'Slots, Roulette & Derby Race Wagering (capped fair-play economy).' }
};

export const SPOT_TO_SCENE = {
  apartments: 'apartments',
  farm: 'farm_valley',
  forest: 'forest',
  mines: 'mines',
  pond: 'lake',
  kitchen: 'kitchen',
  plaza: 'plaza_town',
  grove: 'grove_market',
  picnic: 'grove_market',
  race: 'derby_arena',
  dojo: 'sparring_dojo',
  sports: 'sports_complex',
  gauntlet: 'obstacle_course',
  casino: 'casino_lounge',
  nap: 'apartments',
  lookout: 'overworld'
};

// ONLY returns pets physically wandering in (or resting/racing in) this scene!
export function getPetsInScene(gameState, sceneId) {
  if (!gameState || !Array.isArray(gameState.pets)) return [];
  if (sceneId === 'overworld') return gameState.pets;

  const scene = SCENE_MAPS[sceneId];
  if (!scene || !scene.spotId) return [];
  const spot = ISLAND_SPOTS[scene.spotId];
  if (!spot) return [];

  const radius = spot.radius || 240;
  const restingIds = gameState.apartment?.restingPetIds || [];

  return gameState.pets.filter((pet) => {
    if (sceneId === 'apartments' && (restingIds.includes(pet.id) || pet.runtime.state === 'APARTMENT_REST')) {
      return true;
    }
    if (sceneId === 'derby_arena' && gameState.activeRace?.petId === pet.id) {
      return true;
    }
    if (pet.runtime.state === 'APARTMENT_REST' && sceneId !== 'apartments') {
      return false;
    }
    const d = Math.hypot(pet.runtime.x - spot.wx, pet.runtime.y - spot.wy);
    return d <= radius;
  });
}

export function createMapNavigator(initialScene = 'overworld', onChange = null) {
  const history = [initialScene];
  let index = 0;

  function current() {
    return SCENE_MAPS[history[index]] || SCENE_MAPS.overworld;
  }

  function goTo(sceneId) {
    if (!SCENE_MAPS[sceneId] || history[index] === sceneId) return false;
    history.splice(index + 1);
    history.push(sceneId);
    index = history.length - 1;
    if (onChange) onChange(current());
    return true;
  }

  function back() {
    if (index <= 0) return false;
    index -= 1;
    if (onChange) onChange(current());
    return true;
  }

  function forward() {
    if (index >= history.length - 1) return false;
    index += 1;
    if (onChange) onChange(current());
    return true;
  }

  return {
    current,
    goTo,
    back,
    forward,
    canBack: () => index > 0,
    canForward: () => index < history.length - 1,
    getHistory: () => ({ history: [...history], index })
  };
}