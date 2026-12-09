import { getWeatherPhase } from '../core/clock.js';
import { ensurePetEquipment, listBackpackEntries } from '../economy/backpack.js';
import { getItemById } from '../economy/itemCatalog.js';
import { getTasteBadge } from '../food/tastes.js';
import { JOBS } from '../jobs/registry.js';
import { getEffectiveRaceStats } from '../race/raceSystem.js';

let activeBagCategory = 'all';

export function setBagFilter(category) {
  activeBagCategory = category || 'all';
}

export function renderFoodAndJobs(gameState, pet, { onUseItem, onUnequip, onOpenAuctionSell, onOpenCommunity, onOpenApartments }) {
  ensurePetEquipment(pet);
  const eff = getEffectiveRaceStats(pet);

  const statEl = document.getElementById('petRaceStats');
  if (statEl) {
    statEl.textContent = `🏁 SPD ${eff.speed} · STA ${eff.stamina} · GRT ${eff.grit} · Wins ${pet.raceStats.wins}`;
  }

  const eqEl = document.getElementById('equippedSlots');
  if (eqEl) {
    const slots = [['head', 'Hat'], ['face', 'Face'], ['neck', 'Neck']];
    eqEl.innerHTML = slots
      .map(([slot, label]) => {
        const item = pet.equipped[slot] ? getItemById(pet.equipped[slot]) : null;
        return item
          ? `<button class="equip-chip" data-unequip="${slot}" title="Click to unequip">${item.icon} ${item.name} ✕</button>`
          : `<span class="equip-chip" style="opacity:0.55">${label}: None</span>`;
      })
      .join('');
    eqEl.querySelectorAll('[data-unequip]').forEach((btn) => {
      btn.onclick = () => onUnequip(btn.dataset.unequip);
    });
  }

  const bagEl = document.getElementById('foodMenu');
  const entries = listBackpackEntries(gameState, activeBagCategory);

  if (!entries.length) {
    bagEl.innerHTML = `<div class="empty-hint">Backpack empty here. Gather in zones, visit <strong>🛒 Market</strong>, or win races!</div>`;
  } else {
    bagEl.innerHTML = entries
      .map(({ item, count }) => {
        const taste = item.category === 'food' ? getTasteBadge(pet, item) : '';
        const actionLabel =
          item.category === 'food' ? 'Feed'
          : item.category === 'accessory' ? 'Equip'
          : item.category === 'rare' ? 'Auction'
          : item.category === 'material' ? 'Build'
          : item.category === 'decor' ? 'Room'
          : 'Use';
        const actionType =
          item.category === 'rare' ? 'auction'
          : item.category === 'material' ? 'community'
          : item.category === 'decor' ? 'decor'
          : 'use';

        return `
          <div class="bag-row">
            <div class="bag-row-meta">
              <strong>${item.label} <small>×${count}</small>${taste ? ` ${taste}` : ''}</strong>
              <small>${item.desc}</small>
            </div>
            <button class="tiny-btn" data-action="${actionType}" data-id="${item.id}">${actionLabel}</button>
          </div>
        `;
      })
      .join('');

    bagEl.querySelectorAll('button[data-id]').forEach((btn) => {
      btn.onclick = () => {
        if (btn.dataset.action === 'auction') onOpenAuctionSell(btn.dataset.id);
        else if (btn.dataset.action === 'community' && onOpenCommunity) onOpenCommunity('community');
        else if (btn.dataset.action === 'decor' && onOpenApartments) onOpenApartments();
        else onUseItem(btn.dataset.id);
      };
    });
  }

  const weather = getWeatherPhase(gameState.clock);
  const jobSelect = document.getElementById('jobSelect');
  const prevVal = jobSelect.value;
  jobSelect.innerHTML = JOBS.map((job) => {
    const perk =
      (weather === 'Drizzle' && job.id === 'pond_crew') ||
      (weather === 'Breeze' && job.id === 'runner')
        ? ' ★+3c'
        : '';
    return `<option value="${job.id}">${job.label} · E:${job.energyCost} H:${job.hungerCost}${perk}</option>`;
  }).join('');
  if (prevVal && JOBS.some((j) => j.id === prevVal)) jobSelect.value = prevVal;
}