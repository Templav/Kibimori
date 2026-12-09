import { playUiClick } from '../core/audio.js';

export const BACKEND_PENDING_MSG = 'Feature not implemented yet, backend server still has to be set up.';

export function showBackendPendingModal(featureLabel = 'This feature') {
  playUiClick(340);
  let dlg = document.getElementById('backendPendingDialog');
  if (!dlg) {
    dlg = document.createElement('dialog');
    dlg.id = 'backendPendingDialog';
    dlg.className = 'wide-modal';
    dlg.style.maxWidth = '420px';
    dlg.innerHTML = `
      <div class="modal-top">
        <div>
          <h2 class="modal-title" id="pendingTitle">🚧 Coming Soon</h2>
          <p class="modal-sub" id="pendingSub">Backend status</p>
        </div>
        <button class="icon-btn" id="btnClosePendingX" aria-label="Close">✕</button>
      </div>
      <div class="menu-form">
        <div class="feedback-banner" id="pendingMsgBox">${BACKEND_PENDING_MSG}</div>
        <small class="menu-hint">Your already-written server and account code is safely saved in _archive/future-backend for later setup.</small>
      </div>
      <div class="modal-actions">
        <button class="primary" id="btnClosePendingOk">Close</button>
      </div>
    `;
    document.body.appendChild(dlg);
    dlg.querySelector('#btnClosePendingX').onclick = () => dlg.close();
    dlg.querySelector('#btnClosePendingOk').onclick = () => dlg.close();
  }

  dlg.querySelector('#pendingTitle').textContent = `🚧 ${featureLabel}`;
  dlg.querySelector('#pendingMsgBox').textContent = BACKEND_PENDING_MSG;
  if (!dlg.open) dlg.showModal();
}