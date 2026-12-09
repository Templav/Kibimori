import { playUiClick } from '../core/audio.js';
import { getCurrentUser } from '../core/auth.js';
import { listBackpackEntries } from '../economy/backpack.js';
import { ITEMS, getItemById } from '../economy/itemCatalog.js';
import {
  BARTER_DEALS,
  claimIncomingParcels,
  executeBarterDeal,
  getDailyCoinGiftLeft,
  getRecipientOptions,
  proposePlayerTrade,
  respondToTrade,
  sendGiftParcel
} from '../economy/trading.js';

export function setupTradeModal({ getState, multiplayer, refreshAll, saveGame }) {
  const dialog = document.getElementById('tradeModal');
  const body = document.getElementById('tradeBody');
  const feedbackEl = document.getElementById('tradeFeedback');
  const limitPill = document.getElementById('tradeLimitPill');

  let tab = 'gift'; // 'gift' | 'trade' | 'barter'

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
    claimIncomingParcels(gameState);
    const bagEntries = listBackpackEntries(gameState, 'all');
    const recipients = getRecipientOptions(multiplayer);
    const coinLeft = getDailyCoinGiftLeft(gameState);
    const incoming = gameState.giftsMeta?.incomingTrades || [];

    if (limitPill) {
      limitPill.textContent = `🪙 ${gameState.coins}c · Gift Limit: ${coinLeft}c left`;
    }

    document.querySelectorAll('[data-trade-tab]').forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.tradeTab === tab);
    });

    if (tab === 'gift') {
      const targetOpts = [
        ...recipients.players.map((p) => `<option value="player:${p}">👤 Friend: ${p}</option>`),
        ...recipients.npcs.map((n) => `<option value="npc:${n.id}">🏝️ Islander: ${n.name}</option>`)
      ].join('');

      const bagOpts = `<option value="">-- Coins Only --</option>` + bagEntries
        .map(({ item, count }) => `<option value="${item.id}">${item.label} (×${count})</option>`)
        .join('');

      body.innerHTML = `
        <div class="menu-form">
          <div class="settings-grid">
            <div class="form-field">
              <label for="giftTarget">Recipient</label>
              <select id="giftTarget">${targetOpts}</select>
            </div>
            <div class="form-field">
              <label for="giftItem">Backpack Item (Optional)</label>
              <select id="giftItem">${bagOpts}</select>
            </div>
            <div class="form-field">
              <label for="giftQty">Item Quantity</label>
              <input type="number" id="giftQty" min="1" max="10" value="1" />
            </div>
            <div class="form-field">
              <label for="giftCoins">Coins to Include (Max ${coinLeft}c today)</label>
              <input type="number" id="giftCoins" min="0" max="${coinLeft}" value="0" />
            </div>
          </div>
          <label for="giftNote">Gift Tag Message (Optional)</label>
          <input type="text" id="giftNote" maxlength="60" placeholder="For your next Derby race!" />
          <button class="primary menu-big-btn" id="btnSendGift">🎁 Send Gift Parcel</button>
          <small class="menu-hint">Islanders love specific gifts and may send back rare keepsakes; Friend gifts arrive in their account inbox immediately.</small>
        </div>
      `;

      document.getElementById('btnSendGift').onclick = () => {
        playUiClick(620);
        const rawTarget = document.getElementById('giftTarget').value;
        const [targetType, targetId] = rawTarget.split(':');
        const res = sendGiftParcel(gameState, {
          targetType,
          targetId,
          itemId: document.getElementById('giftItem').value || null,
          qty: Number(document.getElementById('giftQty').value),
          coins: Number(document.getElementById('giftCoins').value),
          note: document.getElementById('giftNote').value,
          multiplayer
        });
        showFeedback(res.ok ? res.msg : res.reason);
        refreshAll();
        saveGame(gameState);
        render();
      };
      return;
    }

    if (tab === 'trade') {
      const playerOpts = recipients.players.length
        ? recipients.players.map((p) => `<option value="${p}">👤 ${p}</option>`).join('')
        : `<option value="">No other signed-in players yet (create a 2nd account or use Town Barter)</option>`;

      const offerOpts = bagEntries.length
        ? bagEntries.map(({ item, count }) => `<option value="${item.id}">${item.label} (×${count})</option>`).join('')
        : `<option value="">Backpack empty</option>`;

      const reqOpts = ITEMS.filter((i) => !i.cookedOnly)
        .map((i) => `<option value="${i.id}">${i.label}</option>`)
        .join('');

      body.innerHTML = `
        <div class="menu-form">
          <div class="settings-grid">
            <div class="form-field">
              <label for="trPartner">Trade Partner</label>
              <select id="trPartner">${playerOpts}</select>
            </div>
            <div class="form-field">
              <label>Your Account</label>
              <input type="text" disabled value="${getCurrentUser()?.username || 'Guest (Sign in for multi-account trades)'}" />
            </div>
            <div class="form-field">
              <label for="trOfferItem">You Offer</label>
              <select id="trOfferItem">${offerOpts}</select>
            </div>
            <div class="form-field">
              <label for="trOfferQty">Offer Qty</label>
              <input type="number" id="trOfferQty" min="1" max="10" value="1" />
            </div>
            <div class="form-field">
              <label for="trReqItem">You Request</label>
              <select id="trReqItem">${reqOpts}</select>
            </div>
            <div class="form-field">
              <label for="trReqQty">Request Qty</label>
              <input type="number" id="trReqQty" min="1" max="10" value="1" />
            </div>
          </div>
          <button class="teal menu-big-btn" id="btnProposeTrade" ${recipients.players.length && bagEntries.length ? '' : 'disabled'}>🤝 Send Trade Proposal</button>

          <h4 style="margin:8px 0 2px;font-size:0.84rem;">Incoming Trade Offers (${incoming.length})</h4>
          ${
            incoming.length
              ? incoming
                  .map(
                    (tr) => `
                  <div class="bag-row">
                    <div class="bag-row-meta">
                      <strong>From ${tr.from}: Offers ${tr.offerQty}× ${getItemById(tr.offerItemId)?.label}</strong>
                      <small>Wants ${tr.requestQty}× ${getItemById(tr.requestItemId)?.label}</small>
                    </div>
                    <div style="display:flex;gap:6px;">
                      <button class="tiny-btn primary" data-tr-accept="${tr.id}">Accept</button>
                      <button class="tiny-btn" data-tr-decline="${tr.id}">Decline</button>
                    </div>
                  </div>
                `
                  )
                  .join('')
              : `<div class="empty-hint">No incoming trade offers right now.</div>`
          }
        </div>
      `;

      document.getElementById('btnProposeTrade')?.addEventListener('click', () => {
        playUiClick(600);
        const res = proposePlayerTrade(gameState, {
          targetPlayer: document.getElementById('trPartner').value,
          offerItemId: document.getElementById('trOfferItem').value,
          offerQty: document.getElementById('trOfferQty').value,
          requestItemId: document.getElementById('trReqItem').value,
          requestQty: document.getElementById('trReqQty').value,
          multiplayer
        });
        showFeedback(res.ok ? res.msg : res.reason);
        refreshAll();
        saveGame(gameState);
        render();
      });

      body.querySelectorAll('[data-tr-accept]').forEach((btn) => {
        btn.onclick = () => {
          const res = respondToTrade(gameState, btn.dataset.trAccept, true, multiplayer);
          showFeedback(res.ok ? res.msg : res.reason);
          refreshAll();
          saveGame(gameState);
          render();
        };
      });

      body.querySelectorAll('[data-tr-decline]').forEach((btn) => {
        btn.onclick = () => {
          const res = respondToTrade(gameState, btn.dataset.trDecline, false, multiplayer);
          showFeedback(res.msg);
          saveGame(gameState);
          render();
        };
      });
      return;
    }

    // Town Barter Post
    body.innerHTML = `
      <div class="catalog-grid">
        ${BARTER_DEALS.map(
          (d) => `
          <div class="shop-card">
            <div>
              <div class="shop-card-head"><span>🔄 ${d.label}</span></div>
              <p class="shop-desc">Exchange gathered surplus at the Lantern Plaza Trading Post.</p>
            </div>
            <div class="shop-foot">
              <button class="primary" data-barter="${d.id}">Swap</button>
            </div>
          </div>
        `
        ).join('')}
      </div>
    `;

    body.querySelectorAll('[data-barter]').forEach((btn) => {
      btn.onclick = () => {
        const res = executeBarterDeal(gameState, btn.dataset.barter);
        showFeedback(res.ok ? res.msg : res.reason);
        refreshAll();
        saveGame(gameState);
        render();
      };
    });
  }

  document.querySelectorAll('[data-trade-tab]').forEach((btn) => {
    btn.onclick = () => {
      playUiClick(520);
      tab = btn.dataset.tradeTab;
      showFeedback('');
      render();
    };
  });

  document.getElementById('btnCloseTrade')?.addEventListener('click', () => dialog.close());

  return {
    open(initialTab = 'gift') {
      tab = initialTab;
      showFeedback('');
      render();
      if (!dialog.open) dialog.showModal();
    },
    refreshIfOpen() {
      if (dialog.open) render();
    }
  };
}