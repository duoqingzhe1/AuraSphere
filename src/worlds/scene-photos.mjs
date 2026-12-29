// esbuild turns the selected assets into data URIs. Neither paths nor fetches
// are needed by the release HTML, including when opened from the file system.
import kyoto from '../scenes/kyoto-rain.webp';
import aurora from '../scenes/aurora-fjord.webp';
import grotto from '../scenes/abyssal-glow.webp';
import coast from '../scenes/golden-coast.webp';
import hearth from '../scenes/alpine-hearth.webp';
import glass from '../scenes/neotokyo-glass.webp';

import garden from '../scenes/garden-eaves.webp';
import mountains from '../scenes/mountain-cat.webp';

const sources = {
  'kyoto-rain': kyoto,
  'aurora-fjord': aurora,
  'abyssal-glow': grotto,
  'golden-coast': coast,
  'alpine-hearth': hearth,
  'neotokyo-glass': glass,
  'garden-eaves': garden,
  'mountain-cat': mountains,
};

export async function loadScenePhotos() {
  const photos = {};
  await Promise.all(Object.entries(sources).map(async ([id, src]) => {
    const image = new Image();
    image.src = src;
    try {
      await image.decode();
      photos[id] = image;
    } catch {
      // A damaged file must not stop the instrument and timer from working.
      console.warn('Could not decode scene', id);
    }
  }));
  return photos;
}
