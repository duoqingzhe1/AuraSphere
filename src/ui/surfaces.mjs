// One lens per segmented control. Read the *current* position before
// retargeting so rapid keyboard / touch switches do not snap to an old tab.
export function lensSteps(start, end, width) {
  const stretch = Math.min(0.48, Math.abs(end - start) / Math.max(1,width) * 0.22);
  return [
    [0, start, 1, 1],
    [0.34, start + (end-start)*0.48, 1+stretch, 0.88],
    [0.72, end + Math.sign(end-start)*3, 0.95, 1.05],
    [1, end, 1, 1],
  ];
}

export function moveLens(el, button, immediate = false) {
  const from = el.getBoundingClientRect();
  const rail = el.parentElement.getBoundingClientRect();
  const x = button.offsetLeft;
  const width = button.offsetWidth;
  const start = from.left - rail.left + (from.width-width)/2;
  for (const anim of el.getAnimations()) if (anim.id === 'glide') anim.cancel();
  el.style.setProperty('--glider-x', x+'px');
  el.style.setProperty('--glider-w', width+'px');
  if (immediate || width < 1 || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const frames = lensSteps(start,x,width).map(([offset,left,sx,sy]) => ({
    offset, transform: `translate3d(${left}px,0,0) scale(${sx},${sy})`,
    easing: offset === 0 ? 'cubic-bezier(.35,0,.74,.65)' : 'cubic-bezier(.15,.55,.35,1)',
  }));
  el.animate(frames, { id: 'glide', duration: 510 });
}

export function bindGlass() {
  const reduced = matchMedia('(prefers-reduced-motion: reduce), (prefers-reduced-transparency: reduce), (forced-colors: active)');
  for (const panel of document.querySelectorAll('.liquid-pod,.spatial-drawer,dialog.aura-modal')) {
    const rail = panel.matches('#topBar,#spatialDock');
    const wave = rail && document.createElement('span');
    if (rail) {
      wave.className = 'glass-wave';
      wave.setAttribute('aria-hidden','true');
      panel.append(wave);
    }
    let frame, x, y, timer;
    const reflect = (cx,cy) => {
      if (reduced.matches) return;
      x = cx;
      y = cy;
      if (frame) return;
      frame = requestAnimationFrame(() => {
        frame = 0;
        const box = panel.getBoundingClientRect();
        panel.style.setProperty('--shine-x', Math.round(x-box.left)+'px');
        panel.style.setProperty('--shine-y', Math.round(y-box.top)+'px');
        panel.dataset.lit = 'true';
      });
    };
    const reset = () => {
      cancelAnimationFrame(frame);
      frame = 0;
      panel.removeAttribute('data-lit');
      panel.style.removeProperty('--shine-x');
      panel.style.removeProperty('--shine-y');
    };
    panel.addEventListener('pointermove', e => {
      if (e.pointerType !== 'touch') reflect(e.clientX,e.clientY);
    }, {passive:true});
    panel.addEventListener('pointerleave', e => {
      if (e.pointerType !== 'touch') reset();
    });
    if (!rail) continue;
    const pulse = (cx,cy) => {
      if (reduced.matches) return;
      reflect(cx,cy);
      const box = panel.getBoundingClientRect();
      wave.style.transformOrigin = (cx-box.left)+'px '+(cy-box.top)+'px';
      wave.style.setProperty('--tap-x',(cx-box.left)+'px');
      wave.style.setProperty('--tap-y',(cy-box.top)+'px');
      wave.getAnimations().forEach(a => a.cancel());
      wave.animate([
        {opacity:0.86,transform:'scale(.22,.56)'},
        {opacity:0.56,transform:'scale(.70,.98)',offset:0.38},
        {opacity:0,transform:'scale(1,1)'}
      ],{duration:620,easing:'cubic-bezier(.16,.55,.3,1)'});
      clearTimeout(timer);
      timer = setTimeout(() => { if (!panel.matches(':hover') || !matchMedia('(hover:hover)').matches) reset(); },700);
    };
    panel.addEventListener('pointerdown', e => {
      if (e.button === 0) pulse(e.clientX,e.clientY);
    }, {passive:true});
    panel.addEventListener('focusin', e => {
      if (!e.target.matches(':focus-visible')) return;
      const r = e.target.getBoundingClientRect();
      pulse(r.left + r.width/2,r.top + r.height/2);
    });
    reduced.addEventListener('change',reset);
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
  document.getElementById('zenControls').inert = !cinema || document.body.dataset.still === 'true';
  document.querySelectorAll('.spatial-drawer').forEach(sheet => {
    sheet.inert = cinema || sheet.dataset.open !== 'true';
  });
}
