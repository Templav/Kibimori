import { playUiClick } from '../core/audio.js';

export function showQuickTutorial() {
  playUiClick(580);
  const existing = document.getElementById('kibimoriTutorialDialog');
  if (existing) {
    if (!existing.open) existing.showModal();
    return;
  }

  const dlg = document.createElement('dialog');
  dlg.id = 'kibimoriTutorialDialog';
  dlg.className = 'wide-modal';
  dlg.innerHTML = `
    <div class="modal-top">
      <div>
        <h2 class="modal-title">❓ Kibimori Quick Starter Guide</h2>
        <p class="modal-sub">The basics to get started—discover the rest as you explore!</p>
      </div>
      <button class="icon-btn" id="btnCloseTut">✕</button>
    </div>
    <div class="menu-form">
      <div class="credit-block">
        <h4>1. Moving &amp; Zone Maps</h4>
        <p class="shop-desc">Drag to pan or scroll to zoom on the Central Hub. Click spots/pets to jump into dedicated areas, and use <strong>← / →</strong> in the top bar to step back or forward.</p>
      </div>
      <div class="credit-block">
        <h4>2. Care, Drawing &amp; Skills</h4>
        <p class="shop-desc">Use <strong>🎒 Bag &amp; Care</strong> to feed, clean, train, or send pets on shifts. Open <strong>🎨 Create / Draw</strong> to customize pets or draw your own creature with joints. Open <strong>🏆 Skills &amp; Town</strong> for skills, class paths, and town building.</p>
      </div>
      <div class="credit-block">
        <h4>3. Arenas, Friends, Saves &amp; Accounts</h4>
        <p class="shop-desc">Sign up/in from <strong>☰ Menu</strong> to get a <strong>#4-char tag</strong>, <strong>OG badge</strong>, and <strong>5 save slots</strong>. Use <strong>🪪 Profile &amp; Friends</strong> for friends/trophies and <strong>🎁 Gift / Trade</strong> to share items.</p>
      </div>
    </div>
    <div class="modal-actions">
      <button class="primary" id="btnGotItTut">Got It — Let's Play!</button>
    </div>
  `;
  document.body.appendChild(dlg);
  dlg.querySelector('#btnCloseTut').onclick = () => dlg.close();
  dlg.querySelector('#btnGotItTut').onclick = () => dlg.close();
  dlg.showModal();
}