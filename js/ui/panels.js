import { getSelectedPet } from '../core/state.js';
import { FOODS } from '../food/catalog.js';
import { JOBS, estimateJobPay } from '../jobs/registry.js';

export function renderFoodAndJobs(gameState, onFeedFood) {
  const pet = getSelectedPet(gameState);
  const foodMenu = document.getElementById('foodMenu');
  foodMenu.innerHTML = FOODS.map(f => `
    <button class="food-btn" data-food="${f.name}">
      ${f.name} <small>(${f.cost}c)</small>
    </button>
  `).join('');
  foodMenu.querySelectorAll('.food-btn').forEach(btn => {
    btn.onclick = () => {
      const item = FOODS.find(x => x.name === btn.dataset.food);
      if (item) onFeedFood(item);
    };
  });

  const jobSelect = document.getElementById('jobSelect');
  const prevVal = jobSelect.value;
  jobSelect.innerHTML = JOBS.map(j => {
    const est = estimateJobPay(pet, j);
    return `<option value="${j.id}">${j.label} (${j.duration}s • ~${est}c)</option>`;
  }).join('');
  if (prevVal && JOBS.some(j => j.id === prevVal)) jobSelect.value = prevVal;
}