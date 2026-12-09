import { playUiClick } from '../core/audio.js';
import { getSelectedPet } from '../core/state.js';
import {
  ensurePetCombat,
  getAbilityById,
  getUltimateById,
  getUnlockedAbilities,
  getUnlockedUltimates,
  setPetLoadout
} from '../combat/abilities.js';
import { BOT_DIFFICULTIES, getChallengeCooldownLeft } from '../combat/fighterEngine.js';
import { ensureSkills } from '../progression/skills.js';

let lobbyOpen = false;
let selectedDiff = 'chill';

export function setFighterLobbyOpen(open) {
  lobbyOpen = open;
}

export function isFighterLobbyOpen() {
  return lobbyOpen;
}

export function renderFighterOverlay(gameState, { onStartMatch, onAction, onMove, onClose, onSave }) {
  const container = document.getElementById('fighterOverlay');
  if (!container) return;

  const spar = gameState.activeSpar;
  if (!spar && !lobbyOpen) {
    container.hidden = true;
    return;
  }

  container.hidden = false;
  const pet = getSelectedPet(gameState);
  const combat = ensurePetCombat(pet);
  const combatLvl = ensureSkills(gameState).combat?.level || 1;

  // 1. LOBBY + CUSTOM ABILITY LOADOUT
  if (!spar) {
    const abs = getUnlockedAbilities(gameState);
    const ults = getUnlockedUltimates(gameState);
    const diff = BOT_DIFFICULTIES.find((d) => d.id === selectedDiff) || BOT_DIFFICULTIES[0];
    const cd = getChallengeCooldownLeft(gameState);
    const winsToday = gameState.combatMeta?.challengeWinsToday || 0;
    const payoutScale = Math.round(Math.max(0.25, 1 - winsToday * 0.25) * 100);

    container.innerHTML = `
      <div class="micro-card fighter-card">
        <div class="micro-head">
          <strong>🥊 Sparring Dojo — ${pet.dna.name} (Combat Lvl ${combatLvl} · ${combat.wins}W)</strong>
          <button class="tiny-btn" id="btnCloseFightLobby">✕</button>
        </div>

        <div class="fighter-loadout-grid">
          <label>
            <small>Ability 1 (U)</small>
            <select id="selAb1" class="tiny-select">
              ${abs.map((a) => `<option value="${a.id}" ${combat.ability1 === a.id ? 'selected' : ''} ${a.unlocked ? '' : 'disabled'}>${a.icon} ${a.name}${a.unlocked ? '' : ` (Lvl ${a.unlockLevel})`}</option>`).join('')}
            </select>
          </label>
          <label>
            <small>Ability 2 (I)</small>
            <select id="selAb2" class="tiny-select">
              ${abs.map((a) => `<option value="${a.id}" ${combat.ability2 === a.id ? 'selected' : ''} ${a.unlocked ? '' : 'disabled'}>${a.icon} ${a.name}${a.unlocked ? '' : ` (Lvl ${a.unlockLevel})`}</option>`).join('')}
            </select>
          </label>
          <label>
            <small>Ultimate (O)</small>
            <select id="selUlt" class="tiny-select">
              ${ults.map((u) => `<option value="${u.id}" ${combat.ultimate === u.id ? 'selected' : ''} ${u.unlocked ? '' : 'disabled'}>${u.icon} ${u.name}${u.unlocked ? '' : ` (Lvl ${u.unlockLevel})`}</option>`).join('')}
            </select>
          </label>
        </div>

        <div class="filter-row">
          ${BOT_DIFFICULTIES.map(
            (d) => `<button class="tiny-btn ${selectedDiff === d.id ? 'active' : ''}" data-diff="${d.id}">${d.label}</button>`
          ).join('')}
        </div>

        <div class="micro-actions">
          <button class="teal" id="btnStartPractice">🥋 Practice Spar (Free)</button>
          <button class="primary" id="btnStartChallenge" ${cd > 0 ? 'disabled' : ''}>
            ${cd > 0 ? `⏳ Challenge (${cd}s)` : `🏆 Challenge (${diff.entryFee}c → ${Math.round(diff.basePrize * (payoutScale / 100))}c)`}
          </button>
        </div>
        <small class="empty-hint">Controls: A/D Move · W/Space Jump · J Light · K Heavy · L Block/Parry (220ms gold flash!) · U/I Abilities · O Ultimate. Friendly bouts only!</small>
      </div>
    `;

    const syncLoadout = () => {
      setPetLoadout(gameState, pet, {
        ability1: document.getElementById('selAb1').value,
        ability2: document.getElementById('selAb2').value,
        ultimate: document.getElementById('selUlt').value
      });
      if (onSave) onSave();
    };
    document.getElementById('selAb1').onchange = syncLoadout;
    document.getElementById('selAb2').onchange = syncLoadout;
    document.getElementById('selUlt').onchange = syncLoadout;

    container.querySelectorAll('[data-diff]').forEach((btn) => {
      btn.onclick = () => {
        playUiClick(540);
        selectedDiff = btn.dataset.diff;
        renderFighterOverlay(gameState, { onStartMatch, onAction, onMove, onClose, onSave });
      };
    });

    document.getElementById('btnCloseFightLobby').onclick = () => onClose();
    document.getElementById('btnStartPractice').onclick = () => onStartMatch('practice', selectedDiff);
    document.getElementById('btnStartChallenge').onclick = () => onStartMatch('challenge', selectedDiff);
    return;
  }

  // 2. LIVE FIGHTING HUD + CLICKABLE MOVE DECK
  if (spar.status === 'FIGHTING') {
    const [p1, p2] = spar.fighters;
    const ab1 = getAbilityById(p1.loadout.ability1);
    const ab2 = getAbilityById(p1.loadout.ability2);
    const ult = getUltimateById(p1.loadout.ultimate);

    container.innerHTML = `
      <div class="micro-card fighter-card">
        <div class="fighter-hud-bars">
          <div class="f-bar-side">
            <div class="stat-label"><span>⭐ ${p1.name}</span><span>${Math.round(p1.hp)}%</span></div>
            <div class="bar-bg"><div class="bar-fill" style="width:${p1.hp}%;background:#2a9d8f"></div></div>
            <div class="stat-label"><small>Guard ${Math.round(p1.guard)}%</small><small>⚡ Ult ${Math.round(p1.meter)}%</small></div>
            <div class="bar-bg"><div class="bar-fill" style="width:${p1.meter}%;background:${p1.meter >= 100 ? '#f4d35e' : '#4ea8de'}"></div></div>
          </div>

          <div class="f-timer-box">${Math.ceil(spar.timeLeft)}s</div>

          <div class="f-bar-side">
            <div class="stat-label"><span>${p2.name}</span><span>${Math.round(p2.hp)}%</span></div>
            <div class="bar-bg"><div class="bar-fill" style="width:${p2.hp}%;background:#e76f51"></div></div>
            <div class="stat-label"><small>Guard ${Math.round(p2.guard)}%</small><small>Ult ${Math.round(p2.meter)}%</small></div>
            <div class="bar-bg"><div class="bar-fill" style="width:${p2.meter}%;background:#c77dff"></div></div>
          </div>
        </div>

        <div class="fighter-deck">
          <button class="tiny-btn" id="faLight">J · Light</button>
          <button class="tiny-btn" id="faHeavy">K · Heavy</button>
          <button class="tiny-btn secondary" id="faParry">L · Parry/Block</button>
          <button class="tiny-btn" id="faAb1" ${p1.cd1 > 0 ? 'disabled' : ''}>U · ${ab1.icon} ${p1.cd1 > 0 ? `${p1.cd1.toFixed(1)}s` : ab1.name}</button>
          <button class="tiny-btn" id="faAb2" ${p1.cd2 > 0 ? 'disabled' : ''}>I · ${ab2.icon} ${p1.cd2 > 0 ? `${p1.cd2.toFixed(1)}s` : ab2.name}</button>
          <button class="tiny-btn ${p1.meter >= 100 ? 'primary' : ''}" id="faUlt" ${p1.meter < 100 ? 'disabled' : ''}>O · ${ult.icon} ${ult.name}</button>
        </div>
      </div>
    `;

    document.getElementById('faLight').onclick = () => onAction('light');
    document.getElementById('faHeavy').onclick = () => onAction('heavy');
    document.getElementById('faParry').onclick = () => onAction('parry_tap');
    document.getElementById('faAb1').onclick = () => onAction('ability1');
    document.getElementById('faAb2').onclick = () => onAction('ability2');
    document.getElementById('faUlt').onclick = () => onAction('ultimate');
    return;
  }

  // 3. FRIENDLY POST-MATCH PODIUM
  const res = spar.result;
  container.innerHTML = `
    <div class="micro-card fighter-card">
      <div class="micro-head">
        <strong>${res.playerWon ? '🏆 Friendly Victory!' : '⭐ Good Spar!'} — ${res.reasonText}</strong>
        <span>+${res.xpGained} Combat XP${res.payout ? ` · +${res.payout}c` : ''}</span>
      </div>
      <div class="micro-instruction">
        ${res.droppedItem ? `Bonus Trophy: ${res.droppedItem} added to Backpack!` : 'Both pets shook paws! Level up Combat to unlock more customizable abilities.'}
      </div>
      <div class="micro-actions">
        <button class="primary" id="btnSparRematch">Rematch</button>
        <button id="btnSparDone">Back to Dojo</button>
      </div>
    </div>
  `;

  document.getElementById('btnSparRematch').onclick = () => onStartMatch(spar.mode, spar.difficultyId);
  document.getElementById('btnSparDone').onclick = () => onClose();
}