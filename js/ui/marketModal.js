import {
  buyoutAuctionListing,
  ensureAuctionHouse,
  listBackpackItemForAuction,
  placeAuctionBid
} from '../economy/auctionHouse.js';
import { buyFromMarketplace, getItemCount, listBackpackEntries } from '../economy/backpack.js';
import { getItemById, getMarketplaceItems } from '../economy/itemCatalog.js';

export function setupMarketModal({ getState, refreshAll, saveGame }) {
  const dialog = document.getElementById('marketModal');
  const body = document.getElementById('marketBody');
  const title = document.getElementById('marketModalTitle');
  const sub = document.getElementById('marketModalSub');
  const coinsEl = document.getElementById('marketCoins');
  const feedbackEl = document.getElementById('marketFeedback');

  let mode = 'market'; // 'market' | 'auction'
  let marketFilter = 'all';
  let preselectSellId = null;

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
    coinsEl.textContent = `🪙 ${gameState.coins}`;
    document.querySelectorAll('.modal-tab-btn').forEach((b) => {
      b.classList.toggle('active', b.dataset.mode === mode);
    });

    if (mode === 'market') {
      title.textContent = '🛒 Island Marketplace';
      sub.textContent = 'Buy food, race training items, and equippable accessories into your Backpack.';
      const items = getMarketplaceItems(marketFilter);
      body.innerHTML = `
        <div class="filter-row">
          <button class="tiny-btn ${marketFilter === 'all' ? 'active' : ''}" data-mfilter="all">All</button>
          <button class="tiny-btn ${marketFilter === 'food' ? 'active' : ''}" data-mfilter="food">🍖 Food</button>
          <button class="tiny-btn ${marketFilter === 'item' ? 'active' : ''}" data-mfilter="item">⚡ Training & Items</button>
          <button class="tiny-btn ${marketFilter === 'accessory' ? 'active' : ''}" data-mfilter="accessory">👒 Accessories</button>
        </div>
        <div class="catalog-grid">
          ${items
            .map((item) => {
              const owned = getItemCount(gameState, item.id);
              return `
                <div class="shop-card">
                  <div>
                    <div class="shop-card-head">
                      <span>${item.label}</span>
                      <span class="rarity-tag ${item.rarity}">${item.rarity}</span>
                    </div>
                    <p class="shop-desc">${item.desc}</p>
                  </div>
                  <div class="shop-foot">
                    <span>In Bag: <strong>${owned}</strong></span>
                    <button class="primary" data-buy="${item.id}">Buy ${item.cost}c</button>
                  </div>
                </div>
              `;
            })
            .join('')}
        </div>
      `;

      body.querySelectorAll('[data-mfilter]').forEach((btn) => {
        btn.onclick = () => {
          marketFilter = btn.dataset.mfilter;
          render();
        };
      });
      body.querySelectorAll('[data-buy]').forEach((btn) => {
        btn.onclick = () => {
          const res = buyFromMarketplace(gameState, btn.dataset.buy, 1);
          showFeedback(res.ok ? `Added ${res.item.label} to your Backpack!` : res.reason);
          refreshAll();
          saveGame(gameState);
          render();
        };
      });
      return;
    }

    // AUCTION HOUSE MODE
    title.textContent = '🔨 Island Auction House';
    sub.textContent = 'Bid on rare collectibles & gear, or list treasures from your Backpack for others to bid on.';
    const ah = ensureAuctionHouse(gameState);
    const sellable = listBackpackEntries(gameState, 'all').filter(
      ({ item }) => item.category === 'rare' || item.category === 'accessory'
    );

    body.innerHTML = `
      <div class="auction-sell-box">
        <strong>Sell from Backpack:</strong>
        ${
          sellable.length
            ? `
            <select id="aucSellSelect">
              ${sellable
                .map(
                  ({ item, count }) =>
                    `<option value="${item.id}" ${preselectSellId === item.id ? 'selected' : ''}>${item.label} (×${count} · est ${item.cost}c)</option>`
                )
                .join('')}
            </select>
            <input type="number" id="aucStartBid" min="10" value="45" title="Starting bid" />
            <input type="number" id="aucBuyout" min="25" value="85" title="Buyout price" />
            <button class="teal" id="btnListAuction">List Item</button>
          `
            : `<span class="empty-hint">No Rare items or Accessories in Backpack yet — win a Derby Race!</span>`
        }
      </div>

      <div class="catalog-grid">
        ${ah.listings
          .map((l) => {
            const item = getItemById(l.itemId);
            const nextBid = l.highestBidderId ? l.currentBid + l.minIncrement : l.currentBid;
            const isYours = l.sellerId === 'local';
            return `
              <div class="shop-card">
                <div>
                  <div class="shop-card-head">
                    <span>${item?.label || l.itemId}</span>
                    <span class="rarity-tag ${item?.rarity || 'rare'}">${Math.max(0, Math.ceil(l.timeLeft))}s</span>
                  </div>
                  <p class="shop-desc">
                    Seller: <strong>${l.sellerName}</strong><br/>
                    Top Bid: <strong>${l.currentBid}c</strong> (${l.highestBidderName})
                  </p>
                </div>
                <div class="shop-foot">
                  ${
                    isYours
                      ? `<span class="empty-hint">Your live listing</span>`
                      : `
                        <button data-bid="${l.id}">Bid ${nextBid}c</button>
                        <button class="secondary" data-buyout="${l.id}">Buy ${l.buyoutPrice}c</button>
                      `
                  }
                </div>
              </div>
            `;
          })
          .join('')}
      </div>
    `;

    const sellSelect = document.getElementById('aucSellSelect');
    const startInput = document.getElementById('aucStartBid');
    const buyoutInput = document.getElementById('aucBuyout');
    if (sellSelect) {
      const syncSuggested = () => {
        const picked = getItemById(sellSelect.value);
        if (picked) {
          startInput.value = Math.max(15, Math.round(picked.cost * 0.85));
          buyoutInput.value = Math.round(picked.cost * 1.45);
        }
      };
      syncSuggested();
      sellSelect.onchange = syncSuggested;

      document.getElementById('btnListAuction').onclick = () => {
        const res = listBackpackItemForAuction(gameState, sellSelect.value, startInput.value, buyoutInput.value);
        showFeedback(res.ok ? 'Listed on the Auction House! Bidders will check it out.' : res.reason);
        preselectSellId = null;
        refreshAll();
        saveGame(gameState);
        render();
      };
    }

    body.querySelectorAll('[data-bid]').forEach((btn) => {
      btn.onclick = () => {
        const res = placeAuctionBid(gameState, btn.dataset.bid);
        showFeedback(res.ok ? `Placed bid of ${res.amount}c!` : res.reason);
        refreshAll();
        saveGame(gameState);
        render();
      };
    });

    body.querySelectorAll('[data-buyout]').forEach((btn) => {
      btn.onclick = () => {
        const res = buyoutAuctionListing(gameState, btn.dataset.buyout);
        showFeedback(res.ok ? `Bought out ${res.item?.label} into your Backpack!` : res.reason);
        refreshAll();
        saveGame(gameState);
        render();
      };
    });
  }

  document.querySelectorAll('.modal-tab-btn').forEach((btn) => {
    btn.onclick = () => {
      mode = btn.dataset.mode;
      showFeedback('');
      render();
    };
  });

  document.getElementById('btnCloseMarket').onclick = () => dialog.close();

  return {
    open(targetMode = 'market', sellItemId = null) {
      mode = targetMode;
      preselectSellId = sellItemId;
      showFeedback('');
      render();
      if (!dialog.open) dialog.showModal();
    },
    refreshIfOpen() {
      if (dialog.open) render();
    }
  };
}