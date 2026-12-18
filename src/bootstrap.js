import { openingFrame } from './viewer/opening-frame.js';

// Inlined in the head so a deep link can start its requests before
// the stylesheet and module graph land.
export function webBootstrap({ entry, shared, extensions, studies, library }) {
  function ready(start) {
    if (document.readyState === 'loading')
      document.addEventListener('DOMContentLoaded', start, { once: true });
    else start();
  }
  if (location.protocol === 'file:') {
    const player = document.createElement('script');
    player.src = 'local.js';
    ready(() => document.body.append(player));
    return;
  }
  function preload(href, as) {
    const link = document.createElement('link');
    link.rel = as ? 'preload' : 'modulepreload';
    link.href = href;
    if (as) {
      link.as = as;
      link.crossOrigin = 'anonymous';
    }
    document.head.append(link);
  }
  const [key, step] = location.hash.slice(1).split('/');
  const id = key || library.opening;
  library.entries = studies.map((key) => ({
    id: key.split('.')[0],
    file: 'data/studies/' + key + '.json',
  }));
  const study = library.entries.find((row) => row.id === id);
  const preset = Object.hasOwn(extensions, id) ? extensions[id] : [];
  for (const file of new Set([entry, ...shared, ...preset])) preload(file);
  if (study) preload(study.file, 'fetch');
  preload('fonts/jersey.woff2', 'font');
  preload('fonts/dm.woff2', 'font');
  // Reuse one slot for the published scene that opened this document.
  // The player hash covers the renderer and its chunks. The JSON hash
  // covers the study itself, so the marker doesn't need a name or URL.
  if (globalThis.isSecureContext && study) {
    const scene = Number.parseInt(step, 10) || 0;
    const revision = study.file.split('.')[1];
    library.frame = openingFrame(id, scene, [entry, revision, scene].join(' '));
  }
  ready(async () => {
    try {
      const { mount } = await import(entry);
      mount(library);
    } catch (error) {
      document.querySelector('#studyStatus span').textContent = 'Could not load Battle Atlas.';
      const retry = document.querySelector('#retryStudy');
      retry.hidden = false;
      retry.onclick = () => location.reload();
      console.error(error);
    }
  });
}
