import { pushMemory } from '../core/state.js';
import { addItemToBackpack, getItemCount, removeItemFromBackpack } from './backpack.js';
import { getItemById } from './itemCatalog.js';

const NPC_TRADERS = ['Capt. Kiko', 'Nori Merchant', 'Taro Collector', 'Sora Scout', 'Mina Breeder'];
const AUCTION_POOL = [
  'crystal_shell',
  'starlight_ribbon',
  'grand_prix_cup',
  'ancient_amber',
  'turbo_scarf',
  'golden_crown',
  'star_shades',
  'golden_melon'
];

let uidCounter = 1;
function makeListingId() {
  uidCounter += 1;
  return `auc_${Date.now().toString(36)}_${uidCounter}`;
}

function createNpcListing() {
  const itemId = AUCTION_POOL[Math.floor(Math.random() * AUCTION_POOL.length)];
  const item = getItemById(itemId);
  const seller = NPC_TRADERS[Math.floor(Math.random() * NPC_TRADERS.length)];
  const startBid = Math.max(15, Math.round(item.cost * (0.7 + Math.random() * 0.25)));
  const buyout = Math.round(item.cost * (1.35 + Math.random() * 0.3));
  return {
    id: makeListingId(),
    itemId,
    sellerId: `npc:${seller}`,
    sellerName: seller,
    currentBid: startBid,
    buyoutPrice: buyout,
    highestBidderId: null,
    highestBidderName: 'No bids yet',
    timeLeft: 75 + Math.floor(Math.random() * 65),
    minIncrement: Math.max(5, Math.round(item.cost * 0.1))
  };
}

export function ensureAuctionHouse(gameState) {
  if (!gameState.auction || !Array.isArray(gameState.auction.listings)) {
    gameState.auction = {
      listings: [createNpcListing(), createNpcListing(), createNpcListing()],
      history: []
    };
  }
  return gameState.auction;
}

export function placeAuctionBid(gameState, listingId, bidderId = 'local', bidderName = 'You') {
  const ah = ensureAuctionHouse(gameState);
  const listing = ah.listings.find((l) => l.id === listingId);
  if (!listing) return { ok: false, reason: 'Listing ended.' };
  if (listing.sellerId === bidderId) return { ok: false, reason: 'Cannot bid on your own listing.' };
  if (listing.highestBidderId === bidderId) return { ok: false, reason: 'You already hold the top bid!' };

  const nextBid = listing.highestBidderId ? listing.currentBid + listing.minIncrement : listing.currentBid;
  if (bidderId === 'local' && gameState.coins < nextBid) {
    return { ok: false, reason: `Need ${nextBid} coins to bid.` };
  }

  // Refund local player if another bidder outbids them
  if (listing.highestBidderId === 'local' && bidderId !== 'local') {
    gameState.coins += listing.currentBid;
  }
  if (bidderId === 'local') {
    gameState.coins -= nextBid;
  }

  listing.currentBid = nextBid;
  listing.highestBidderId = bidderId;
  listing.highestBidderName = bidderName;
  if (listing.timeLeft < 15) listing.timeLeft = 15;
  return { ok: true, amount: nextBid };
}

export function buyoutAuctionListing(gameState, listingId, buyerId = 'local') {
  const ah = ensureAuctionHouse(gameState);
  const idx = ah.listings.findIndex((l) => l.id === listingId);
  if (idx < 0) return { ok: false, reason: 'Listing already sold.' };
  const listing = ah.listings[idx];
  if (listing.sellerId === buyerId) return { ok: false, reason: 'Cannot buy your own listing.' };

  // Account for already-escrowed coins if local player was highest bidder
  const alreadyEscrowed = listing.highestBidderId === 'local' ? listing.currentBid : 0;
  const extraNeeded = listing.buyoutPrice - alreadyEscrowed;
  if (buyerId === 'local' && gameState.coins < extraNeeded) {
    return { ok: false, reason: `Need ${extraNeeded} more coins for Buyout.` };
  }

  if (buyerId === 'local') {
    gameState.coins -= extraNeeded;
    addItemToBackpack(gameState, listing.itemId, 1);
  }
  const item = getItemById(listing.itemId);
  ah.listings.splice(idx, 1);
  pushMemory(gameState, `Won ${item?.label || listing.itemId} on Auction Buyout (${listing.buyoutPrice}c)!`);
  return { ok: true, item };
}

export function listBackpackItemForAuction(gameState, itemId, startBid, buyoutPrice) {
  const item = getItemById(itemId);
  if (!item) return { ok: false, reason: 'Invalid item.' };
  if (getItemCount(gameState, itemId) <= 0) return { ok: false, reason: 'Not in backpack.' };

  const cleanStart = Math.max(10, Math.round(Number(startBid) || item.cost));
  const cleanBuyout = Math.max(cleanStart + 15, Math.round(Number(buyoutPrice) || Math.round(cleanStart * 1.5)));

  removeItemFromBackpack(gameState, itemId, 1);
  const ah = ensureAuctionHouse(gameState);
  const listing = {
    id: makeListingId(),
    itemId,
    sellerId: 'local',
    sellerName: 'You',
    currentBid: cleanStart,
    buyoutPrice: cleanBuyout,
    highestBidderId: null,
    highestBidderName: 'Awaiting bids',
    timeLeft: 65,
    minIncrement: Math.max(5, Math.round(cleanStart * 0.12))
  };
  ah.listings.unshift(listing);
  pushMemory(gameState, `Listed ${item.label} on the Auction House (start ${cleanStart}c).`);
  return { ok: true, listing };
}

export function tickAuctionHouse(dt, gameState) {
  const ah = ensureAuctionHouse(gameState);
  let changed = false;

  for (let i = ah.listings.length - 1; i >= 0; i--) {
    const listing = ah.listings[i];
    listing.timeLeft -= dt;

    // Simulated islander / trader bids (keeps Auction House lively even solo)
    const item = getItemById(listing.itemId);
    const fairValue = (item?.cost || 40) * 1.28;
    const isPlayerListing = listing.sellerId === 'local';
    const bidChance = isPlayerListing ? 0.085 : 0.03;

    if (listing.timeLeft > 4 && listing.currentBid < fairValue && Math.random() < dt * bidChance) {
      const npc = NPC_TRADERS[Math.floor(Math.random() * NPC_TRADERS.length)];
      if (listing.highestBidderName !== npc) {
        const res = placeAuctionBid(gameState, listing.id, `npc:${npc}`, npc);
        if (res.ok) {
          changed = true;
          if (listing.currentBid >= listing.buyoutPrice && isPlayerListing) {
            listing.timeLeft = 0;
          }
        }
      }
    }

    if (listing.timeLeft <= 0) {
      ah.listings.splice(i, 1);
      changed = true;
      const itemLabel = item?.label || listing.itemId;

      if (listing.sellerId === 'local') {
        if (listing.highestBidderId) {
          gameState.coins += listing.currentBid;
          pushMemory(gameState, `Sold ${itemLabel} to ${listing.highestBidderName} for +${listing.currentBid}c!`);
        } else {
          addItemToBackpack(gameState, listing.itemId, 1);
          pushMemory(gameState, `${itemLabel} auction expired unsold — returned to Backpack.`);
        }
      } else if (listing.highestBidderId === 'local') {
        addItemToBackpack(gameState, listing.itemId, 1);
        pushMemory(gameState, `Won ${itemLabel} at Auction for ${listing.currentBid}c!`);
      }
    }
  }

  // Keep 3 active NPC listings stocked
  const npcCount = ah.listings.filter((l) => l.sellerId !== 'local').length;
  if (npcCount < 3) {
    ah.listings.push(createNpcListing());
    changed = true;
  }

  return changed;
}