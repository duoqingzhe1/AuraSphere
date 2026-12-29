// The tab strip is the browsing order. Shared recipes keep their separate,
// append-only wire order even when two scenes are featured at the front.
export function nextView(ids, current, delta) {
  const i = ids.indexOf(current);
  return ids[(i + delta + ids.length) % ids.length];
}

export function gesture(dx, dy, width) {
  if (Math.max(Math.abs(dx),Math.abs(dy)) < 12) return 'tap';
  if (Math.abs(dx) < Math.min(110, width * 0.16) || Math.abs(dx) < Math.abs(dy) * 1.8) return 'cancel';
  return dx < 0 ? 'next' : 'prev';
}

export function bindSceneView({ photos, worldCanvas, setWorld, getWorld, toggleAudio, onFold }) {
  const byId = id => document.getElementById(id);
  const tabs = [...document.querySelectorAll('.world-tab')];
  const order = tabs.map(tab => tab.dataset.world);
  const dialog = byId('scenePicker');
  const grid = byId('sceneGrid');
  const controls = byId('zenControls');
  const layout = document.body.dataset;
  const inZen = () => layout.zen === 'true';
  const modal = () => document.querySelector('dialog[open]');
  const rotate = delta => setWorld(nextView(order, getWorld(), delta));
  const detail = byId('timerDetailBtn');
  detail.addEventListener('click', () => {
    const expanded = detail.getAttribute('aria-expanded') !== 'true';
    detail.setAttribute('aria-expanded', String(expanded));
    detail.setAttribute('aria-label', expanded ? '收起时长和天光设置' : '展开时长和天光设置');
    detail.querySelector('span').textContent = expanded ? '收起' : '调时';
    byId('flowTimerPod').scrollTop = 0;
    onFold(!expanded);
  });

  // Use the same decoded WebPs as the renderer. A missing thumbnail still
  // leaves a named, focusable button if an image was damaged.
  let opener;
  const open = event => {
    if (modal()) return;
    opener = event.currentTarget;
    if (!grid.childElementCount) {
      for (const tab of tabs) {
        const id = tab.dataset.world;
        const button = document.createElement('button');
        button.type = 'button';
        button.className = 'scene-card';
        button.dataset.scene = id;
        if (photos[id]) {
          const thumb = photos[id].cloneNode(false);
          thumb.alt = '';
          thumb.draggable = false;
          button.append(thumb);
        }
        const name = document.createElement('span');
        name.textContent = tab.textContent.trim();
        button.append(name);
        button.addEventListener('click', () => {
          if (id !== getWorld()) setWorld(id);
          dialog.close();
        });
        grid.append(button);
      }
    }
    const current = order.indexOf(getWorld());
    for (const [i, b] of Array.from(grid.children).entries()) {
      b.setAttribute('aria-pressed', String(i === current));
      b.autofocus = i === current;
    }
    dialog.showModal();
    grid.children[current]?.focus();
  };
  byId('scenePickerBtn').addEventListener('click', open);
  byId('zenScenesBtn').addEventListener('click', open);
  byId('sceneCloseBtn').addEventListener('click', () => dialog.close());
  dialog.addEventListener('click', e => {
    if (e.target !== dialog) return;
    const r = dialog.getBoundingClientRect();
    if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) dialog.close();
  });
  grid.addEventListener('keydown', e => {
    const i = Array.from(grid.children).indexOf(document.activeElement);
    if (i < 0) return;
    const cols = getComputedStyle(grid).gridTemplateColumns.split(' ').length;
    const next = { ArrowLeft: i-1, ArrowRight: i+1, ArrowDown: i+cols, ArrowUp: i-cols,
      Home: 0, End: order.length-1 }[e.key];
    if (next === undefined) return;
    e.preventDefault();
    grid.children[(next + order.length) % order.length].focus();
  });

  // A keyboard user browsing the transport keeps focus even after idle.
  // Hiding the transport must leave no invisible, clickable targets behind.
  let timer, touch, keyboard = false;
  const rest = () => {
    clearTimeout(timer);
    if (!inZen() || modal() || keyboard) return;
    if (controls.contains(document.activeElement)) worldCanvas.focus({ preventScroll: true });
    controls.inert = true;
    layout.still = 'true';
  };
  const wake = () => {
    clearTimeout(timer);
    if (!inZen() || modal()) return;
    if (layout.still === 'true') layout.still = 'false';
    controls.inert = false;
    if (!keyboard) timer = setTimeout(rest, 2850);
  };
  dialog.addEventListener('close', () => opener?.focus({ preventScroll: true }));
  for (const el of document.querySelectorAll('dialog')) el.addEventListener('close', wake);
  document.addEventListener('zenchange', () => {
    keyboard = false;
    touch = null;
    wake();
  });
  controls.addEventListener('pointerdown', wake);
  controls.addEventListener('click', wake);
  // A fling on the canvas is handled locally. Otherwise Chromium's scroll
  // suppression can consume the first tap on the transport after a swipe.
  worldCanvas.addEventListener('touchmove', e => {
    if (inZen() && !modal() && e.cancelable) e.preventDefault();
  }, { passive: false });
  byId('zenPrevBtn').addEventListener('click', () => rotate(-1));
  byId('zenNextBtn').addEventListener('click', () => rotate(1));
  byId('zenPlayBtn').addEventListener('click', toggleAudio);
  window.addEventListener('keydown', e => {
    if (!inZen() || modal() || e.isComposing || e.defaultPrevented || e.altKey || e.ctrlKey || e.metaKey) return;
    if (e.key === 'Tab') {
      keyboard = true;
      wake();
    } else if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
      e.preventDefault();
      if (!e.repeat) rotate(e.key === 'ArrowRight' ? 1 : -1);
      wake();
    } else if (e.key === ' ' && !controls.contains(document.activeElement)) {
      e.preventDefault();
      if (!e.repeat) toggleAudio();
      wake();
    }
  });
  window.addEventListener('pointermove', e => {
    if (!inZen() || e.pointerType !== 'mouse' || !(e.movementX || e.movementY)) return;
    keyboard = false;
    wake();
  }, { passive: true });
  window.addEventListener('pointerdown', e => {
    if (!inZen() || modal()) return;
    keyboard = false;
    if (e.target !== worldCanvas) return;
    if (!e.isPrimary || e.button !== 0) { touch = null; return; }
    clearTimeout(timer);
    touch = { id: e.pointerId, x: e.clientX, y: e.clientY };
  }, { passive: true });
  window.addEventListener('pointerup', e => {
    if (!touch || touch.id !== e.pointerId || !inZen() || modal()) return;
    const action = gesture(e.clientX - touch.x, e.clientY - touch.y, innerWidth);
    touch = null;
    if (action === 'tap' && layout.still !== 'true') { rest(); return; }
    if (action === 'prev' || action === 'next') rotate(action === 'next' ? 1 : -1);
    wake();
  });
  window.addEventListener('pointercancel', () => { touch = null; wake(); });
}
