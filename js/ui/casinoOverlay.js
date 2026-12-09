import { playUiCue } from '../core/audio.js';
import {
  ROULETTE_BETS,
  ensureCasinoState,
  getCasinoLimits,
  refreshDerbyLineup,
  spinRoulette,
  spinSlots,
  startDerbyWager
} from '../casino/casinoEngine.js';

let casinoOpen = false;
let currentBet = 10;

export function setCasinoOpen(open) {
  casinoOpen = open;
}

export function isCasinoOpen() {
  return casinoOpen;
}

export function renderCasinoOverlay(gameState, { onStateChanged, onClose }) {
  const container = document.getElementById('casinoOverlay');
  if (!container) return;

  if (!casinoOpen) {
    container.hidden = true;
    return;
  }

  container.hidden = false;
  const cas = ensureCasinoState(gameState);
  const limits = getCasinoLimits(gameState);
  currentBet = Math.max(5, Math.min(limits.maxBet, currentBet));

  const betChips = [5, 10, 20, 35, 50].filter((c) => c <= limits.maxBet);
  if (!betChips.includes(limits.maxBet)) betChips.push(limits.maxBet);

  let inner = '';
  if (cas.tab === 'slots') {
    inner = `
      <div class="micro-instruction">${cas.slots.lastMsg}</div>
      <div class="micro-actions">
        <button class="primary" id="btnSpinSlots" ${cas.slots.spinning ? 'disabled' : ''}>
          ${cas.slots.spinning ? '🎰 Spinning...' : `🎰 Pull Lever (${currentBet}c)`}
        </button>
        <small class="empty-hint">2-Match: 1.25× · 3×🍒: 2.5× · 3×⭐: 6.5× · 3×💎: 9× · 3×👑: 12× + Ribbon</small>
      </div>
    `;
  } else if (cas.tab === 'roulette') {
    inner = `
      <div class="filter-row">
        ${ROULETTE_BETS.map(
          (b) => `<button class="tiny-btn ${cas.roulette.betType === b.id ? 'active' : ''}" data-rbet="${b.id}">${b.label}</button>`
        ).join('')}
      </div>
      <div class="micro-instruction">${cas.roulette.lastMsg}</div>
      <div class="micro-actions">
        <button class="primary" id="btnSpinRoulette" ${cas.roulette.spinning ? 'disabled' : ''}>
          ${cas.roulette.spinning ? '🎡 Wheel Spinning...' : `🎡 Spin Roulette (${currentBet}c)`}
        </button>
      </div>
    `;
  } else {
    const lineup = cas.derby.lineup || [];
    if (!cas.derby.pickedId && lineup[0]) cas.derby.pickedId = lineup[0].id;
    inner = `
      <div class="filter-row">
        ${lineup
          .map(
            (e) => `<button class="tiny-btn ${cas.derby.pickedId === e.id ? 'active' : ''}" data-dpick="${e.id}">🐾 ${e.name} · ${e.odds}×</button>`
          )
          .join('')}
      </div>
      <div class="micro-instruction">${cas.derby.lastMsg}</div>
      <div class="micro-actions">
        <button class="primary" id="btnBetDerby" ${cas.derby.running ? 'disabled' : ''}>
          ${cas.derby.running ? '🏇 Racing...' : `🏇 Place Wager (${currentBet}c)`}
        </button>
        <button class="tiny-btn" id="btnRefreshPaddock" ${cas.derby.running ? 'disabled' : ''}>🔄 New Heat</button>
      </div>
    `;
  }

  container.innerHTML = `
    <div class="micro-card fighter-card">
      <div class="micro-head">
        <strong>🎰 Starlight Casino ${limits.vipBuilt ? '(VIP Built!)' : ''} · Coins: ${gameState.coins}c</strong>
        <button class="tiny-btn" id="btnCloseCasino">✕</button>
      </div>

      <div class="filter-row">
        <button class="tiny-btn ${cas.tab === 'slots' ? 'active' : ''}" data-ctab="slots">🎰 Slots</button>
        <button class="tiny-btn ${cas.tab === 'roulette' ? 'active' : ''}" data-ctab="roulette">🎡 Roulette</button>
        <button class="tiny-btn ${cas.tab === 'derby' ? 'active' : ''}" data-ctab="derby">🏇 Derby Bets</button>
        <span style="margin-left:auto;font-size:0.7rem;color:#6e665e;">
          Wagers: <strong>${limits.wagersLeft}</strong> left · Net Cap: <strong>${limits.netProfitToday}/${limits.dailyProfitCap}c</strong>
        </span>
      </div>

      <div class="filter-row">
        <small style="font-weight:700;">Bet:</small>
        ${betChips.map((amt) => `<button class="tiny-btn ${currentBet === amt ? 'secondary' : ''}" data-chip="${amt}">${amt}c</button>`).join('')}
        <small class="empty-hint">(Max ${limits.maxBet}c scales with Skill Level)</small>
      </div>

      ${inner}
    </div>
  `;

  document.getElementById('btnCloseCasino').onclick = () => {
    playUiCue('press');
    onClose();
  };

  container.querySelectorAll('[data-ctab]').forEach((btn) => {
    btn.onclick = () => {
      playUiCue('select');
      cas.tab = btn.dataset.ctab;
      if (cas.tab === 'derby' && !cas.derby.running) refreshDerbyLineup(gameState);
      renderCasinoOverlay(gameState, { onStateChanged, onClose });
    };
  });

  container.querySelectorAll('[data-chip]').forEach((btn) => {
    btn.onclick = () => {
      playUiCue('press');
      currentBet = Number(btn.dataset.chip);
      renderCasinoOverlay(gameState, { onStateChanged, onClose });
    };
  });

  container.querySelectorAll('[data-rbet]').forEach((btn) => {
    btn.onclick = () => {
      playUiCue('select');
      cas.roulette.betType = btn.dataset.rbet;
      renderCasinoOverlay(gameState, { onStateChanged, onClose });
    };
  });

  container.querySelectorAll('[data-dpick]').forEach((btn) => {
    btn.onclick = () => {
      playUiCue('select');
      cas.derby.pickedId = btn.dataset.dpick;
      renderCasinoOverlay(gameState, { onStateChanged, onClose });
    };
  });

  document.getElementById('btnSpinSlots')?.addEventListener('click', () => {
    const res = spinSlots(gameState, currentBet);
    if (!res.ok) { playUiCue('error'); cas.slots.lastMsg = res.reason; }
    onStateChanged();
  });

  document.getElementById('btnSpinRoulette')?.addEventListener('click', () => {
    const res = spinRoulette(gameState, cas.roulette.betType, currentBet);
    if (!res.ok) { playUiCue('error'); cas.roulette.lastMsg = res.reason; }
    onStateChanged();
  });

  document.getElementById('btnBetDerby')?.addEventListener('click', () => {
    const res = startDerbyWager(gameState, cas.derby.pickedId, currentBet);
    if (!res.ok) { playUiCue('error'); cas.derby.lastMsg = res.reason; }
    onStateChanged();
  });

  document.getElementById('btnRefreshPaddock')?.addEventListener('click', () => {
    playUiCue('press');
    refreshDerbyLineup(gameState);
    renderCasinoOverlay(gameState, { onStateChanged, onClose });
  });
}