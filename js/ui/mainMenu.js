import { UI_SFX_PACKS, applyAudioSettings, playUiClick } from '../core/audio.js';
import { downloadSaveFile } from '../core/state.js';
import { showBackendPendingModal } from './backendPendingModal.js';
import { CREDITS_DATA } from '../core/creditsData.js';
import {
  DEFAULT_KEYBINDS,
  KEYBIND_META,
  formatKeyLabel,
  getSettings,
  saveSettings
} from '../core/settings.js';

// --- Backend-gated stubs ---
const getCurrentUser = () => null;
const signUpAccount = () => ({ ok: false, pending: true });
const signInAccount = () => ({ ok: false, pending: true });
const signOutAccount = () => ({ ok: false, pending: true });
const getRecoveryHint = () => ({ ok: false, pending: true });
// --- End backend-gated stubs ---

const FEEDBACK_STORAGE_KEY = 'kibimori_feedback_v1';
const FEEDBACK_META_KEY = 'kibimori_feedback_meta_v1';
const GAME_VERSION = '0.5.2-test';
const REPORT_COOLDOWN_SEC = 45;
const MAX_REPORTS_PER_HOUR = 5;

function loadSavedFeedback() {
  try {
    const raw = localStorage.getItem(FEEDBACK_STORAGE_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function getFeedbackAntiSpamState() {
  try {
    const raw = localStorage.getItem(FEEDBACK_META_KEY);
    const parsed = raw ? JSON.parse(raw) : {};
    const now = Date.now();
    const recentTimestamps = Array.isArray(parsed.timestamps)
      ? parsed.timestamps.filter((t) => now - t < 3600_000)
      : [];
    const lastSentAt = recentTimestamps[0] || 0;
    const cooldownLeft = Math.max(0, Math.ceil(REPORT_COOLDOWN_SEC - (now - lastSentAt) / 1000));
    return {
      recentTimestamps,
      cooldownLeft,
      hourlyRemaining: Math.max(0, MAX_REPORTS_PER_HOUR - recentTimestamps.length),
      lastHash: parsed.lastHash || ''
    };
  } catch {
    return { recentTimestamps: [], cooldownLeft: 0, hourlyRemaining: MAX_REPORTS_PER_HOUR, lastHash: '' };
  }
}

function recordFeedbackAntiSpam(timestamps, hash) {
  try {
    localStorage.setItem(FEEDBACK_META_KEY, JSON.stringify({ timestamps, lastHash: hash }));
  } catch {
    // Ignore
  }
}

function saveFeedbackEntry(entry) {
  const list = loadSavedFeedback();
  list.unshift(entry);
  if (list.length > 25) list.length = 25;
  try {
    localStorage.setItem(FEEDBACK_STORAGE_KEY, JSON.stringify(list));
  } catch {
    // Ignore quota errors
  }
  return list;
}

function formatDiagnosticReport({ category, summary, steps, playerName }) {
  const curScene = document.getElementById('mapSelect')?.value || 'overworld';
  const hudClock = document.getElementById('hudClock')?.textContent || 'Unknown';
  const hudCoins = document.getElementById('hudCoins')?.textContent || 'Unknown';
  const ua = typeof navigator !== 'undefined' ? navigator.userAgent : 'Unknown';

  return [
    `### Kibimori Playtest Report (${GAME_VERSION})`,
    `- **Type:** ${category}`,
    `- **Player:** ${playerName || 'Guest'}`,
    `- **Time:** ${new Date().toISOString()}`,
    `- **Map:** ${curScene}`,
    `- **State:** ${hudClock} | ${hudCoins}`,
    `- **Summary:** ${summary}`,
    steps ? `- **Details:** ${steps}` : null,
    `- **Browser:** ${ua}`
  ].filter(Boolean).join('\n');
}

export function setupMainMenu({
  multiplayer,
  onEnterWorld,
  onNewWorld,
  onAuthChanged,
  onSettingsChanged
}) {
  const overlay = document.getElementById('mainMenuOverlay');
  const panel = document.getElementById('menuPanelBody');
  const roomBadge = document.getElementById('hudRoomBadge');

  let view = 'home'; // 'home' | 'signin' | 'signup' | 'play' | 'host' | 'join' | 'settings' | 'credits' | 'feedback'
  let settingsSubTab = 'general';
  let listeningBindId = null;
  let draftKeybinds = null;
  let hasEnteredOnce = false;
  let feedback = '';
  let lastFormattedReport = '';

  function cancelKeyListen() {
    listeningBindId = null;
  }

  function updateRoomBadge() {
    if (!roomBadge) return;
    const sess = multiplayer.getSession();
    const user = getCurrentUser();
    if (sess.mode === 'solo' && !user) {
      roomBadge.hidden = true;
    } else if (sess.mode !== 'solo') {
      roomBadge.hidden = false;
      roomBadge.textContent = `🌐 ${sess.roomCode} (${1 + sess.peers.length})`;
    } else {
      roomBadge.hidden = false;
      roomBadge.textContent = `👤 ${user.username}`;
    }
  }

  function closeMenu() {
    cancelKeyListen();
    hasEnteredOnce = true;
    overlay.hidden = true;
    updateRoomBadge();
    if (onEnterWorld) onEnterWorld();
  }

  function openMenu(targetView = 'home') {
    cancelKeyListen();
    view = targetView;
    draftKeybinds = { ...getSettings().keybinds };
    feedback = '';
    overlay.hidden = false;
    render();
  }

  window.addEventListener('keydown', (e) => {
    if (!listeningBindId || overlay.hidden || view !== 'settings') return;
    e.preventDefault();
    e.stopPropagation();

    if (e.key === 'Escape') {
      listeningBindId = null;
      render();
      return;
    }

    const normalized = e.key === ' ' ? ' ' : e.key.toLowerCase();
    const prevKey = draftKeybinds[listeningBindId];
    for (const [kId, val] of Object.entries(draftKeybinds)) {
      if (kId !== listeningBindId && val === normalized) {
        draftKeybinds[kId] = prevKey;
      }
    }
    draftKeybinds[listeningBindId] = normalized;
    listeningBindId = null;
    playUiClick(640);
    render();
  }, true);

  function render() {
    const user = getCurrentUser();

    if (view === 'home') {
      panel.innerHTML = `
        <div class="menu-brand">
          <div class="menu-logo">🏝️ Kibimori</div>
          <p class="menu-tagline">${CREDITS_DATA.tagline}</p>
        </div>

        <div class="account-strip">
          <span>👤 Playing as <strong>Guest</strong> <small>(Accounts &amp; cloud saves coming soon)</small></span>
          <div style="display:flex;gap:6px;flex-wrap:wrap;">
            <button type="button" class="tiny-btn primary backend-pending-btn" id="mmGoSignIn">Sign In</button>
            <button type="button" class="tiny-btn secondary backend-pending-btn" id="mmGoSignUp">Sign Up</button>
            <button type="button" class="tiny-btn secondary" id="mmDownloadSave">💾 Download Save</button>
          </div>
        </div>

        <div class="menu-btn-stack">
          ${hasEnteredOnce ? `<button class="primary menu-big-btn" id="mmResume">▶ Resume Island</button>` : ''}
          <button class="${hasEnteredOnce ? 'teal' : 'primary'} menu-big-btn" id="mmPlay">🎮 Play</button>
          <button class="menu-big-btn" id="mmSettings">⚙️ Settings (Video, Audio &amp; Keybinds)</button>
          <button type="button" class="secondary menu-big-btn backend-pending-btn" id="mmFeedback">🐞 Report Bug / Feedback</button>
          <button class="menu-big-btn" id="mmCredits">📜 Credits</button>
        </div>
        <div class="menu-foot-tip">v${GAME_VERSION} · Progress is saved automatically per account.</div>
      `;

      document.getElementById('mmResume')?.addEventListener('click', () => { playUiClick(600); closeMenu(); });
      document.getElementById('mmGoSignIn')?.addEventListener('click', () => showBackendPendingModal('Sign In'));
      document.getElementById('mmGoSignUp')?.addEventListener('click', () => showBackendPendingModal('Sign Up'));
      document.getElementById('mmSignOut')?.addEventListener('click', () => {
        playUiClick(460);
        signOutAccount();
        updateRoomBadge();
        if (onAuthChanged) onAuthChanged(null);
        render();
      });
      document.getElementById('mmPlay').onclick = () => { playUiClick(560); view = 'play'; feedback = ''; render(); };
      document.getElementById('mmSettings').onclick = () => {
        playUiClick(520);
        draftKeybinds = { ...getSettings().keybinds };
        settingsSubTab = 'general';
        view = 'settings';
        feedback = '';
        render();
      };
      document.getElementById('mmFeedback')?.addEventListener('click', () => showBackendPendingModal('Bug / Feedback Report'));
      document.getElementById('mmCredits').onclick = () => { playUiClick(520); view = 'credits'; feedback = ''; render(); };
      document.getElementById('mmPendingSignIn')?.addEventListener('click', () => showBackendPendingModal('Sign In'));
      document.getElementById('mmPendingSignUp')?.addEventListener('click', () => showBackendPendingModal('Sign Up'));
      document.getElementById('mmFeedback')?.addEventListener('click', () => showBackendPendingModal('Bug / Feedback Report'));
      return;
    }

    if (view === 'signin') {
      panel.innerHTML = `
        <div class="menu-sub-head">
          <button class="tiny-btn" id="mmBack">← Back</button>
          <h3>🔑 Sign In</h3>
        </div>
        <form class="menu-form" id="formSignIn">
          <label for="siIdent">Username or Recovery Email</label>
          <input type="text" id="siIdent" autocomplete="username" placeholder="username or email@example.com" required />

          <label for="siPass">Password</label>
          <input type="password" id="siPass" autocomplete="current-password" placeholder="Enter your password" required />

          ${feedback ? `<div class="feedback-banner">${feedback}</div>` : ''}

          <div class="menu-card-actions">
            <button type="submit" class="primary menu-big-btn" style="flex:1;">Sign In</button>
            <button type="button" class="tiny-btn" id="btnRecoveryHint">Forgot / Recovery Hint</button>
          </div>
          <small class="menu-hint">Need an account? <a href="#" id="linkToSignUp">Create one on the Sign Up page</a>.</small>
        </form>
      `;

      document.getElementById('mmBack').onclick = () => { playUiClick(460); view = 'home'; render(); };
      document.getElementById('linkToSignUp').onclick = (e) => { e.preventDefault(); view = 'signup'; feedback = ''; render(); };
      document.getElementById('btnRecoveryHint').onclick = () => {
        const res = getRecoveryHint(document.getElementById('siIdent').value);
        feedback = res.ok ? res.message : res.reason;
        render();
      };
      document.getElementById('formSignIn').onsubmit = async (e) => {
        e.preventDefault();
        const res = await signInAccount({
          identifier: document.getElementById('siIdent').value,
          password: document.getElementById('siPass').value
        });
        if (!res.ok) {
          playUiClick(300);
          feedback = res.reason;
          render();
          return;
        }
        playUiClick(650);
        updateRoomBadge();
        if (onAuthChanged) onAuthChanged(res.user);
        view = 'home';
        render();
      };
      return;
    }

    if (view === 'signup') {
      panel.innerHTML = `
        <div class="menu-sub-head">
          <button class="tiny-btn" id="mmBack">← Back</button>
          <h3>✨ Create Account (Sign Up)</h3>
        </div>
        <form class="menu-form" id="formSignUp">
          <label for="suEmail">Recovery Email</label>
          <input type="email" id="suEmail" autocomplete="email" placeholder="you@example.com (for account recovery)" required />

          <label for="suUser">Username</label>
          <input type="text" id="suUser" maxlength="16" autocomplete="username" placeholder="3–16 chars (letters, numbers, _)" required />

          <label for="suPass">Password</label>
          <input type="password" id="suPass" minlength="6" autocomplete="new-password" placeholder="At least 6 characters" required />

          <label for="suConfirm">Confirm Password</label>
          <input type="password" id="suConfirm" minlength="6" autocomplete="new-password" placeholder="Re-enter password" required />

          ${feedback ? `<div class="feedback-banner">${feedback}</div>` : ''}

          <button type="submit" class="primary menu-big-btn">Create Account &amp; Save Progress</button>
          <small class="menu-hint">Already have an account? <a href="#" id="linkToSignIn">Sign In here</a>.</small>
        </form>
      `;

      document.getElementById('mmBack').onclick = () => { playUiClick(460); view = 'home'; render(); };
      document.getElementById('linkToSignIn').onclick = (e) => { e.preventDefault(); view = 'signin'; feedback = ''; render(); };
      document.getElementById('formSignUp').onsubmit = async (e) => {
        e.preventDefault();
        const res = await signUpAccount({
          email: document.getElementById('suEmail').value,
          username: document.getElementById('suUser').value,
          password: document.getElementById('suPass').value,
          confirmPassword: document.getElementById('suConfirm').value
        });
        if (!res.ok) {
          playUiClick(300);
          feedback = res.reason;
          render();
          return;
        }
        playUiClick(680);
        updateRoomBadge();
        if (onAuthChanged) onAuthChanged(res.user);
        view = 'home';
        render();
      };
      return;
    }

    if (view === 'feedback') {
      const saved = loadSavedFeedback();
      const spam = getFeedbackAntiSpamState();
      const defaultName = user?.username || multiplayer.getSession().nickname || '';
      const locked = spam.cooldownLeft > 0 || spam.hourlyRemaining <= 0;

      panel.innerHTML = `
        <div class="menu-sub-head">
          <button class="tiny-btn" id="mmBack">← Back</button>
          <h3>🐞 Report Bug / Feedback</h3>
        </div>
        <div class="menu-form">
          <div class="settings-grid">
            <div class="form-field">
              <label for="fbCategory">Category</label>
              <select id="fbCategory">
                <option value="Bug Report">🐞 Bug / Glitch</option>
                <option value="Balance & Economy">⚖️ Balance &amp; Economy</option>
                <option value="Feature Idea">💡 Feature Idea</option>
                <option value="Art & Audio">🎨 Art &amp; Audio</option>
              </select>
            </div>
            <div class="form-field">
              <label for="fbAuthor">Player Name</label>
              <input type="text" id="fbAuthor" maxlength="20" placeholder="Your name" value="${defaultName}" />
            </div>
          </div>

          <label for="fbSummary">Summary (10–140 characters)</label>
          <input type="text" id="fbSummary" maxlength="140" placeholder="Briefly describe the bug or suggestion..." />

          <label for="fbSteps">Details / Steps (Optional)</label>
          <textarea id="fbSteps" rows="3" maxlength="500" placeholder="Which map or mini-game were you in?" style="padding:8px;border:1.5px solid var(--border);border-radius:8px;font-size:0.78rem;resize:vertical;"></textarea>

          ${feedback ? `<div class="feedback-banner">${feedback}</div>` : ''}

          <div class="menu-card-actions">
            <button class="primary" id="btnSubmitFeedback" ${locked ? 'disabled' : ''}>
              ${spam.cooldownLeft > 0 ? `⏳ Wait ${spam.cooldownLeft}s` : spam.hourlyRemaining <= 0 ? 'Hourly limit reached' : '💾 Save & Copy Report'}
            </button>
            ${lastFormattedReport ? `<button class="teal" id="btnCopyLastReport">📋 Copy Report</button>` : ''}
          </div>
          <small class="menu-hint">Rate-limited (${spam.hourlyRemaining}/${MAX_REPORTS_PER_HOUR} reports left this hour) to prevent spam.</small>

          ${
            saved.length
              ? `
                <details style="margin-top:4px;">
                  <summary style="cursor:pointer;font-size:0.76rem;font-weight:700;">View Your Saved Reports (${saved.length})</summary>
                  <div class="credits-scroll" style="max-height:115px;margin-top:6px;">
                    ${saved
                      .slice(0, 5)
                      .map(
                        (item) => `
                        <div class="credit-block" style="padding:6px 10px;">
                          <div style="display:flex;justify-content:space-between;font-size:0.72rem;color:var(--muted);">
                            <strong>${item.category}</strong>
                            <span>${item.scene}</span>
                          </div>
                          <div style="font-size:0.76rem;margin-top:2px;">${item.summary}</div>
                        </div>
                      `
                      )
                      .join('')}
                  </div>
                </details>
              `
              : ''
          }
        </div>
      `;

      document.getElementById('mmBack').onclick = () => { playUiClick(460); view = 'home'; render(); };

      document.getElementById('btnSubmitFeedback').onclick = () => {
        const curSpam = getFeedbackAntiSpamState();
        if (curSpam.cooldownLeft > 0) {
          feedback = `Please wait ${curSpam.cooldownLeft}s before submitting another report.`;
          render();
          return;
        }
        if (curSpam.hourlyRemaining <= 0) {
          feedback = 'Hourly report limit reached (5/hr). Try again later!';
          render();
          return;
        }

        const category = document.getElementById('fbCategory').value;
        const playerName = document.getElementById('fbAuthor').value.trim();
        const summary = document.getElementById('fbSummary').value.trim();
        const steps = document.getElementById('fbSteps').value.trim();
        const scene = document.getElementById('mapSelect')?.value || 'overworld';

        if (summary.length < 10) {
          playUiClick(300);
          feedback = 'Please write at least 10 characters so we can understand the issue.';
          render();
          return;
        }
        if (/(.)\1{6,}/.test(summary)) {
          playUiClick(300);
          feedback = 'Please avoid repeated spam characters.';
          render();
          return;
        }

        const msgHash = `${category}:${summary.toLowerCase()}`;
        if (msgHash === curSpam.lastHash) {
          playUiClick(300);
          feedback = 'Duplicate report blocked — you already submitted this exact message.';
          render();
          return;
        }

        const formatted = formatDiagnosticReport({ category, summary, steps, playerName });
        lastFormattedReport = formatted;
        recordFeedbackAntiSpam([Date.now(), ...curSpam.recentTimestamps], msgHash);
        saveFeedbackEntry({
          id: `fb_${Date.now().toString(36)}`,
          category,
          playerName: playerName || 'Guest',
          summary,
          steps,
          scene,
          formatted,
          createdAt: Date.now()
        });

        navigator.clipboard?.writeText(formatted).catch(() => {});
        playUiClick(660);
        feedback = 'Report saved & copied to clipboard!';
        render();
      };

      document.getElementById('btnCopyLastReport')?.addEventListener('click', () => {
        if (!lastFormattedReport) return;
        navigator.clipboard?.writeText(lastFormattedReport).catch(() => {});
        playUiClick(620);
        feedback = 'Copied diagnostic report!';
        render();
      });
      return;
    }

    if (view === 'play') {
      const defaultNick = user?.username || multiplayer.getSession().nickname || 'Player 1';
      panel.innerHTML = `
        <div class="menu-sub-head">
          <button class="tiny-btn" id="mmBack">← Back</button>
          <h3>🎮 Choose Mode</h3>
        </div>
        <div class="menu-mode-grid">
          <div class="menu-mode-card">
            <strong>🏝️ Single Player</strong>
            <p>Play solo on ${user ? `${user.username}'s` : 'your'} saved Kibimori island.</p>
            <div class="menu-card-actions">
              <button class="primary" id="mmSoloContinue">Play Island</button>
              <button id="mmSoloNew">New Island</button>
            </div>
          </div>
          <div class="menu-mode-card">
            <strong>🌐 Multiplayer Co-op</strong>
            <p>Host a shared room or join a friend using a Room Code.</p>
            <div class="menu-card-actions">
              <button class="teal" id="mmGoHost">Host World</button>
              <button class="secondary" id="mmGoJoin">Join World</button>
            </div>
          </div>
        </div>
      `;

      document.getElementById('mmBack').onclick = () => { playUiClick(460); view = 'home'; render(); };
      document.getElementById('mmSoloContinue').onclick = () => { playUiClick(640); multiplayer.startSolo(defaultNick); closeMenu(); };
      document.getElementById('mmSoloNew').onclick = () => {
        if (confirm('Start a brand-new island save for this profile?')) {
          playUiClick(640);
          multiplayer.startSolo(defaultNick);
          if (onNewWorld) onNewWorld();
          closeMenu();
        }
      };
      document.getElementById('mmGoHost').onclick = () => { playUiClick(580); view = 'host'; feedback = ''; render(); };
      document.getElementById('mmGoJoin').onclick = () => { playUiClick(580); view = 'join'; feedback = ''; render(); };
      return;
    }

    if (view === 'host') {
      const sess = multiplayer.getSession();
      const activeHost = sess.mode === 'host';
      const nickDefault = user?.username || sess.nickname || 'Host';
      panel.innerHTML = `
        <div class="menu-sub-head">
          <button class="tiny-btn" id="mmBack">← Back</button>
          <h3>🌐 Host World</h3>
        </div>
        <div class="menu-form">
          <label>Host Nickname</label>
          <input type="text" id="hostNick" maxlength="16" value="${nickDefault}" />
          ${
            activeHost
              ? `
                <div class="room-code-box">
                  <span>Room Code:</span>
                  <strong>${sess.roomCode}</strong>
                  <button class="tiny-btn" id="btnCopyRoom">Copy</button>
                </div>
                <small class="menu-hint">Status: ${sess.statusText} · Peers: ${sess.peers.length ? sess.peers.join(', ') : 'Waiting for friends...'}</small>
                <div class="menu-card-actions">
                  <button class="primary" id="btnLaunchHosted">Enter Hosted World</button>
                  <button id="btnStopHost">Close Room</button>
                </div>
              `
              : `<button class="teal menu-big-btn" id="btnCreateRoom">Create Room &amp; Host</button>`
          }
        </div>
      `;

      document.getElementById('mmBack').onclick = () => { playUiClick(460); view = 'play'; render(); };
      document.getElementById('btnCreateRoom')?.addEventListener('click', () => {
        playUiClick(640);
        multiplayer.hostWorld(document.getElementById('hostNick').value);
        render();
      });
      document.getElementById('btnCopyRoom')?.addEventListener('click', (e) => {
        navigator.clipboard?.writeText(multiplayer.getSession().roomCode).catch(() => {});
        e.target.textContent = 'Copied!';
      });
      document.getElementById('btnLaunchHosted')?.addEventListener('click', () => { playUiClick(650); closeMenu(); });
      document.getElementById('btnStopHost')?.addEventListener('click', () => { multiplayer.disconnect(); render(); });
      return;
    }

    if (view === 'join') {
      const sess = multiplayer.getSession();
      const nickDefault = user?.username || (sess.nickname === 'Host' ? 'Guest' : (sess.nickname || 'Guest'));
      panel.innerHTML = `
        <div class="menu-sub-head">
          <button class="tiny-btn" id="mmBack">← Back</button>
          <h3>🔗 Join World</h3>
        </div>
        <div class="menu-form">
          <label>Your Nickname</label>
          <input type="text" id="joinNick" maxlength="16" value="${nickDefault}" />
          <label>Room Code</label>
          <input type="text" id="joinCode" maxlength="12" placeholder="KIBI-XXXX" value="${sess.roomCode || ''}" />
          ${feedback ? `<div class="feedback-banner">${feedback}</div>` : ''}
          <button class="primary menu-big-btn" id="btnJoinRoom">Connect &amp; Enter World</button>
        </div>
      `;

      document.getElementById('mmBack').onclick = () => { playUiClick(460); view = 'play'; render(); };
      document.getElementById('btnJoinRoom').onclick = () => {
        playUiClick(620);
        const res = multiplayer.joinWorld(document.getElementById('joinCode').value, document.getElementById('joinNick').value);
        if (!res.ok) { feedback = res.reason; render(); return; }
        closeMenu();
      };
      return;
    }

    if (view === 'settings') {
      const s = getSettings();
      if (!draftKeybinds) draftKeybinds = { ...s.keybinds };

      panel.innerHTML = `
        <div class="menu-sub-head">
          <button class="tiny-btn" id="mmBack">← Back</button>
          <h3>⚙️ Settings</h3>
          <div style="margin-left:auto;display:flex;gap:6px;">
            <button class="tiny-btn ${settingsSubTab === 'general' ? 'active' : ''}" id="tabSetGeneral">🖥️ Video &amp; Audio</button>
            <button class="tiny-btn ${settingsSubTab === 'keybinds' ? 'active' : ''}" id="tabSetKeys">⌨️ Keybinds</button>
          </div>
        </div>

        ${
          settingsSubTab === 'general'
            ? `
            <div class="settings-grid">
              <div class="settings-col">
                <h4>🖥️ Video</h4>
                <label class="set-row">
                  <span>Resolution Scale</span>
                  <select id="setRes">
                    <option value="low" ${s.video.resolutionScale === 'low' ? 'selected' : ''}>Performance (0.8×)</option>
                    <option value="medium" ${s.video.resolutionScale === 'medium' ? 'selected' : ''}>Standard (1.0×)</option>
                    <option value="auto" ${s.video.resolutionScale === 'auto' ? 'selected' : ''}>Crisp Auto DPR</option>
                  </select>
                </label>
                <label class="set-check"><input type="checkbox" id="setSmooth" ${s.video.smoothArt ? 'checked' : ''} /> Smooth Hand-Drawn Anti-Aliasing</label>
                <label class="set-check"><input type="checkbox" id="setLighting" ${s.video.lightingPass ? 'checked' : ''} /> Day/Night Lighting &amp; Lantern Glow</label>
                <label class="set-check"><input type="checkbox" id="setWeather" ${s.video.weatherParticles ? 'checked' : ''} /> Weather Particles (Rain &amp; Leaves)</label>
                <label class="set-check"><input type="checkbox" id="setNames" ${s.video.showNameplates ? 'checked' : ''} /> Show Pet Nameplates</label>
              </div>

              <div class="settings-col">
                <h4>🔊 Audio</h4>
                <label class="set-row">
                  <span>Master Volume (${Math.round(s.audio.masterVolume * 100)}%)</span>
                  <input type="range" id="setMaster" min="0" max="1" step="0.05" value="${s.audio.masterVolume}" />
                </label>
                <label class="set-row">
                  <span>SFX &amp; Pet Voices (${Math.round(s.audio.sfxVolume * 100)}%)</span>
                  <input type="range" id="setSfx" min="0" max="1" step="0.05" value="${s.audio.sfxVolume}" />
                </label>
                <label class="set-row">
                  <span>Ambient Music (${Math.round(s.audio.ambienceVolume * 100)}%)</span>
                  <input type="range" id="setAmb" min="0" max="1" step="0.05" value="${s.audio.ambienceVolume}" />
                </label>
                <label class="set-row">
                  <span>UI Sound Pack</span>
                  <select id="setUiPack">
                    ${UI_SFX_PACKS.map((pk) => `<option value="${pk}" ${(s.audio.uiSfxPack || 'organic') === pk ? 'selected' : ''}>${pk}</option>`).join('')}
                  </select>
                </label>
                <label class="set-check"><input type="checkbox" id="setAmbOn" ${s.audio.ambienceEnabled ? 'checked' : ''} /> Enable Cozy Ambient Music</label>
                <label class="set-check"><input type="checkbox" id="setMuted" ${s.audio.muted ? 'checked' : ''} /> Mute All Audio</label>
              </div>
            </div>
          `
            : `
            <div class="keybind-list">
              ${KEYBIND_META.map((kb) => {
                const isListening = listeningBindId === kb.id;
                const val = draftKeybinds[kb.id] ?? DEFAULT_KEYBINDS[kb.id];
                return `
                  <div class="keybind-row">
                    <span>${kb.label}</span>
                    <button type="button" class="tiny-btn ${isListening ? 'primary' : 'secondary'}" data-rebind="${kb.id}">
                      ${isListening ? 'Press any key... (Esc cancel)' : formatKeyLabel(val)}
                    </button>
                  </div>
                `;
              }).join('')}
            </div>
            <div class="menu-card-actions">
              <button type="button" class="tiny-btn" id="btnResetKeybinds">↩ Reset Keybinds to Default</button>
              <small class="menu-hint">Click any button, then press your preferred key. Duplicate keys swap automatically.</small>
            </div>
          `
        }

        <div class="menu-card-actions" style="margin-top:10px;">
          <button class="primary" id="btnSaveSettings">Save Settings</button>
        </div>
      `;

      document.getElementById('mmBack').onclick = () => { playUiClick(460); cancelKeyListen(); view = 'home'; render(); };
      document.getElementById('tabSetGeneral').onclick = () => { playUiClick(520); cancelKeyListen(); settingsSubTab = 'general'; render(); };
      document.getElementById('tabSetKeys').onclick = () => { playUiClick(520); cancelKeyListen(); settingsSubTab = 'keybinds'; render(); };

      panel.querySelectorAll('[data-rebind]').forEach((btn) => {
        btn.onclick = () => {
          playUiClick(580);
          listeningBindId = btn.dataset.rebind;
          render();
        };
      });

      document.getElementById('btnResetKeybinds')?.addEventListener('click', () => {
        playUiClick(500);
        draftKeybinds = { ...DEFAULT_KEYBINDS };
        listeningBindId = null;
        render();
      });

      document.getElementById('btnSaveSettings').onclick = () => {
        playUiClick(620);
        cancelKeyListen();
        const patch = { keybinds: { ...draftKeybinds } };
        if (settingsSubTab === 'general') {
          patch.video = {
            resolutionScale: document.getElementById('setRes').value,
            smoothArt: document.getElementById('setSmooth').checked,
            lightingPass: document.getElementById('setLighting').checked,
            weatherParticles: document.getElementById('setWeather').checked,
            showNameplates: document.getElementById('setNames').checked,
            reducedMotion: false
          };
          patch.audio = {
            masterVolume: Number(document.getElementById('setMaster').value),
            sfxVolume: Number(document.getElementById('setSfx').value),
            ambienceVolume: Number(document.getElementById('setAmb').value),
            ambienceEnabled: document.getElementById('setAmbOn').checked,
            muted: document.getElementById('setMuted').checked,
            uiSfxPack: document.getElementById('setUiPack')?.value || 'organic'
          };
        }
        saveSettings(patch);
        applyAudioSettings();
        if (onSettingsChanged) onSettingsChanged();
        view = 'home';
        render();
      };
      return;
    }

    if (view === 'credits') {
      panel.innerHTML = `
        <div class="menu-sub-head">
          <button class="tiny-btn" id="mmBack">← Back</button>
          <h3>📜 Credits</h3>
        </div>
        <div class="credits-scroll">
          ${CREDITS_DATA.sections
            .map(
              (sec) => `
            <div class="credit-block">
              <h4>${sec.role}</h4>
              <ul>${sec.entries.map((e) => `<li>${e}</li>`).join('')}</ul>
            </div>
          `
            )
            .join('')}
        </div>
        <small class="menu-hint">${CREDITS_DATA.footerNote}</small>
      `;

      document.getElementById('mmBack').onclick = () => { playUiClick(460); view = 'home'; render(); };
    }
  }

  document.getElementById('mmDownloadSave')?.addEventListener('click', () => { playUiClick(560); downloadSaveFile(); });
  render();
  return { openMenu, closeMenu, updateRoomBadge };
}