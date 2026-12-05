import type { Scene, Manifest, Device, Lang, SceneRef } from './types';
import rawManifest from './manifest.json';

export const manifest = rawManifest as unknown as Manifest;

const loaders = import.meta.glob('./scenes/*.json') as Record<string, () => Promise<{ default: Scene }>>;

export function loadScene(key: string): Promise<Scene> {
  const load = loaders[`./scenes/${key}.json`];
  if (!load) return Promise.reject(new Error(`Missing scene ${key}`));
  return load().then((m) => m.default);
}

const FALLBACK: Record<Device, Device[]> = { D: ['D', 'T', 'M'], T: ['T', 'D', 'M'], M: ['M', 'T', 'D'] };

/** Picks the best available Figma frame for a page, language and viewport width. */
export function pickScene(slug: string, lang: Lang, width: number): SceneRef | undefined {
  const page = manifest.pages[slug];
  if (!page) return undefined;
  const want: Device = width >= 768 ? 'D' : width >= 600 ? 'T' : 'M';
  const byDev = page.scenes[lang] ?? page.scenes[lang === 'ar' ? 'en' : 'ar'];
  for (const d of FALLBACK[want]) if (byDev?.[d]) return byDev[d];
  return undefined;
}

export function pathFor(sceneKey: string, lang?: Lang): string | undefined {
  const r = manifest.routes[sceneKey];
  return r ? `/${lang ?? r.lang}/${r.slug}` : undefined;
}
