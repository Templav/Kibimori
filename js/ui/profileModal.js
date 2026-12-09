import { playUiClick } from '../core/audio.js';
import {
  addFriendByTag,
  confirmAccountToken,
  deleteCurrentAccount,
  deleteSaveSlot,
  evaluateEarnedTrophies,
  formatTaggedName,
  getAllAccountsPublic,
  getCurrentUser,
  listAccountSaveSlots,
  saveGameToSlot,
  sendFriendInvite,
  updateProfileCharacter
} from '../account/accountManager.js';

export function setupProfileModal({ getState, setGameState, multiplayer, refreshAll, saveGame, onAccountDeleted }) {
  const dialog = document.getElementById('profileModal');
  const body = document.getElementById('profileBody');
  const feedbackEl = document.getElementById('profileFeedback');
  const titleEl = document.getElementById('profileModalTitle');
  const tagPill = document.getElementById('profileTagPill');

  let tab = 'profile'; // 'profile' | 'trophies' | 'saves' | 'friends'

  function showFeedback(msg) {
    if (!msg) {
      feedbackEl.hidden = true;
      return;
    }
    feedbackEl.textContent = msg;
    feedbackEl.hidden = false;
  }

  function render() {
    const gameState = getState();
    const acc = getCurrentUser();
    const trophies = evaluateEarnedTrophies(gameState);

    if (titleEl) {
      titleEl.textContent = acc ? `🪪 ${formatTaggedName(acc)}` : '🪪 Guest Profile & Friends';
    }
    if (tagPill) {
      tagPill.textContent = acc ? (acc.verified ? '✓ Confirmed OG' : 'Unconfirmed') : 'Guest Mode';
    }

    document.querySelectorAll('[data-prof-tab]').forEach((b) => {
      b.classList.toggle('active', b.dataset.profTab === tab);
    });

    if (tab === 'profile') {
      const av = acc?.avatarStyle || { color: '#ff9f9f', accessory: 'red_bandana', motto: 'Exploring Kibimori!' };
      body.innerHTML = `
        <div class="menu-form">
          <div class="mentor-banner active">
            <strong>Identity:</strong> ${acc ? `${formatTaggedName(acc)} · Recovery Email: ${acc.email}` : 'Guest (Sign in via Menu to lock your #4-character tag & cloud-style local profile)'}
          </div>

          ${
            acc && !acc.verified
              ? `
              <div class="credit-block">
                <strong>✉️ Account Confirmation Token: <code>${acc.confirmToken}</code></strong>
                <p class="shop-desc" style="margin:4px 0 8px;">"${acc.specialMessage}"</p>
                <div style="display:flex;gap:8px;">
                  <input type="text" id="confirmTokenInput" value="${acc.confirmToken}" style="flex:1;" />
                  <button class="primary" id="btnConfirmToken">Confirm Account</button>
                </div>
              </div>
            `
              : acc?.verified
                ? `<div class="feedback-banner">${acc.specialMessage}</div>`
                : ''
          }

          <h4 style="margin:4px 0 0;font-size:0.84rem;">🎨 Custom Character Card (Player Avatars Coming Soon — Pet Rigging Live Now)</h4>
          <div class="settings-grid">
            <div class="form-field">
              <label for="profColor">Signature Color</label>
              <input type="color" id="profColor" value="${av.color}" />
            </div>
            <div class="form-field">
              <label for="profAcc">Signature Gear</label>
              <select id="profAcc">
                <option value="red_bandana" ${av.accessory === 'red_bandana' ? 'selected' : ''}>Runner Bandana</option>
                <option value="sun_hat" ${av.accessory === 'sun_hat' ? 'selected' : ''}>Straw Sunhat</option>
                <option value="flower_crown" ${av.accessory === 'flower_crown' ? 'selected' : ''}>Meadow Crown</option>
                <option value="star_shades" ${av.accessory === 'star_shades' ? 'selected' : ''}>Star Shades</option>
              </select>
            </div>
          </div>
          <label for="profMotto">Profile Motto</label>
          <input type="text" id="profMotto" maxlength="70" value="${av.motto}" />

          <div class="menu-card-actions">
            <button class="primary" id="btnSaveProfileChar" ${acc ? '' : 'disabled'}>Save Profile Look</button>
            ${acc ? `<button class="tiny-btn" id="btnDeleteAccount" style="margin-left:auto;color:#b51717;border-color:#b51717;">🗑️ Delete Account</button>` : ''}
          </div>
        </div>
      `;

      document.getElementById('btnConfirmToken')?.addEventListener('click', () => {
        playUiClick(650);
        const res = confirmAccountToken(document.getElementById('confirmTokenInput').value);
        showFeedback(res.ok ? res.message : res.reason);
        render();
      });

      document.getElementById('btnSaveProfileChar')?.addEventListener('click', () => {
        playUiClick(620);
        const ok = updateProfileCharacter({
          color: document.getElementById('profColor').value,
          accessory: document.getElementById('profAcc').value,
          motto: document.getElementById('profMotto').value
        });
        showFeedback(ok ? 'Profile character & motto updated!' : 'Sign in first.');
        render();
      });

      document.getElementById('btnDeleteAccount')?.addEventListener('click', () => {
        if (!confirm(`Permanently delete ${formatTaggedName(acc)} and all 5 save slots on this browser?`)) return;
        const res = deleteCurrentAccount();
        if (res.ok) {
          dialog.close();
          if (onAccountDeleted) onAccountDeleted(res.deletedName);
        }
      });
      return;
    }

    if (tab === 'trophies') {
      body.innerHTML = `
        <div class="catalog-grid">
          ${trophies
            .map(
              (t) => `
            <div class="shop-card ${t.unlocked ? 'owned-node' : ''}" style="${t.unlocked ? '' : 'opacity:0.65'}">
              <div>
                <div class="shop-card-head">
                  <span>${t.icon} ${t.name}</span>
                  <span class="rarity-tag ${t.unlocked ? 'uncommon' : 'common'}">${t.unlocked ? 'Earned' : 'Locked'}</span>
                </div>
                <p class="shop-desc">${t.desc}</p>
              </div>
            </div>
          `
            )
            .join('')}
        </div>
      `;
      return;
    }

    if (tab === 'saves') {
      const slots = listAccountSaveSlots(acc?.id || null);
      body.innerHTML = `
        <div class="catalog-grid">
          ${slots
            .map(
              (s) => `
            <div class="shop-card ${s.data ? 'owned-node' : ''}">
              <div>
                <div class="shop-card-head">
                  <span>💾 ${s.label}</span>
                  <span class="rarity-tag">${s.data ? `Day ${s.day} · ${s.coins}c` : 'Empty'}</span>
                </div>
                <p class="shop-desc">${s.updatedAt ? `Saved ${new Date(s.updatedAt).toLocaleString()}` : 'No save stored in this slot yet.'}</p>
              </div>
              <div class="shop-foot">
                <button class="tiny-btn primary" data-save-slot="${s.slot}">Save Here</button>
                <button class="tiny-btn secondary" data-load-slot="${s.slot}" ${s.data ? '' : 'disabled'}>Load</button>
                <button class="tiny-btn" data-del-slot="${s.slot}" ${s.data ? '' : 'disabled'}>✕</button>
              </div>
            </div>
          `
            )
            .join('')}
        </div>
      `;

      body.querySelectorAll('[data-save-slot]').forEach((btn) => {
        btn.onclick = () => {
          playUiClick(620);
          const res = saveGameToSlot(Number(btn.dataset.saveSlot), getState());
          showFeedback(res.ok ? `Saved current island to Slot #${res.slot}!` : res.reason);
          render();
        };
      });

      body.querySelectorAll('[data-load-slot]').forEach((btn) => {
        btn.onclick = () => {
          const slot = listAccountSaveSlots(acc?.id || null).find((x) => x.slot === Number(btn.dataset.loadSlot));
          if (!slot?.data) return;
          playUiClick(650);
          setGameState(slot.data);
          saveGame(slot.data);
          refreshAll();
          showFeedback(`Loaded Save Slot #${slot.slot}!`);
          render();
        };
      });

      body.querySelectorAll('[data-del-slot]').forEach((btn) => {
        btn.onclick = () => {
          playUiClick(460);
          deleteSaveSlot(Number(btn.dataset.delSlot));
          showFeedback(`Cleared Save Slot #${btn.dataset.delSlot}.`);
          render();
        };
      });
      return;
    }

    // FRIENDS LIST TAB
    const allUsers = getAllAccountsPublic();
    const myFriendIds = acc?.friends || [];
    const myInvites = acc?.pendingInvites || [];
    const roomCode = multiplayer?.getSession?.()?.roomCode || '';

    body.innerHTML = `
      <div class="menu-form">
        <div class="phrase-row">
          <input type="text" id="inputAddFriendTag" placeholder="Add friend by Username#TAG (e.g. Mochi#A1B2)" />
          <button class="primary" id="btnAddFriend">Add Friend</button>
        </div>

        ${
          myInvites.length
            ? `
            <div class="credit-block">
              <strong>📩 Invites (${myInvites.length})</strong>
              ${myInvites.slice(0, 4).map((inv) => `<div style="font-size:0.76rem;margin-top:4px;">Invited by <strong>${inv.from}</strong> · Room: <code>${inv.roomCode}</code></div>`).join('')}
            </div>
          `
            : ''
        }

        <h4 style="margin:4px 0 0;font-size:0.84rem;">Your Friends (${myFriendIds.length})</h4>
        ${
          myFriendIds.length
            ? myFriendIds
                .map((fid) => {
                  const f = allUsers.find((u) => u.id === fid);
                  if (!f) return '';
                  return `
                    <div class="bag-row">
                      <div class="bag-row-meta">
                        <strong>${f.fullTag} ${f.isOG ? '🏅 OG' : ''}</strong>
                        <small>${f.avatarStyle?.motto || 'Island friend'}</small>
                      </div>
                      <button class="tiny-btn teal" data-invite-friend="${f.id}">Invite</button>
                    </div>
                  `;
                })
                .join('')
            : `<div class="empty-hint">No friends added yet. Anyone who signs up on this browser appears in Directory below!</div>`
        }

        <h4 style="margin:6px 0 0;font-size:0.84rem;">Registered Players on This Browser (${allUsers.length})</h4>
        ${
          allUsers.length
            ? allUsers
                .filter((u) => u.id !== acc?.id)
                .map(
                  (u) => `
                  <div class="bag-row">
                    <div class="bag-row-meta">
                      <strong>${u.fullTag} ${u.isOG ? '🏅 OG' : ''}</strong>
                      <small>${u.avatarStyle?.motto || ''}</small>
                    </div>
                    <button class="tiny-btn" data-quick-add="${u.fullTag}">+ Add</button>
                  </div>
                `
                )
                .join('') || `<div class="empty-hint">Create a second account in Sign Up to test adding &amp; inviting friends!</div>`
            : `<div class="empty-hint">No registered accounts yet.</div>`
        }
      </div>
    `;

    document.getElementById('btnAddFriend').onclick = () => {
      playUiClick(600);
      const res = addFriendByTag(document.getElementById('inputAddFriendTag').value);
      showFeedback(res.ok ? res.msg : res.reason);
      render();
    };

    body.querySelectorAll('[data-quick-add]').forEach((btn) => {
      btn.onclick = () => {
        playUiClick(600);
        const res = addFriendByTag(btn.dataset.quickAdd);
        showFeedback(res.ok ? res.msg : res.reason);
        render();
      };
    });

    body.querySelectorAll('[data-invite-friend]').forEach((btn) => {
      btn.onclick = () => {
        playUiClick(640);
        const res = sendFriendInvite(btn.dataset.inviteFriend, roomCode || 'HOST-SOON');
        showFeedback(res.ok ? res.msg : res.reason);
        render();
      };
    });
  }

  document.querySelectorAll('[data-prof-tab]').forEach((btn) => {
    btn.onclick = () => {
      playUiClick(520);
      tab = btn.dataset.profTab;
      showFeedback('');
      render();
    };
  });

  document.getElementById('btnCloseProfile')?.addEventListener('click', () => dialog.close());

  return {
    open(initialTab = 'profile') {
      tab = initialTab;
      showFeedback('');
      render();
      if (!dialog.open) dialog.showModal();
    }
  };
}