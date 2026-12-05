export type Matrix = [number, number, number, number, number, number];

export interface Gradient { a: [number, number]; b: [number, number]; s: [number, string][] }

export interface PathNode { k: 'p'; m: Matrix; w: number; h: number; d: string; f?: string; g?: Gradient; r?: 1; o?: number }
export interface ImageNode { k: 'i'; m: Matrix; w: number; h: number; ref: string; sm: 'c' | 'f' | 's' | 't'; d?: string; o?: number }
export interface TextNode {
  k: 't'; m: Matrix; w: number; h: number; c: string; ff: string; fw: number; fs: number; col: string;
  lh: number; al: 'L' | 'R' | 'C' | 'J'; nw: 0 | 1; ls?: number; a?: string;
}
export interface ClipNode { k: 'c'; d: string; n: SceneNode[] }
export type SceneNode = PathNode | ImageNode | TextNode | ClipNode;

export interface Hotspot { x: number; y: number; w: number; h: number; to: string }
export interface Scene { w: number; h: number; bg: string; n: SceneNode[]; hs: Hotspot[]; ul?: { x: number; y: number; w: number }[]; svc?: { x: number; y: number; w: number; h: number } }

export type Lang = 'ar' | 'en';
export type Device = 'D' | 'T' | 'M';
export interface SceneRef { key: string; w: number; h: number }
export interface PageDef { title: string; section: string; scenes: Record<Lang, Partial<Record<Device, SceneRef>>> }
export interface Manifest { pages: Record<string, PageDef>; routes: Record<string, { slug: string; lang: Lang }> }
