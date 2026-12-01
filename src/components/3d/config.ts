import * as THREE from 'three';

export type SceneNodeKind = 'cylinder' | 'document' | 'node';

export type SceneNodeConfig = {
  id: string;
  position: [number, number, number];
  color: string;
  kind: SceneNodeKind;
  scale?: number;
};

/** Positions of the satellites orbiting the AI core in the hero scene. */
export const sceneNodes: SceneNodeConfig[] = [
  { id: 'pg', position: [2.75, 0.75, 0.15], color: '#5c93ff', kind: 'cylinder', scale: 1 },
  { id: 'mongo', position: [-2.65, 0.35, -0.35], color: '#a78bfa', kind: 'document', scale: 1.05 },
  { id: 'mysql', position: [1.15, -2.15, 0.55], color: '#22d3ee', kind: 'cylinder', scale: 0.86 },
  { id: 'node-a', position: [-1.55, 2.2, -0.9], color: '#8ab8ff', kind: 'node', scale: 1 },
  { id: 'node-b', position: [3.5, -1.15, -1.4], color: '#67e8f9', kind: 'node', scale: 0.8 },
  { id: 'node-c', position: [-3.4, -1.55, 0.9], color: '#8b5cf6', kind: 'node', scale: 0.9 },
];

export const connectionPairs: Array<{ from: [number, number, number]; to: [number, number, number]; color: string }> =
  sceneNodes
    .filter((node) => node.kind !== 'node')
    .map((node) => ({ from: [0, 0, 0] as [number, number, number], to: node.position, color: node.color }));

export function makeGlowTexture() {
  const size = 128;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');

  if (ctx) {
    const gradient = ctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
    gradient.addColorStop(0, 'rgba(255,255,255,1)');
    gradient.addColorStop(0.22, 'rgba(190,216,255,0.85)');
    gradient.addColorStop(0.55, 'rgba(92,147,255,0.28)');
    gradient.addColorStop(1, 'rgba(47,107,255,0)');
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, size, size);
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}
