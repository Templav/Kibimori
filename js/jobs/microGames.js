const NOTE_PROMPTS = [
  { label: 'KIBI', code: '1' },
  { label: 'BONK', code: '2' },
  { label: 'ZAP', code: '3' },
  { label: 'BLOOP', code: '4' }
];

export function createMicroGame(pet, job) {
  const pool = job.microPool || ['mash', 'timing', 'match', 'catch'];
  const kind = pool[Math.floor(Math.random() * pool.length)];
  const chaosFactor = Math.max(0.85, 1 + ((pet.personality.chaos ?? 50) - 50) / 140);

  if (kind === 'mash') {
    const targetHits = Math.max(5, Math.round(7 * chaosFactor));
    return {
      kind: 'mash',
      title: `${job.label} Rush!`,
      instruction: `Mash SPACE or CLICK (${targetHits}x)`,
      timeLeft: 3.8,
      duration: 3.8,
      hits: 0,
      targetHits
    };
  }

  if (kind === 'timing') {
    return {
      kind: 'timing',
      title: `${job.label} Snap!`,
      instruction: 'Hit SPACE or CLICK in the sweet spot!',
      timeLeft: 4.0,
      duration: 4.0,
      cursor: 0,
      speed: 1.55 * chaosFactor,
      zoneStart: 0.36,
      zoneEnd: 0.64
    };
  }

  if (kind === 'catch') {
    const targetCaught = 3;
    return {
      kind: 'catch',
      title: `${job.label} Drop!`,
      instruction: `Press [1] or CLICK when a coin drop lands! (${targetCaught}x)`,
      timeLeft: 4.4,
      duration: 4.4,
      dropY: 0,
      dropSpeed: 0.72 * chaosFactor,
      caught: 0,
      targetCaught
    };
  }

  const target = NOTE_PROMPTS[Math.floor(Math.random() * NOTE_PROMPTS.length)];
  return {
    kind: 'match',
    title: `${job.label} Callout!`,
    instruction: `Press [${target.code}] or click ${target.label}`,
    timeLeft: 4.2,
    duration: 4.2,
    targetCode: target.code,
    targetLabel: target.label,
    options: NOTE_PROMPTS
  };
}

export function stepMicroGame(dt, micro) {
  if (!micro) return null;
  micro.timeLeft -= dt;

  if (micro.kind === 'timing') {
    micro.cursor += micro.speed * dt;
    if (micro.cursor > 1) {
      micro.cursor = 1;
      micro.speed *= -1;
    } else if (micro.cursor < 0) {
      micro.cursor = 0;
      micro.speed *= -1;
    }
  } else if (micro.kind === 'catch') {
    micro.dropY += micro.dropSpeed * dt;
    if (micro.dropY > 1) {
      micro.dropY = 0;
    }
  }

  if (micro.timeLeft <= 0) {
    if (micro.kind === 'mash') return micro.hits >= micro.targetHits;
    if (micro.kind === 'catch') return micro.caught >= micro.targetCaught;
    return false;
  }
  return null;
}

export function applyMicroInput(micro, inputType, keyValue = '') {
  if (!micro) return null;

  if (micro.kind === 'mash') {
    if (inputType === 'action' || keyValue === ' ') {
      micro.hits += 1;
      if (micro.hits >= micro.targetHits) return true;
    }
    return null;
  }

  if (micro.kind === 'timing') {
    if (inputType === 'action' || keyValue === ' ') {
      return micro.cursor >= micro.zoneStart && micro.cursor <= micro.zoneEnd;
    }
    return null;
  }

  if (micro.kind === 'catch') {
    if (inputType === 'action' || keyValue === ' ' || keyValue === '1') {
      if (micro.dropY >= 0.65 && micro.dropY <= 0.98) {
        micro.caught += 1;
        micro.dropY = 0;
        if (micro.caught >= micro.targetCaught) return true;
      } else {
        micro.timeLeft = Math.max(0.2, micro.timeLeft - 0.5);
      }
    }
    return null;
  }

  if (micro.kind === 'match') {
    if (inputType === 'choice') return keyValue === micro.targetCode;
    if (inputType === 'key' && ['1', '2', '3', '4'].includes(keyValue)) {
      return keyValue === micro.targetCode;
    }
  }

  return null;
}