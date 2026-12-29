const { capture } = require('./browser.cjs');
const assert = require('node:assert/strict');
const path = require('node:path');

module.exports = async function checkStudio(page, url, dir, checkBounds, audit) {
  const click = selector => page.locator(selector).click();
  const key = k => page.keyboard.press(k);
  const state = () => page.evaluate(() => window.__AURASPHERE__.getState());
  const settle = async () => {
    await page.evaluate(() => Promise.all(document.getAnimations()
      .filter(a => a.effect.getTiming().iterations === 1)
      .map(a => a.finished.catch(() => {}))));
    await page.waitForTimeout(80);
  };
  const snap = file => capture(page, { path: path.join(dir, file + '.png') });
  const focus = () => page.evaluate(() => document.activeElement?.id);
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.goto(url);
  await page.reload();
  await page.waitForFunction(() => Boolean(window.__AURASPHERE__));
  assert.equal((await state()).stats.todayMinutes, 25);
  assert.equal((await state()).stats.completedSessions, 1);
  assert.equal((await state()).stats.streakDays, 1);
  const matrix = [];
  for (const [width, height] of [[390, 844], [1920, 1080], [1440, 900]]) {
    await page.setViewportSize({ width, height });
    if (width === 390) {
      await page.click('#timerDetailBtn[aria-expanded="false"]');
      await settle();
    }
    for (const theme of ['obsidian', 'mist']) {
      if ((await state()).theme !== theme) await click('#themeBtn');
      await settle();
      const label = width + 'x' + height + ' ' + theme;
      await checkBounds(page, label, width > 768);
      const report = await audit(page, theme);
      const c = report.contrasts;
      assert.ok(Math.min(c.titleOverDarkShader, c.titleOverBrightShader, c.timerOverDarkShader, c.timerOverBrightShader) >= 7, label);
      assert.ok(c.ctaContrast >= 4.5, label);
      assert.deepEqual(await page.evaluate(() => {
        const bad = [];
        for (const el of document.querySelectorAll('.liquid-pod,.spatial-drawer,dialog.aura-modal')) {
          const style = getComputedStyle(el);
          if (!style.backdropFilter.includes('blur(28px)') || !style.boxShadow.includes('inset')) bad.push(el.id);
        }
        for (const el of document.querySelectorAll('#topBar button,#spatialDock button,#flowTimerPod button,#circadianSlider,#masterVolumeSlider')) {
          const r = el.getBoundingClientRect();
          if (innerWidth <= 768 && (r.width < 44 || r.height < 44)) bad.push(el.id || el.textContent);
        }
        return bad;
      }), [], label + ' touch and glass');
      matrix.push({ label, dpr: await page.evaluate(() => devicePixelRatio), coverage: report.chromePct });
      if (width === 390 || width === 1920) await snap('studio_' + width + '_' + theme);
      for (const name of ['Mixer', 'Breath', 'Journal', 'Stats']) {
        const id = name.toLowerCase() + 'Drawer';
        const btn = '#open' + name + 'Btn';
        await click(btn);
        await settle();
        assert.equal((await state()).activeDrawer, id);
        await checkBounds(page, label + ' ' + id);
        assert.equal(await page.evaluate(id => {
          const body = document.querySelector('#' + id + ' .drawer-body');
          return body.scrollWidth <= body.clientWidth + 1;
        }, id), true, label + ' ' + id + ' internal overflow');
        if (name === 'Mixer' && width === 390 && theme === 'mist') await snap('studio_mobile_mixer');
        await key('Escape');
        assert.equal(await focus(), btn.slice(1), 'drawer focus return');
        await settle();
      }
    }
  }
  assert.ok(matrix.every(m => m.dpr === 2));
  for (const [width, height] of [[320, 568], [375, 667], [568, 320], [667, 375], [844, 390]]) {
    await page.setViewportSize({ width, height });
    await settle();
    assert.ok(await page.evaluate(() => {
      const btn = document.querySelector('#timerToggleBtn');
      const r = btn.getBoundingClientRect();
      const pod = document.querySelector('#flowTimerPod').getBoundingClientRect();
      const dock = document.querySelector('#spatialDock').getBoundingClientRect();
      return document.querySelector('#circadianSlider').getBoundingClientRect().width >= 44 &&
        r.bottom <= pod.bottom && r.top >= pod.top && r.bottom <= dock.top &&
        btn.contains(document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2));
    }), width + 'x' + height + ' timer action reachable without scrolling');
  }
  await page.setViewportSize({ width: 1440, height: 900 });
  await settle();
  await click('#themeBtn');
  await click('#worldTab-kyoto-rain');
  await key('End');
  assert.equal((await state()).worldId, 'neotokyo-glass');
  for (const id of ['garden-eaves','mountain-cat','kyoto-rain']) {
    await key('ArrowRight');
    assert.equal((await state()).worldId, id);
  }
  await key('Home');
  assert.equal((await state()).worldId, 'garden-eaves');
  await key('ArrowLeft');
  assert.equal((await state()).worldId, 'neotokyo-glass');
  await click('#timerToggleBtn');
  await page.waitForTimeout(120);
  await click('#timerToggleBtn');
  assert.equal(await page.textContent('#timerToggleLabel'), '继续心流');
  await click('#timerResetBtn');
  await click('#masterMuteBtn');
  assert.equal((await state()).masterVolume, 0);
  await click('#masterMuteBtn');
  assert.equal((await state()).masterVolume, 0.78);
  await click('#openHarmoniaBtn');
  await click('[data-harmonia-voice="felt-piano"]');
  await click('#openMixerBtn');
  await settle();
  for (const [width, height] of [[1280, 720], [1024, 768], [800, 700], [1440, 900]]) {
    await page.setViewportSize({ width, height });
    await settle();
    await checkBounds(page, width + ' simultaneous timer, pad and drawer');
    if (width === 1024) await snap('studio_tablet');
  }
  await click('#shareMixBtn');
  await key('a');
  assert.equal((await state()).harmonia.strumCount, 0);
  await key('Escape');
  assert.equal(await focus(), 'shareMixBtn');
  await key('Escape');
  assert.equal((await state()).harmonia.open, true);
  await key('Escape');
  assert.equal((await state()).harmonia.open, false);
  await click('[data-circadian-preset="golden"]');
  await click('#openMixerBtn');
  await page.locator('#faderSlider-rain').press('Home');
  await page.locator('#faderSlider-rain').press('ArrowRight');
  await click('[data-mute-channel="wind"]');
  await click('[data-binaural="theta"]');
  await click('[data-piano-mood="lofi"]');
  await page.fill('#customMixNameInput', 'local mix');
  await click('#saveMixBtn');
  const source = await state();
  assert.equal(source.channels.find(ch => ch.id === 'rain').level, 0.01);
  assert.equal(source.channels.find(ch => ch.id === 'wind').muted, true);
  await page.waitForFunction(() => window.__AURASPHERE__.getState().radarLayout.orbs
    .find(orb => orb.id === 'wind').active === false);
  await click('#shareMixBtn');
  await settle();
  await snap('studio_recipe');
  const link = await page.inputValue('#mixLink');
  const code = new URL(link).hash;
  assert.equal(link, require('../package.json').homepage + code);
  assert.match(code, /^#mix=1\.[a-zA-Z0-9_-]{72}$/);
  assert.equal(link.includes('local'), false);
  await page.evaluate(() => {
    Object.defineProperty(navigator, 'clipboard', { configurable: true, value: {
      writeText: async () => { throw new Error('clipboard unavailable'); },
    } });
  });
  await click('#copyCodeBtn');
  await page.waitForFunction(() => document.querySelector('#mixStatus').textContent.includes('手动'));
  assert.equal(await page.inputValue('#mixLink'), code);
  assert.equal(await page.evaluate(() => document.activeElement.value.slice(document.activeElement.selectionStart, document.activeElement.selectionEnd)), code);
  await page.evaluate(() => {
    navigator.clipboard.writeText = async text => { window.copied = text; };
  });
  await click('#copyMixBtn');
  assert.equal(await page.evaluate(() => window.copied), link);
  await page.fill('#mixImport', '#mix=bad');
  await click('#applyMixBtn');
  assert.equal(await focus(), 'mixImport');
  assert.deepEqual((await state()).channels, source.channels);
  await click('#closeMixBtn');
  await key('Escape');
  await click('#worldTab-alpine-hearth');
  await click('#openStatsBtn');
  await page.locator('#savedMixesList .saved-row').filter({ hasText: 'local mix' }).getByText('载入').click();
  assert.equal((await state()).worldId, source.worldId);
  assert.equal(await page.locator('.world-tab[aria-selected="true"]').getAttribute('data-world'), source.worldId);
  await key('Escape');
  await click('#masterMuteBtn');
  await click('[data-circadian-preset="noon"]');
  await page.goto(url + code);
  await page.waitForFunction(() => window.__AURASPHERE__.getState().circadian.minutesOfDay === 1065);
  assert.equal((await state()).masterVolume, 0);
  await page.reload();
  await page.waitForFunction(() => !!window.__AURASPHERE__);
  const received = await state();
  assert.equal(received.masterVolume, 0.78);
  assert.equal(received.isPlaying, false);
  for (const name of ['worldId', 'composerMood', 'composerLevel', 'binauralMode', 'customMixesCount']) {
    assert.equal(received[name], source[name], name);
  }
  for (const id in source.channels) {
    for (const key of ['level', 'x', 'y', 'muted']) assert.equal(received.channels[id][key], source.channels[id][key]);
  }
  assert.equal(received.circadian.minutesOfDay, 1065);
  assert.equal(received.harmonia.voice, 'felt-piano');
  await click('#worldTab-kyoto-rain');
  await key('Control+k');
  await page.fill('#cmdInput', '配方');
  await key('Enter');
  await page.fill('#mixImport', link);
  await key('Enter');
  assert.equal((await state()).worldId, source.worldId);
  await page.setViewportSize({ width: 390, height: 844 });
  await settle();
  const head = await page.locator('#mixerDrawer .drawer-head').boundingBox();
  await page.mouse.move(head.x + 24, head.y + 12);
  await page.mouse.down();
  await page.mouse.move(head.x + 24, head.y + 155, { steps: 6 });
  await page.mouse.up();
  assert.equal((await state()).activeDrawer, null);
  await settle();

  // No ambient playback. Verify the timer chime at the actual output analyser.
  await page.evaluate(() => {
    const create = AudioContext.prototype.createAnalyser;
    AudioContext.prototype.createAnalyser = function () {
      AudioContext.prototype.createAnalyser = create;
      window.outputProbe = create.call(this);
      return window.outputProbe;
    };
  });
  await click('#timerToggleBtn');
  await page.evaluate(() => window.__AURASPHERE__.completeTimerNowForTest());
  await page.waitForFunction(() => {
    const data = new Float32Array(window.outputProbe.fftSize);
    window.outputProbe.getFloatTimeDomainData(data);
    return data.some(sample => Math.abs(sample) > 0.001);
  }, null, { timeout: 4500 });
  assert.equal((await state()).isPlaying, false);
  await click('#masterMuteBtn');
  await page.waitForTimeout(450);
  assert.ok(await page.evaluate(() => {
    const data = new Float32Array(window.outputProbe.fftSize);
    window.outputProbe.getFloatTimeDomainData(data);
    return data.every(sample => Math.abs(sample) < 0.0001);
  }));

  await click('#openJournalBtn');
  await page.fill('#capsuleInput', 'private draft');
  await click('#addCapsuleBtn');
  const item = page.locator('#capsuleList > *').filter({ hasText: 'private draft' });
  await item.getByText('置顶', { exact: true }).click();
  await key('Escape');
  await click('#postcardBtn');
  assert.ok(!(await page.inputValue('#postcardQuoteInput')).includes('private draft'));
  await click('#closePostcardBtn');
  await click('#openJournalBtn');
  await item.getByText('移除', { exact: true }).click();
  await item.getByText('确认移除', { exact: true }).click();
  assert.equal(await item.count(), 0);
  await page.evaluate(() => {
    Storage.prototype.setItem = () => { throw new Error('storage unavailable'); };
  });
  await page.fill('#capsuleInput', 'unsaved');
  await click('#addCapsuleBtn');
  assert.equal(await page.inputValue('#capsuleInput'), 'unsaved');
  assert.equal(await page.locator('#capsuleList').getByText('unsaved').count(), 0);
  return { chimeWhilePaused: true, muteVerified: true, journalPrivacy: true, matrix, recipeChars: code.length, recipeHydrated: true, extraLayouts: ['1280x720', '1024x768', '800x700'], compactTimer: ['320x568', '375x667', '568x320', '667x375', '844x390'] };
};
