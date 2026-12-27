import { encodeRecipe, decodeRecipe } from './mix-recipe.mjs';

export function bindRecipes({ snapshot, apply, announce }) {
  const byId = id => document.getElementById(id);
  const dialog = byId('mixModal');
  const link = byId('mixLink');
  const input = byId('mixImport');
  const status = byId('mixStatus');
  let code, linkUrl;

  function open() {
    const { state, sky, title } = snapshot();
    code = encodeRecipe(state, sky.minutesOfDay);
    // Never copy a file path, search parameters or a private deployment address.
    linkUrl = __AURASPHERE_HOME__ + code;
    link.value = linkUrl;
    byId('mixSummary').textContent = title + ' · ' + sky.timeText + ' · 六轨空间声场';
    status.textContent = '离线使用时，可在这里粘贴配方码。';
    input.value = '';
    dialog.showModal();
    byId('copyMixBtn').focus();
  }

  async function copy(value, kind) {
    link.value = value;
    try {
      await navigator.clipboard.writeText(value);
      status.textContent = kind + '已复制。';
    } catch {
      link.focus();
      link.select();
      status.textContent = '浏览器没有写入剪贴板，请手动复制选中的' + kind + '。';
    }
  }

  function receive(text, manual) {
    let recipe;
    try {
      recipe = decodeRecipe(text);
    } catch {
      const error = '配方无效，请检查链接或配方码是否完整。';
      if (manual) {
        status.textContent = error;
        input.focus();
      } else announce(error);
      return;
    }
    if (dialog.open) dialog.close();
    apply(recipe);
  }

  byId('shareMixBtn').addEventListener('click', open);
  byId('closeMixBtn').addEventListener('click', () => dialog.close());
  dialog.addEventListener('click', e => { if (e.target === dialog) dialog.close(); });
  link.addEventListener('click', () => link.select());
  byId('copyMixBtn').addEventListener('click', () => copy(linkUrl, '链接'));
  byId('copyCodeBtn').addEventListener('click', () => copy(code, '离线码'));
  byId('applyMixBtn').addEventListener('click', () => receive(input.value, true));
  input.addEventListener('keydown', e => {
    if (e.key === 'Enter' && !e.isComposing) receive(input.value, true);
  });
  const checkHash = () => {
    if (location.hash.startsWith('#mix=')) receive(location.hash, false);
  };
  window.addEventListener('hashchange', checkHash);
  checkHash();
}
