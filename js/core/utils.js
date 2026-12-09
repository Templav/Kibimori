export function clampStat(value) {
  return Math.max(0, Math.min(100, value));
}

export function nowTime() {
  return new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
}

export function randomPick(list) {
  return list[Math.floor(Math.random() * list.length)];
}