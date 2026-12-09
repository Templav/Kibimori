import { createRng, hashSeed } from './rng.js';

export const REAL_SECONDS_PER_DAY = 300; // 5 real-time minutes = 24 in-game hours
export const MINUTES_PER_DAY = 1440;
export const DAYS_PER_SEASON = 14;
export const SEASONS = ['Spring', 'Summer', 'Autumn', 'Winter'];
export const WEATHERS = ['Clear', 'Breeze', 'Drizzle'];

function rollWeatherForDay(seed, dayIndex) {
  const rng = createRng(hashSeed(`${seed}:weather:${dayIndex}`));
  const r = rng();
  if (r < 0.5) return 'Clear';
  if (r < 0.78) return 'Breeze';
  return 'Drizzle';
}

export function createInitialClock(worldSeed = 'kibimori-island') {
  return {
    worldSeed,
    day: 1,
    seasonIndex: 0,
    minuteOfDay: 480, // 08:00 morning
    weather: rollWeatherForDay(worldSeed, 1),
    tomorrowWeather: rollWeatherForDay(worldSeed, 2),
    sleepVotes: [],
    activePlayers: 1,
    fastForwardingSleep: false
  };
}

export function isNightForSleep(clock) {
  if (!clock) return false;
  return clock.minuteOfDay >= 1170 || clock.minuteOfDay < 360; // 19:30 - 06:00
}

export function toggleSleepVote(clock, playerId = 'local') {
  if (!clock) return { changed: false, reason: 'no_clock' };
  if (!isNightForSleep(clock)) {
    return { changed: false, reason: 'not_night' };
  }
  const idx = clock.sleepVotes.indexOf(playerId);
  if (idx >= 0) {
    clock.sleepVotes.splice(idx, 1);
  } else {
    clock.sleepVotes.push(playerId);
  }
  const required = Math.max(1, clock.activePlayers || 1);
  clock.fastForwardingSleep = clock.sleepVotes.length >= required;
  return { changed: true, voting: idx < 0, fastForwarding: clock.fastForwardingSleep };
}

export function tickClock(clock, dt, onNewDay) {
  const baseMinutesPerSec = MINUTES_PER_DAY / REAL_SECONDS_PER_DAY; // 4.8 game mins / real sec
  const required = Math.max(1, clock.activePlayers || 1);
  const consensusReached = isNightForSleep(clock) && clock.sleepVotes.length >= required;
  clock.fastForwardingSleep = consensusReached;

  const speedMultiplier = consensusReached ? 28 : 1;
  const prevMin = clock.minuteOfDay;
  clock.minuteOfDay += dt * baseMinutesPerSec * speedMultiplier;

  let dayRolled = false;
  if (clock.minuteOfDay >= MINUTES_PER_DAY) {
    clock.minuteOfDay -= MINUTES_PER_DAY;
    clock.day += 1;
    if ((clock.day - 1) % DAYS_PER_SEASON === 0) {
      clock.seasonIndex = (clock.seasonIndex + 1) % SEASONS.length;
    }
    clock.weather = clock.tomorrowWeather || rollWeatherForDay(clock.worldSeed, clock.day);
    clock.tomorrowWeather = rollWeatherForDay(clock.worldSeed, clock.day + 1);
    dayRolled = true;
    if (onNewDay) onNewDay(clock);
  }

  // Stop sleep fast-forward once dawn arrives at 06:00 (360)
  if (clock.fastForwardingSleep && prevMin < 360 && clock.minuteOfDay >= 360) {
    clock.minuteOfDay = 360;
    clock.sleepVotes = [];
    clock.fastForwardingSleep = false;
  }

  return { dayRolled, fastForwarding: clock.fastForwardingSleep };
}

export function getTimePhase(clockOrSeconds) {
  if (clockOrSeconds && typeof clockOrSeconds === 'object') {
    const m = clockOrSeconds.minuteOfDay ?? 480;
    if (m >= 300 && m < 420) return 'Dawn';
    if (m >= 420 && m < 1020) return 'Day';
    if (m >= 1020 && m < 1170) return 'Sunset';
    return 'Night';
  }
  const sec = Number(clockOrSeconds) || 0;
  const bucket = Math.floor((sec % 90) / 30);
  if (bucket === 0) return 'Day';
  if (bucket === 1) return 'Sunset';
  return 'Night';
}

export function getWeatherPhase(clockOrSeconds) {
  if (clockOrSeconds && typeof clockOrSeconds === 'object') {
    return clockOrSeconds.weather || 'Clear';
  }
  const sec = Number(clockOrSeconds) || 0;
  const bucket = Math.floor((sec % 120) / 40);
  if (bucket === 0) return 'Clear';
  if (bucket === 1) return 'Breeze';
  return 'Drizzle';
}

export function formatClockTime(clock) {
  const total = Math.floor(clock?.minuteOfDay ?? 480) % MINUTES_PER_DAY;
  const hh = String(Math.floor(total / 60)).padStart(2, '0');
  const mm = String(Math.floor(total % 60 / 5) * 5).padStart(2, '0');
  return `${hh}:${mm}`;
}

export function getSeasonName(clock) {
  return SEASONS[(clock?.seasonIndex ?? 0) % SEASONS.length];
}