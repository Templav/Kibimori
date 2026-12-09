import { getSelectedPet } from '../core/state.js';

export function renderJobOverlay(gameState, onInput) {
  const host = document.getElementById('jobOverlay');
  if (!host) return;

  const pet = getSelectedPet(gameState);
  const job = pet?.runtime?.job;

  if (!job || pet.runtime.state !== 'WORKING') {
    host.hidden = true;
    host.innerHTML = '';
    return;
  }

  host.hidden = false;

  if (job.phase === 'CHECKPOINT') {
    host.innerHTML = `
      <div class="micro-card">
        <div class="micro-head">
          <strong>${pet.dna.name} • ${job.label}</strong>
          <span>Pot: ${job.pot}c (x${(1 + job.streak * 0.2).toFixed(1)}) • ${job.checkpointTimer.toFixed(1)}s</span>
        </div>
        <div class="micro-instruction">Round ${job.roundsCleared}/${job.maxRounds} cleared! Cash out safely or push your luck?</div>
        <div class="micro-actions">
          <button type="button" class="primary" id="btnMicroPush">Push Luck (Round ${job.roundsCleared + 1})</button>
          <button type="button" class="teal" id="btnMicroCash">Cash Out (${Math.round(job.pot * (1 + job.streak * 0.2))}c)</button>
        </div>
      </div>
    `;
    host.querySelector('#btnMicroPush').onclick = () => onInput('push');
    host.querySelector('#btnMicroCash').onclick = () => onInput('cashout');
    return;
  }

  const m = job.micro;
  const pct = Math.max(0, Math.min(100, (m.timeLeft / m.duration) * 100));

  let bodyHtml = '';
  if (m.kind === 'mash') {
    bodyHtml = `
      <div class="micro-instruction">${m.instruction} — <strong>${m.hits}/${m.targetHits}</strong></div>
      <button type="button" class="primary micro-big-btn" id="btnMicroAction">MASH! (${m.hits}/${m.targetHits})</button>
    `;
  } else if (m.kind === 'timing') {
    const cursorPct = Math.round(m.cursor * 100);
    const leftPct = Math.round(m.zoneStart * 100);
    const widthPct = Math.round((m.zoneEnd - m.zoneStart) * 100);
    bodyHtml = `
      <div class="micro-instruction">${m.instruction}</div>
      <div class="timing-track">
        <div class="timing-zone" style="left:${leftPct}%;width:${widthPct}%"></div>
        <div class="timing-cursor" style="left:${cursorPct}%"></div>
      </div>
      <button type="button" class="primary micro-big-btn" id="btnMicroAction">SNAP NOW!</button>
    `;
  } else {
    bodyHtml = `
      <div class="micro-instruction">${m.instruction}</div>
      <div class="micro-choices">
        ${m.options.map(opt => `<button type="button" class="micro-choice" data-code="${opt.code}">[${opt.code}] ${opt.label}</button>`).join('')}
      </div>
    `;
  }

  host.innerHTML = `
    <div class="micro-card">
      <div class="micro-head">
        <strong>⚡ ${m.title} (${pet.dna.name})</strong>
        <span>Pot: ${job.pot}c • ${m.timeLeft.toFixed(1)}s</span>
      </div>
      <div class="micro-timer-bg"><div class="micro-timer-fill" style="width:${pct}%"></div></div>
      ${bodyHtml}
    </div>
  `;

  const actionBtn = host.querySelector('#btnMicroAction');
  if (actionBtn) actionBtn.onclick = () => onInput('action');

  host.querySelectorAll('.micro-choice').forEach(btn => {
    btn.onclick = () => onInput('choice', btn.dataset.code);
  });
}