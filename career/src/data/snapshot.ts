// Fotografia versionata del calendario 2026/27 (vedi scripts/import-season.mjs).
import type { Snapshot } from '../engine/types.ts';
import data from './season-2026-27.json' with { type: 'json' };

export const SNAPSHOT: Snapshot = data;
