import { playUiClick } from '../core/audio.js';
import { SCENE_MAPS } from '../map/scenes.js';

export function setupMapNav(navigator, onNavigate) {
  const btnBack = document.getElementById('btnMapBack');
  const btnFwd = document.getElementById('btnMapForward');
  const select = document.getElementById('mapSelect');

  if (select) {
    select.innerHTML = Object.values(SCENE_MAPS)
      .map((m) => `<option value="${m.id}">${m.icon} ${m.label}</option>`)
      .join('');
    select.onchange = () => {
      playUiClick(580);
      navigator.goTo(select.value);
      if (onNavigate) onNavigate(navigator.current());
    };
  }

  if (btnBack) {
    btnBack.onclick = () => {
      playUiClick(460);
      if (navigator.back() && onNavigate) onNavigate(navigator.current());
    };
  }

  if (btnFwd) {
    btnFwd.onclick = () => {
      playUiClick(620);
      if (navigator.forward() && onNavigate) onNavigate(navigator.current());
    };
  }

  function render() {
    const cur = navigator.current();
    if (btnBack) btnBack.disabled = !navigator.canBack();
    if (btnFwd) btnFwd.disabled = !navigator.canForward();
    if (select && select.value !== cur.id) select.value = cur.id;
  }

  render();
  return { render };
}