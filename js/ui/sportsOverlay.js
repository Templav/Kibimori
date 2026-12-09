import { playUiClick } from '../core/audio.js';
import { formatKeyLabel, getSettings } from '../core/settings.js';
import { getSelectedPet } from '../core/state.js';
import { ensureSkills } from '../progression/skills.js';
import { SPORT_DEFS, getSportChallengeCooldownLeft } from '../sports/sportsEngine.js';

let sportsLobbyOpen = false;
let courseLobbyOpen = false;
let selectedSportId = 'football';

export function setSportsLobbyOpen(open) {
  sportsLobbyOpen = open;
  if (open) courseLobbyOpen = false;
}

export function setCourseLobbyOpen(open) {
  courseLobbyOpen = open;
  if (open) sportsLobbyOpen = false;
}

export function renderSportsOverlay(gameState, {
  onStartSport,
  onSportAction,
  onStartCourse,
  onCourseAction,
  onClose
}) {
  const container = document.getElementById('sportsOverlay');
  if (!container) return;

  const sp = gameState.activeSport;
  const course = gameState.activeCourse;
  if (!sp && !course && !sportsLobbyOpen && !courseLobbyOpen) {
    container.hidden = true;
    return;
  }

  container.hidden = false;
  const pet = getSelectedPet(gameState);
  const kb = getSettings().keybinds;
  const kMove = `${formatKeyLabel(kb.moveUp)}/${formatKeyLabel(kb.moveLeft)}/${formatKeyLabel(kb.moveDown)}/${formatKeyLabel(kb.moveRight)}`;
  const kJump = formatKeyLabel(kb.jump);
  const kLight = formatKeyLabel(kb.light);
  const kHeavy = formatKeyLabel(kb.heavy);
  const sportsLvl = ensureSkills(gameState).sports?.level || 1;
  const cd = getSportChallengeCooldownLeft(gameState);
  const winsToday = gameState.sportsMeta?.challengeWinsToday || 0;
  const payoutScale = Math.round(Math.max(0.25, 1 - winsToday * 0.25) * 100);

  // --- ACTIVE OBSTACLE COURSE ---
  if (course) {
    if (course.status === 'RUNNING') {
      const p = course.runners[0];
      const pct = Math.min(100, Math.round((p.x / 2100) * 100));
      const ahead = course.runners.filter((r) => r.x > p.x).length + 1;
      container.innerHTML = `
        <div class="micro-card fighter-card">
          <div class="micro-head">
            <strong>🏃 Crown Gauntlet — Place #${ahead}/3</strong>
            <span>Progress ${pct}% · ${Math.ceil(course.timeLeft)}s</span>
          </div>
          <div class="bar-bg"><div class="bar-fill" style="width:${pct}%;background:#f15bb5"></div></div>
          <div class="fighter-deck">
            <button class="tiny-btn secondary" id="btnCourseJump">${kJump} · Jump</button>
            <button class="tiny-btn primary" id="btnCourseDive" ${p.diveCd > 0 ? 'disabled' : ''}>${kHeavy} · Dive Boost ${p.diveCd > 0 ? `(${p.diveCd.toFixed(1)}s)` : ''}</button>
            <button class="tiny-btn" id="btnCourseQuit">Quit</button>
          </div>
          <small class="empty-hint">Move: ${kMove} · Avoid swinging bumpers, slime & blinking gaps!</small>
        </div>
      `;
      document.getElementById('btnCourseJump').onclick = () => onCourseAction('jump');
      document.getElementById('btnCourseDive').onclick = () => onCourseAction('dive');
      document.getElementById('btnCourseQuit').onclick = () => onClose();
      return;
    }

    const res = course.result;
    container.innerHTML = `
      <div class="micro-card fighter-card">
        <div class="micro-head">
          <strong>${res.place === 1 ? '👑 CROWN WINNER!' : `🏃 Finished #${res.place}`}</strong>
          <span>+${res.xpGained} Sports XP${res.payout ? ` · +${res.payout}c` : ''}</span>
        </div>
        <div class="micro-instruction">${res.droppedItem ? `Rare Prize: ${res.droppedItem} added to Backpack!` : 'Great run through the Gauntlet!'}</div>
        <div class="micro-actions">
          <button class="primary" id="btnCourseAgain">Run Again</button>
          <button id="btnCourseDone">Done</button>
        </div>
      </div>
    `;
    document.getElementById('btnCourseAgain').onclick = () => onStartCourse(course.mode);
    document.getElementById('btnCourseDone').onclick = () => onClose();
    return;
  }

  // --- ACTIVE SPORT MATCH ---
  if (sp) {
    if (sp.status === 'PLAYING') {
      const scoreText =
        sp.sportId === 'pool'
          ? `Potted: ${sp.pool.sunkTargets}/5 · Shots Left: ${sp.pool.shotsLeft} · Power ${Math.round(sp.pool.power * 100)}%`
          : `${sp.p1.name} ${sp.scoreP1} — ${sp.scoreP2} ${sp.p2.name}`;

      const actionButtons =
        sp.sportId === 'pool'
          ? `<button class="primary" id="btnSportA1" ${sp.pool.moving ? 'disabled' : ''}>${kJump}/${kLight} · Strike Cue (or Click Table)</button>`
          : sp.sportId === 'football'
            ? `<button class="primary" id="btnSportA1">${kLight} · Kick</button><button class="secondary" id="btnSportA2">${kHeavy} · Dash</button>`
            : sp.sportId === 'basketball'
              ? `<button class="secondary" id="btnSportJump">${kJump} · Jump</button><button class="primary" id="btnSportA1">${kLight} · Shoot Hoop</button><button class="teal" id="btnSportA2">${kHeavy} · Steal</button>`
              : `<button class="secondary" id="btnSportJump">${kJump} · Jump</button><button class="teal" id="btnSportA1">${kLight} · Bump</button><button class="primary" id="btnSportA2">${kHeavy} · Spike</button>`;

      container.innerHTML = `
        <div class="micro-card fighter-card">
          <div class="micro-head">
            <strong>${sp.icon} ${sp.sportLabel} — ${scoreText}</strong>
            <span>${Math.ceil(sp.timeLeft)}s</span>
          </div>
          <div class="fighter-deck">
            ${actionButtons}
            <button class="tiny-btn" id="btnSportQuit">Quit</button>
          </div>
          <small class="empty-hint">${sp.sportId === 'pool' ? `Move mouse on felt to aim & click to shoot, or ${kMove} + ${kJump}. Sink 5 balls then the 8-Ball!` : `Move: ${kMove} · Custom keybinds configurable in Menu → Settings.`}</small>
        </div>
      `;

      document.getElementById('btnSportJump')?.addEventListener('click', () => onSportAction('jump'));
      document.getElementById('btnSportA1')?.addEventListener('click', () => onSportAction('light'));
      document.getElementById('btnSportA2')?.addEventListener('click', () => onSportAction('heavy'));
      document.getElementById('btnSportQuit').onclick = () => onClose();
      return;
    }

    const res = sp.result;
    container.innerHTML = `
      <div class="micro-card fighter-card">
        <div class="micro-head">
          <strong>${res.playerWon ? `🏆 ${sp.sportLabel} Victory!` : `${sp.icon} Match Complete`} (${res.summaryText})</strong>
          <span>+${res.xpGained} Sports XP${res.payout ? ` · +${res.payout}c` : ''}</span>
        </div>
        <div class="micro-instruction">${res.droppedItem ? `Bonus Trophy: ${res.droppedItem} added to Backpack!` : 'Level up Sports for stronger arena mastery!'}</div>
        <div class="micro-actions">
          <button class="primary" id="btnSportAgain">Rematch</button>
          <button id="btnSportDone">Back to Complex</button>
        </div>
      </div>
    `;
    document.getElementById('btnSportAgain').onclick = () => onStartSport(sp.sportId, sp.mode);
    document.getElementById('btnSportDone').onclick = () => onClose();
    return;
  }

  // --- OBSTACLE COURSE LOBBY ---
  if (courseLobbyOpen) {
    container.innerHTML = `
      <div class="micro-card fighter-card">
        <div class="micro-head">
          <strong>🏃 Crown Gauntlet — ${pet.dna.name} (Sports Lvl ${sportsLvl})</strong>
          <button class="tiny-btn" id="btnCloseSportLobby">✕</button>
        </div>
        <p class="shop-desc">Fall Guys-style obstacle dash! Dodge swinging bumpers, hop across blinking tiles & slime zones, hit bounce pads, and grab the Crown first.</p>
        <div class="micro-actions">
          <button class="teal" id="btnCoursePractice">🏃 Practice Run (Free)</button>
          <button class="primary" id="btnCourseChallenge" ${cd > 0 ? 'disabled' : ''}>
            ${cd > 0 ? `⏳ Challenge (${cd}s)` : `👑 Challenge (20c → ${Math.round(55 * (payoutScale / 100))}c + Rare)`}
          </button>
        </div>
        <small class="empty-hint">Keys: ${kMove} Move · ${kJump} Jump · ${kHeavy} Dive Boost (rebindable in Settings).</small>
      </div>
    `;
    document.getElementById('btnCloseSportLobby').onclick = () => onClose();
    document.getElementById('btnCoursePractice').onclick = () => onStartCourse('practice');
    document.getElementById('btnCourseChallenge').onclick = () => onStartCourse('challenge');
    return;
  }

  // --- SPORTS COMPLEX LOBBY ---
  const activeDef = SPORT_DEFS.find((s) => s.id === selectedSportId) || SPORT_DEFS[0];
  container.innerHTML = `
    <div class="micro-card fighter-card">
      <div class="micro-head">
        <strong>⚽ Sports Complex — ${pet.dna.name} (Sports Lvl ${sportsLvl})</strong>
        <button class="tiny-btn" id="btnCloseSportLobby">✕</button>
      </div>
      <div class="filter-row">
        ${SPORT_DEFS.map(
          (s) => `<button class="tiny-btn ${selectedSportId === s.id ? 'active' : ''}" data-sport-pick="${s.id}">${s.icon} ${s.label}</button>`
        ).join('')}
      </div>
      <p class="shop-desc">${activeDef.desc}</p>
      <div class="micro-actions">
        <button class="teal" id="btnSportPractice">🎾 Practice Mode (Free)</button>
        <button class="primary" id="btnSportChallenge" ${cd > 0 ? 'disabled' : ''}>
          ${cd > 0 ? `⏳ Challenge (${cd}s)` : `🏆 Challenge (${activeDef.entryFee}c → ${Math.round(activeDef.basePrize * (payoutScale / 100))}c)`}
        </button>
      </div>
      <small class="empty-hint">Anti-exploit guard: Challenge Mode has a 40s cooldown &amp; daily diminishing returns; Practice Mode is always free!</small>
    </div>
  `;

  container.querySelectorAll('[data-sport-pick]').forEach((btn) => {
    btn.onclick = () => {
      playUiClick(540);
      selectedSportId = btn.dataset.sportPick;
      renderSportsOverlay(gameState, { onStartSport, onSportAction, onStartCourse, onCourseAction, onClose });
    };
  });
  document.getElementById('btnCloseSportLobby').onclick = () => onClose();
  document.getElementById('btnSportPractice').onclick = () => onStartSport(selectedSportId, 'practice');
  document.getElementById('btnSportChallenge').onclick = () => onStartSport(selectedSportId, 'challenge');
}