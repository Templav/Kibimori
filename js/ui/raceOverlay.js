import { getSelectedPet } from '../core/state.js';
import { RACE_TIERS, getEffectiveRaceStats } from '../race/raceSystem.js';

let lobbyOpen = false;

export function setRaceLobbyOpen(open) {
  lobbyOpen = open;
}

export function isRaceLobbyOpen() {
  return lobbyOpen;
}

export function renderRaceOverlay(gameState, { onStartTier, onCheer, onTrain, onClose }) {
  const container = document.getElementById('raceOverlay');
  if (!container) return;

  const race = gameState.activeRace;
  if (!race && !lobbyOpen) {
    container.hidden = true;
    return;
  }

  container.hidden = false;
  const pet = getSelectedPet(gameState);

  if (!race) {
    const eff = getEffectiveRaceStats(pet);
    container.innerHTML = `
      <div class="micro-card">
        <div class="micro-head">
          <strong>🏁 Derby Track — ${pet.dna.name}</strong>
          <button class="tiny-btn" id="btnCloseRaceLobby">✕</button>
        </div>
        <div class="race-stat-pill">SPD ${eff.speed} · STA ${eff.stamina} · GRT ${eff.grit} · Wins ${pet.raceStats.wins}</div>
        <div class="race-tier-grid">
          ${RACE_TIERS.map(
            (t) => `
            <button class="tier-btn" data-tier="${t.id}">
              <strong>${t.label}</strong>
              <small>Entry ${t.entryFee}c</small>
              <small>1st: ${t.prizeCoins[0]}c + Rare</small>
            </button>
          `
          ).join('')}
        </div>
        <div class="micro-actions">
          <button class="teal" id="btnLobbyTrain">🏃 Run Practice Laps (+Stats)</button>
        </div>
      </div>
    `;

    document.getElementById('btnCloseRaceLobby').onclick = () => onClose();
    document.getElementById('btnLobbyTrain').onclick = () => onTrain();
    container.querySelectorAll('[data-tier]').forEach((btn) => {
      btn.onclick = () => onStartTier(btn.dataset.tier);
    });
    return;
  }

  if (race.status === 'RACING') {
    const player = race.racers.find((r) => r.isPlayer);
    const moralePct = Math.round(player?.morale || 0);
    const cooling = race.cheerCooldown > 0;

    container.innerHTML = `
      <div class="micro-card">
        <div class="micro-head">
          <strong>🏁 ${race.tierLabel} — Cheer to boost morale!</strong>
          <span>Morale: <strong>${moralePct}%</strong></span>
        </div>
        <div class="micro-timer-bg">
          <div class="micro-timer-fill" style="width:${moralePct}%;background:#2a9d8f"></div>
        </div>
        <div class="race-lanes">
          ${race.racers
            .map(
              (r) => `
            <div class="race-lane-row">
              <span>${r.isPlayer ? '⭐ ' : ''}${r.name}</span>
              <div class="bar-bg"><div class="bar-fill" style="width:${Math.round(r.progress * 100)}%;background:${r.isPlayer ? '#e76f51' : '#8d99ae'}"></div></div>
              <span>${Math.round(r.progress * 100)}%</span>
            </div>
          `
            )
            .join('')}
        </div>
        <button class="cheer-btn" id="btnCheerPet" ${cooling ? 'disabled' : ''}>
          ${cooling ? '📣 Cheering...' : '📣 CHEER! (Space)'}
        </button>
      </div>
    `;

    const btn = document.getElementById('btnCheerPet');
    if (btn) btn.onclick = () => onCheer();
    return;
  }

  // FINISHED PODIUM
  const res = race.result;
  const medal = res.place === 1 ? '🥇 1st Place!' : res.place === 2 ? '🥈 2nd Place!' : '🥉 3rd Place!';
  container.innerHTML = `
    <div class="micro-card">
      <div class="micro-head">
        <strong>${medal} — ${race.tierLabel}</strong>
        <span>+${res.payout}c</span>
      </div>
      <div class="micro-instruction">
        ${res.droppedItem ? `Rare Prize won: ${res.droppedItem.label} (added to Backpack!)` : 'Great run! Train or equip gear for even higher speed.'}
      </div>
      <div class="micro-actions">
        <button class="primary" id="btnRaceAgain">Race Again</button>
        <button id="btnRaceDone">Done</button>
      </div>
    </div>
  `;

  document.getElementById('btnRaceAgain').onclick = () => onStartTier(race.tierId);
  document.getElementById('btnRaceDone').onclick = () => onClose();
}