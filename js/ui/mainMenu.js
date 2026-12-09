import { UI_SFX_PACKS, applyAudioSettings, playUiClick } from '../core/audio.js';
import { CREDITS_DATA } from '../core/creditsData.js';
import {
  DEFAULT_KEYBINDS,
  KEYBIND_META,
  formatKeyLabel,
  getSettings,
  saveSettings
} from '../core/settings.js';

export function setupMainMenu({
  multiplayer,
  onEnterWorld,
  onNewWorld,
  onSettingsChanged
}) {
  const overlay = document.getElementById('mainMenuOverlay');
  const panel = document.getElementById('menuPanelBody');
  const roomBadge = document.getElementById('hudRoomBadge');

  let view = 'home'; // 'home' | 'play' | 'host' | 'join' | 'settings' | 'credits'
  let settingsSubTab = 'general'; // 'general' | 'keybinds'
  let listeningBindId = null;
  let draftKeybinds = null;
  let hasEnteredOnce = false;
  let feedback = '';

  function cancelKeyListen() {
    listeningBindId = null;
  }

  function updateRoomBadge() {
    if (!roomBadge) return;
    const sess = multiplayer.getSession();
    if (sess.mode === 'solo') {
      roomBadge.hidden = true;
    } else {
      roomBadge.hidden = false;
      roomBadge.textContent = `🌐 ${sess.roomCode} (${1 + sess.peers.length})`;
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
    // Prevent duplicate bindings by swapping with whichever slot held that key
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
    if (view === 'home') {
      panel.innerHTML = `
        <div class="menu-brand">
          <div class="menu-logo">🏝️ Kibimori</div>
          <p class="menu-tagline">${CREDITS_DATA.tagline}</p>
        </div>
        <div class="menu-btn-stack">
          ${hasEnteredOnce ? `<button class="primary menu-big-btn" id="mmResume">▶ Resume Island</button>` : ''}
          <button class="${hasEnteredOnce ? 'teal' : 'primary'} menu-big-btn" id="mmPlay">🎮 Play</button>
          <button class="menu-big-btn" id="mmSettings">⚙️ Settings (Video, Audio &amp; Keybinds)</button>
          <button class="menu-big-btn" id="mmCredits">📜 Credits</button>
        </div>
        <div class="menu-foot-tip">Tip: Open a second tab to test Host &amp; Join multiplayer live!</div>
      `;

      const resumeBtn = document.getElementById('mmResume');
      if (resumeBtn) resumeBtn.onclick = () => { playUiClick(600); closeMenu(); };
      document.getElementById('mmPlay').onclick = () => { playUiClick(560); view = 'play'; feedback = ''; render(); };
      document.getElementById('mmSettings').onclick = () => {
        playUiClick(520);
        draftKeybinds = { ...getSettings().keybinds };
        settingsSubTab = 'general';
        view = 'settings';
        feedback = '';
        render();
      };
      document.getElementById('mmCredits').onclick = () => { playUiClick(520); view = 'credits'; feedback = ''; render(); };
      return;
    }

    if (view === 'play') {
      panel.innerHTML = `
        <div class="menu-sub-head">
          <button class="tiny-btn" id="mmBack">← Back</button>
          <h3>🎮 Choose Mode</h3>
        </div>
        <div class="menu-mode-grid">
          <div class="menu-mode-card">
            <strong>🏝️ Single Player</strong>
            <p>Play solo on your saved Kibimori island at your own pace.</p>
            <div class="menu-card-actions">
              <button class="primary" id="mmSoloContinue">Play Island</button>
              <button id="mmSoloNew">New Island</button>
            </div>
          </div>
          <div class="menu-mode-card">
            <strong>🌐 Multiplayer Co-op</strong>
            <p>Host a shared island room or join a friend using a Room Code.</p>
            <div class="menu-card-actions">
              <button class="teal" id="mmGoHost">Host World</button>
              <button class="secondary" id="mmGoJoin">Join World</button>
            </div>
          </div>
        </div>
      `;

      document.getElementById('mmBack').onclick = () => { playUiClick(460); view = 'home'; render(); };
      document.getElementById('mmSoloContinue').onclick = () => { playUiClick(640); multiplayer.startSolo(); closeMenu(); };
      document.getElementById('mmSoloNew').onclick = () => {
        if (confirm('Start a brand-new island save?')) {
          playUiClick(640);
          multiplayer.startSolo();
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
      panel.innerHTML = `
        <div class="menu-sub-head">
          <button class="tiny-btn" id="mmBack">← Back</button>
          <h3>🌐 Host World</h3>
        </div>
        <div class="menu-form">
          <label>Host Nickname</label>
          <input type="text" id="hostNick" maxlength="16" value="${sess.nickname || 'Host'}" />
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
      panel.innerHTML = `
        <div class="menu-sub-head">
          <button class="tiny-btn" id="mmBack">← Back</button>
          <h3>🔗 Join World</h3>
        </div>
        <div class="menu-form">
          <label>Your Nickname</label>
          <input type="text" id="joinNick" maxlength="16" value="${sess.nickname === 'Host' ? 'Guest' : (sess.nickname || 'Guest')}" />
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
                <h4>🔊 Audio &amp; AI</h4>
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
                  <span>UI Sound Pack (uisfx)</span>
                  <select id="setUiPack">
                    ${UI_SFX_PACKS.map((pk) => `<option value="${pk}" ${(s.audio.uiSfxPack || 'organic') === pk ? 'selected' : ''}>${pk}</option>`).join('')}
                  </select>
                </label>
                <label class="set-check"><input type="checkbox" id="setAmbOn" ${s.audio.ambienceEnabled ? 'checked' : ''} /> Enable Cozy Ambient Music</label>
                <label class="set-check"><input type="checkbox" id="setMuted" ${s.audio.muted ? 'checked' : ''} /> Mute All Audio</label>
                <label class="set-row">
                  <span>Optional Local VLM Auto-Rig URL</span>
                  <input type="text" id="setVlmUrl" placeholder="http://localhost:8000/rig (optional)" value="${s.ai.vlmEndpoint || ''}" />
                </label>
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
          patch.ai = { vlmEndpoint: document.getElementById('setVlmUrl').value.trim() };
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

  render();
  return { openMenu, closeMenu, updateRoomBadge };
}