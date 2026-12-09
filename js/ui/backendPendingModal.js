const PENDING_MODAL_ID = 'kibimoriBackendPendingModal';
const PENDING_STYLE_ID = 'kibimoriBackendPendingStyle';

const PENDING_MESSAGE_LINE_1 = 'Feature not implemented yet, backend server still has to be set up.';
const PENDING_MESSAGE_LINE_2 = 'Your already-written server and account code is safely saved in _archive/future-backend for later setup.';

function ensurePendingModalStyles() {
  if (typeof document === 'undefined') return;
  if (document.getElementById(PENDING_STYLE_ID)) return;

  const style = document.createElement('style');
  style.id = PENDING_STYLE_ID;
  style.textContent = `
    .backend-pending-btn {
      opacity: 0.62;
      filter: grayscale(0.45);
      cursor: pointer;
    }
    #${PENDING_MODAL_ID} {
      position: fixed;
      inset: 0;
      z-index: 9999;
      display: none;
      align-items: center;
      justify-content: center;
      background: rgba(10, 14, 22, 0.72);
      backdrop-filter: blur(3px);
      padding: 16px;
    }
    #${PENDING_MODAL_ID}.is-open {
      display: flex;
    }
    #${PENDING_MODAL_ID} .kb-pending-card {
      width: min(460px, 100%);
      background: #181d28;
      color: #f3f6fb;
      border: 1px solid rgba(255, 255, 255, 0.14);
      border-radius: 14px;
      box-shadow: 0 20px 50px rgba(0, 0, 0, 0.55);
      padding: 20px 22px;
      font-family: inherit;
    }
    #${PENDING_MODAL_ID} .kb-pending-head {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 12px;
      margin-bottom: 12px;
    }
    #${PENDING_MODAL_ID} .kb-pending-title {
      margin: 0;
      font-size: 1.05rem;
      font-weight: 700;
    }
    #${PENDING_MODAL_ID} .kb-pending-close {
      background: rgba(255, 255, 255, 0.08);
      color: #f3f6fb;
      border: 1px solid rgba(255, 255, 255, 0.14);
      border-radius: 8px;
      width: 32px;
      height: 32px;
      font-size: 1rem;
      line-height: 1;
      cursor: pointer;
    }
    #${PENDING_MODAL_ID} .kb-pending-badge {
      display: inline-block;
      font-size: 0.75rem;
      font-weight: 600;
      text-transform: uppercase;
      letter-spacing: 0.04em;
      color: #f7c96b;
      background: rgba(247, 201, 107, 0.14);
      border: 1px solid rgba(247, 201, 107, 0.35);
      border-radius: 999px;
      padding: 3px 10px;
      margin-bottom: 12px;
    }
    #${PENDING_MODAL_ID} .kb-pending-body p {
      margin: 0 0 10px 0;
      line-height: 1.5;
      color: #dce3f0;
    }
    #${PENDING_MODAL_ID} .kb-pending-actions {
      display: flex;
      justify-content: flex-end;
      margin-top: 16px;
    }
    #${PENDING_MODAL_ID} .kb-pending-ok {
      background: #3b6ef6;
      color: #ffffff;
      border: none;
      border-radius: 8px;
      padding: 8px 16px;
      font-weight: 600;
      cursor: pointer;
    }
  `;
  document.head.appendChild(style);
}

function ensurePendingModalElement() {
  if (typeof document === 'undefined') return null;
  ensurePendingModalStyles();

  let modal = document.getElementById(PENDING_MODAL_ID);
  if (modal) return modal;

  modal = document.createElement('div');
  modal.id = PENDING_MODAL_ID;
  modal.setAttribute('role', 'dialog');
  modal.setAttribute('aria-modal', 'true');
  modal.innerHTML = `
    <div class="kb-pending-card">
      <div class="kb-pending-head">
        <h3 class="kb-pending-title" id="kbPendingTitle">🚧 Backend Status</h3>
        <button type="button" class="kb-pending-close" id="kbPendingCloseX" aria-label="Close">✕</button>
      </div>
      <div class="kb-pending-badge">Backend status</div>
      <div class="kb-pending-body">
        <p id="kbPendingLine1">${PENDING_MESSAGE_LINE_1}</p>
        <p id="kbPendingLine2">${PENDING_MESSAGE_LINE_2}</p>
      </div>
      <div class="kb-pending-actions">
        <button type="button" class="kb-pending-ok" id="kbPendingOk">Got it</button>
      </div>
    </div>
  `;

  const closeModal = () => {
    modal.classList.remove('is-open');
  };

  modal.querySelector('#kbPendingCloseX')?.addEventListener('click', closeModal);
  modal.querySelector('#kbPendingOk')?.addEventListener('click', closeModal);
  modal.addEventListener('click', (ev) => {
    if (ev.target === modal) closeModal();
  });
  document.addEventListener('keydown', (ev) => {
    if (ev.key === 'Escape' && modal.classList.contains('is-open')) {
      closeModal();
    }
  });

  document.body.appendChild(modal);
  return modal;
}

export function showBackendPendingModal(featureLabel = 'Feature') {
  const modal = ensurePendingModalElement();
  if (!modal) return;

  const titleEl = modal.querySelector('#kbPendingTitle');
  const line1El = modal.querySelector('#kbPendingLine1');
  const line2El = modal.querySelector('#kbPendingLine2');

  if (titleEl) titleEl.textContent = `🚧 ${featureLabel}`;
  if (line1El) line1El.textContent = PENDING_MESSAGE_LINE_1;
  if (line2El) line2El.textContent = PENDING_MESSAGE_LINE_2;

  modal.classList.add('is-open');
}