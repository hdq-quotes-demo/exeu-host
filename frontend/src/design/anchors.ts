import type { Scene, SceneNode, TextNode, PathNode } from './types';

export interface Box { x: number; y: number; w: number; h: number }

function flat(nodes: SceneNode[], out: SceneNode[] = []): SceneNode[] {
  for (const n of nodes) { if (n.k === 'c') flat(n.n, out); else out.push(n); }
  return out;
}

const cache = new WeakMap<Scene, SceneNode[]>();
export function nodesOf(scene: Scene): SceneNode[] {
  let f = cache.get(scene);
  if (!f) { f = flat(scene.n); cache.set(scene, f); }
  return f;
}

export function findText(scene: Scene, re: RegExp): TextNode | undefined {
  return nodesOf(scene).find((n): n is TextNode => n.k === 't' && re.test(n.c));
}

export function textBox(t: TextNode): Box { return { x: t.m[4], y: t.m[5], w: t.w, h: t.h }; }

/** Smallest filled shape that contains the anchor text and is at least `minW` wide: the field or button the text sits in. */
export function shapeAround(scene: Scene, t: TextNode, minW = 0): Box | undefined {
  const cx = t.m[4] + t.w / 2, cy = t.m[5] + t.h / 2;
  let best: Box | undefined;
  for (const n of nodesOf(scene)) {
    if (n.k !== 'p' || n.m[0] !== 1 || n.m[3] !== 1 || n.m[1] || n.m[2]) continue;
    const p = n as PathNode;
    const b = { x: p.m[4], y: p.m[5], w: p.w, h: p.h };
    if (b.w < minW || b.h < 20 || b.w >= scene.w || b.h > 400) continue;
    if (cx < b.x || cx > b.x + b.w || cy < b.y || cy > b.y + b.h) continue;
    if (!best || b.w * b.h < best.w * best.h) best = b;
  }
  return best;
}
