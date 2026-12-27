// Reflect the pointer on the glass edge. Touch panels use their steady top light.
export function bindGlass() {
  const fine = matchMedia('(hover: hover) and (prefers-reduced-motion: no-preference) and (prefers-reduced-transparency: no-preference)');
  for (const panel of document.querySelectorAll('.liquid-pod,.spatial-drawer,dialog.aura-modal')) {
    let frame, point;
    panel.addEventListener('pointermove', event => {
      if (event.pointerType !== 'mouse' || !fine.matches) return;
      point = event;
      if (frame) return;
      frame = requestAnimationFrame(() => {
        frame = 0;
        const box = panel.getBoundingClientRect();
        panel.style.setProperty('--shine-x', Math.round(point.clientX - box.left) + 'px');
        panel.style.setProperty('--shine-y', Math.round(point.clientY - box.top) + 'px');
      });
    }, { passive: true });
    panel.addEventListener('pointerleave', () => {
      cancelAnimationFrame(frame);
      frame = 0;
      panel.style.removeProperty('--shine-x');
      panel.style.removeProperty('--shine-y');
    });
  }
}

// The header is a drag handle. Keep the body available for scrolling, text editing and faders.
export function bindSheets(close) {
  const narrow = matchMedia('(max-width: 768px)');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  for (const sheet of document.querySelectorAll('.spatial-drawer')) {
    const body = sheet.querySelector('.drawer-body');
    const syncEdge = () => body.classList.toggle('has-more', body.scrollHeight - body.clientHeight - body.scrollTop > 2);
    const observer = new ResizeObserver(syncEdge);
    observer.observe(body);
    for (const child of body.children) observer.observe(child);
    body.addEventListener('scroll', syncEdge, { passive: true });
    let drag = null;
    const finish = e => {
      if (!drag || e.pointerId !== drag.id) return;
      const { y, distance, time, velocity } = drag;
      drag = null;
      sheet.style.removeProperty('transition');
      sheet.style.removeProperty('transform');
      const speed = e.timeStamp - time < 90 ? velocity : 0;
      if (e.type === 'pointerup' && distance > 10 && e.clientY >= y - 5 &&
          distance + speed * 120 >= Math.min(110, sheet.clientHeight / 3)) close();
    };
    sheet.addEventListener('pointerdown', e => {
      if (!narrow.matches || !e.isPrimary || e.button !== 0 || e.target.closest('button') ||
          !e.target.closest('.drawer-head,.sheet-grabber')) return;
      const offset = new DOMMatrix(getComputedStyle(sheet).transform).m42;
      sheet.setPointerCapture(e.pointerId);
      drag = { id: e.pointerId, start: e.clientY - offset, y: e.clientY, distance: 0, time: e.timeStamp, velocity: 0 };
    });
    sheet.addEventListener('pointermove', e => {
      if (!drag || drag.id !== e.pointerId) return;
      const dy = e.clientY - drag.start;
      drag.velocity = (e.clientY - drag.y) / Math.max(1, e.timeStamp - drag.time);
      drag.time = e.timeStamp;
      drag.y = e.clientY;
      drag.distance = Math.max(0, dy);
      if (Math.abs(dy) < 5 || reduced.matches) return;
      sheet.style.transition = 'none';
      sheet.style.transform = 'translateY(' + (dy < 0 ? dy / (6 - dy / 10) : dy) + 'px)';
    });
    for (const name of ['pointerup', 'pointercancel', 'lostpointercapture']) sheet.addEventListener(name, finish);
  }
}

// Closed or visually occluded panels must leave keyboard navigation too.
export function syncSurfaces() {
  const { zen, hasDrawer, harmoniaOpen } = document.body.dataset;
  const mobile = innerWidth <= 768;
  const covered = mobile && hasDrawer === 'true';
  const cinema = zen === 'true';
  const pad = harmoniaOpen === 'true';
  const timerHidden = pad && (mobile || innerHeight < 650);
  for (const id of ['topBar', 'spatialDock', 'flowTimerPod', 'harmoniaPod']) {
    const el = document.getElementById(id);
    el.inert = covered || cinema || (id === 'flowTimerPod' && timerHidden) || (id === 'harmoniaPod' && !pad);
  }
  document.getElementById('zenExitBtn').inert = !cinema;
  document.querySelectorAll('.spatial-drawer').forEach(sheet => {
    sheet.inert = cinema || sheet.dataset.open !== 'true';
  });
}
