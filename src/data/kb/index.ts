import { GRAP_INDOOR_CHUNKS } from './grapIndoorChunks';
import type { KbChunk } from './types';
import { WHO_CPCB_CHUNKS } from './whoCpcbChunks';

export type { KbChunk } from './types';

export const KNOWLEDGE_BASE_CHUNKS: readonly KbChunk[] = [
  ...WHO_CPCB_CHUNKS,
  ...GRAP_INDOOR_CHUNKS,
];

export function getKbChunkById(id: string): KbChunk | undefined {
  return KNOWLEDGE_BASE_CHUNKS.find((chunk) => chunk.id === id);
}
