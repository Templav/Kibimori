import { playGameSfx, playUiCue, speak } from '../core/audio.js';
import { getCurrentUser, listRegisteredUsernames } from '../core/auth.js';
import { pushMemory } from '../core/state.js';
import { clampStat, randomPick } from '../core/utils.js';
import { addItemToBackpack, getItemCount, removeItemFromBackpack } from './backpack.js';
import { getItemById } from './itemCatalog.js';

const INBOX_PREFIX = 'kibimori_inbox_v1_';
const DAILY_COIN_GIFT_CAP = 120;

export const NPC_RECIPIENTS = [
  { id: 'npc_kiko', name: 'Capt. Kiko (Harbor)', likes: ['silver_fish', 'grilled_fish', 'timber'], thankItems: ['crystal_shell', 'speed_treat'] },
  { id: 'npc_nori', name: 'Nori (Market)', likes: ['sunberry_crop', 'berry_tart', 'crystal_shard'], thankItems: ['starlight_ribbon', 'bubble_soap'] },
  { id: 'npc_pip', name: 'Pip (Dojo Trainer)', likes: ['miners_pie', 'ramen_bowl', 'iron_ore'], thankItems: ['cheer_horn', 'stamina_shake'] }
];

export const BARTER_DEALS = [
  { id: 'b1', giveId: 'timber', giveQty: 4, getId: 'iron_ore', getQty: 1, label: '4× Cedar Timber → 1× Iron Ore' },
  { id: 'b2', giveId: 'stone_chunk', giveQty: 4, getId: 'forest_herbs', getQty: 2, label: '4× Island Stone → 2× Wild Herbs' },
  { id: 'b3', giveId: 'turnip_crop', giveQty: 3, getId: 'sunberry_crop', getQty: 2, label: '3× Crisp Turnip → 2× Sunberry' },
  { id: 'b4', giveId: 'silver_fish', giveQty: 3, getId: 'lake_pearl', getQty: 1, label: '3× Silver Trout → 1× Lake Pearl' }
];

function ensureGiftsMeta(gameState) {
  if (!gameState.giftsMeta || typeof gameState.giftsMeta !== 'object') {
    gameState.giftsMeta = {
      dayTracked: gameState.clock?.day || 1,
      coinsGiftedToday: 0,
      giftsSent: 0,
      tradesCompleted: 0,
      incomingTrades: []
    };
  }
  const curDay = gameState.clock?.day || 1;
  if (gameState.giftsMeta.dayTracked !== curDay) {
    gameState.giftsMeta.dayTracked = curDay;
    gameState.giftsMeta.coinsGiftedToday = 0;
  }
  if (!Array.isArray(gameState.giftsMeta.incomingTrades)) {
    gameState.giftsMeta.incomingTrades = [];
  }
  return gameState.giftsMeta;
}

export function getDailyCoinGiftLeft(gameState) {
  const meta = ensureGiftsMeta(gameState);
  return Math.max(0, DAILY_COIN_GIFT_CAP - meta.coinsGiftedToday);
}

function pushToUserInbox(targetUsername, parcel) {
  const clean = String(targetUsername || '').trim().toLowerCase();
  if (!clean) return;
  const key = `${INBOX_PREFIX}${clean}`;
  try {
    const raw = localStorage.getItem(key);
    const list = raw ? JSON.parse(raw) : [];
    list.push(parcel);
    localStorage.setItem(key, JSON.stringify(list));
  } catch {
    // Ignore quota errors
  }
}

export function claimIncomingParcels(gameState) {
  const user = getCurrentUser();
  if (!user) return 0;
  const key = `${INBOX_PREFIX}${user.username.toLowerCase()}`;
  let list = [];
  try {
    const raw = localStorage.getItem(key);
    list = raw ? JSON.parse(raw) : [];
    if (list.length) localStorage.removeItem(key);
  } catch {
    return 0;
  }
  if (!Array.isArray(list) || !list.length) return 0;

  for (const parcel of list) {
    if (parcel.coins > 0) gameState.coins += parcel.coins;
    if (parcel.itemId && parcel.qty > 0) addItemToBackpack(gameState, parcel.itemId, parcel.qty);
    const itemName = parcel.itemId ? `${parcel.qty}× ${getItemById(parcel.itemId)?.name || parcel.itemId}` : '';
    const coinText = parcel.coins > 0 ? `${parcel.coins}c` : '';
    const summary = [itemName, coinText].filter(Boolean).join(' + ');
    pushMemory(gameState, `🎁 Received gift from ${parcel.from}: ${summary}${parcel.note ? ` ("${parcel.note}")` : ''}`);
  }
  playGameSfx('coin');
  return list.length;
}

export function getRecipientOptions(multiplayer) {
  const curUser = getCurrentUser()?.username || '';
  const peers = multiplayer?.getSession?.().peers || [];
  const registered = listRegisteredUsernames().filter((u) => u.toLowerCase() !== curUser.toLowerCase());
  const playerNames = Array.from(new Set([...peers, ...registered]));

  return {
    players: playerNames,
    npcs: NPC_RECIPIENTS
  };
}

export function sendGiftParcel(gameState, { targetType, targetId, itemId, qty, coins, note, multiplayer }) {
  const meta = ensureGiftsMeta(gameState);
  const cleanQty = itemId ? Math.max(1, Math.floor(Number(qty) || 1)) : 0;
  const cleanCoins = Math.max(0, Math.floor(Number(coins) || 0));

  if (!itemId && cleanCoins <= 0) {
    return { ok: false, reason: 'Pick an item or enter coins to gift.' };
  }
  if (cleanCoins > getDailyCoinGiftLeft(gameState)) {
    return { ok: false, reason: `Daily coin gift limit reached (${getDailyCoinGiftLeft(gameState)}c left today).` };
  }
  if (cleanCoins > gameState.coins) {
    return { ok: false, reason: `Not enough coins (have ${gameState.coins}c).` };
  }
  if (itemId && getItemCount(gameState, itemId) < cleanQty) {
    return { ok: false, reason: `Not enough ${getItemById(itemId)?.name || itemId} in Backpack.` };
  }

  // Deduct from sender
  if (cleanCoins > 0) {
    gameState.coins -= cleanCoins;
    meta.coinsGiftedToday += cleanCoins;
  }
  if (itemId) {
    removeItemFromBackpack(gameState, itemId, cleanQty);
  }
  meta.giftsSent += 1;

  const senderName = getCurrentUser()?.username || multiplayer?.getSession?.().nickname || 'Friend';
  const itemObj = itemId ? getItemById(itemId) : null;
  const giftLabel = [itemObj ? `${cleanQty}× ${itemObj.label}` : '', cleanCoins > 0 ? `${cleanCoins}c` : ''].filter(Boolean).join(' + ');

  if (targetType === 'npc') {
    const npc = NPC_RECIPIENTS.find((n) => n.id === targetId) || NPC_RECIPIENTS[0];
    const loved = itemId && npc.likes.includes(itemId);
    const pet = gameState.pets[0];
    if (pet) {
      pet.stats.happiness = clampStat(pet.stats.happiness + (loved ? 10 : 5));
      speak(pet, loved ? `${npc.name} loved it! 💖` : 'Gift sent! 🎁', 1.3);
    }
    let thankNote = '';
    if (loved || cleanCoins >= 25) {
      const rewardId = randomPick(npc.thankItems);
      addItemToBackpack(gameState, rewardId, 1);
      thankNote = ` They sent back ${getItemById(rewardId)?.label}!`;
    }
    playUiCue('success');
    pushMemory(gameState, `🎁 Gifted ${giftLabel} to ${npc.name}.${thankNote}`);
    return { ok: true, msg: `Sent ${giftLabel} to ${npc.name}!${thankNote}` };
  }

  // Player recipient (delivered via BroadcastChannel + persistent account inbox)
  const parcel = {
    id: `gift_${Date.now().toString(36)}`,
    from: senderName,
    to: targetId,
    itemId: itemId || null,
    qty: cleanQty,
    coins: cleanCoins,
    note: String(note || '').trim().slice(0, 60),
    createdAt: Date.now()
  };

  pushToUserInbox(targetId, parcel);
  multiplayer?.broadcastTradeEvent?.({ kind: 'GIFT_SENT', parcel });
  playUiCue('success');
  pushMemory(gameState, `🎁 Sent gift (${giftLabel}) to ${targetId}!`);
  return { ok: true, msg: `Gift (${giftLabel}) delivered to ${targetId}!` };
}

export function proposePlayerTrade(gameState, { targetPlayer, offerItemId, offerQty, requestItemId, requestQty, multiplayer }) {
  ensureGiftsMeta(gameState);
  if (!targetPlayer) return { ok: false, reason: 'Select a friend/player to trade with.' };
  if (!offerItemId || !requestItemId) return { ok: false, reason: 'Choose both an item to offer and an item to request.' };

  const oQty = Math.max(1, Math.floor(Number(offerQty) || 1));
  const rQty = Math.max(1, Math.floor(Number(requestQty) || 1));
  if (getItemCount(gameState, offerItemId) < oQty) {
    return { ok: false, reason: `You need ${oQty}× ${getItemById(offerItemId)?.name} in your Backpack.` };
  }

  const senderName = getCurrentUser()?.username || multiplayer?.getSession?.().nickname || 'Player';
  const trade = {
    id: `tr_${Date.now().toString(36)}`,
    from: senderName,
    to: targetPlayer,
    offerItemId,
    offerQty: oQty,
    requestItemId,
    requestQty: rQty,
    createdAt: Date.now()
  };

  multiplayer?.broadcastTradeEvent?.({ kind: 'TRADE_OFFER', trade });
  playUiCue('select');
  pushMemory(gameState, `🤝 Proposed trade to ${targetPlayer}: ${oQty}× ${getItemById(offerItemId)?.name} for ${rQty}× ${getItemById(requestItemId)?.name}.`);
  return { ok: true, msg: `Trade offer sent to ${targetPlayer}! (Open another tab signed in as ${targetPlayer} to accept live.)` };
}

export function receiveIncomingTrade(gameState, trade) {
  const meta = ensureGiftsMeta(gameState);
  const myName = (getCurrentUser()?.username || '').toLowerCase();
  if (myName && trade.to && trade.to.toLowerCase() !== myName) return false;
  if (meta.incomingTrades.some((t) => t.id === trade.id)) return false;
  meta.incomingTrades.unshift(trade);
  if (meta.incomingTrades.length > 10) meta.incomingTrades.length = 10;
  return true;
}

export function respondToTrade(gameState, tradeId, accept, multiplayer) {
  const meta = ensureGiftsMeta(gameState);
  const idx = meta.incomingTrades.findIndex((t) => t.id === tradeId);
  if (idx < 0) return { ok: false, reason: 'Trade offer expired.' };
  const trade = meta.incomingTrades[idx];

  if (!accept) {
    meta.incomingTrades.splice(idx, 1);
    playUiCue('press');
    return { ok: true, msg: 'Declined trade offer.' };
  }

  if (getItemCount(gameState, trade.requestItemId) < trade.requestQty) {
    return { ok: false, reason: `You need ${trade.requestQty}× ${getItemById(trade.requestItemId)?.name} to accept.` };
  }

  removeItemFromBackpack(gameState, trade.requestItemId, trade.requestQty);
  addItemToBackpack(gameState, trade.offerItemId, trade.offerQty);
  meta.incomingTrades.splice(idx, 1);
  meta.tradesCompleted += 1;

  // Send our requested item back to the proposer's inbox
  pushToUserInbox(trade.from, {
    id: `tr_fill_${Date.now().toString(36)}`,
    from: trade.to,
    to: trade.from,
    itemId: trade.requestItemId,
    qty: trade.requestQty,
    coins: 0,
    note: 'Trade completed!',
    createdAt: Date.now()
  });

  multiplayer?.broadcastTradeEvent?.({
    kind: 'TRADE_ACCEPTED',
    tradeId: trade.id,
    from: trade.from,
    to: trade.to,
    offerItemId: trade.offerItemId,
    offerQty: trade.offerQty
  });

  playGameSfx('coin');
  pushMemory(gameState, `🤝 Completed trade with ${trade.from}! Received ${trade.offerQty}× ${getItemById(trade.offerItemId)?.name}.`);
  return { ok: true, msg: `Trade complete! Received ${trade.offerQty}× ${getItemById(trade.offerItemId)?.label}.` };
}

export function executeBarterDeal(gameState, dealId) {
  const deal = BARTER_DEALS.find((d) => d.id === dealId);
  if (!deal) return { ok: false, reason: 'Unknown barter deal.' };
  if (getItemCount(gameState, deal.giveId) < deal.giveQty) {
    return { ok: false, reason: `Need ${deal.giveQty}× ${getItemById(deal.giveId)?.name} in Backpack.` };
  }
  removeItemFromBackpack(gameState, deal.giveId, deal.giveQty);
  addItemToBackpack(gameState, deal.getId, deal.getQty);
  playGameSfx('coin');
  pushMemory(gameState, `🔄 Bartered ${deal.label}`);
  return { ok: true, msg: `Swapped! Received ${deal.getQty}× ${getItemById(deal.getId)?.label}.` };
}