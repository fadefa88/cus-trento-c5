// Fotografia versionata della rosa 2026/27 (vedi scripts/sync-roster.mjs).
import type { RosterSnapshot } from '../engine/types.ts';
import data from './rosa-2026-27.json' with { type: 'json' };

export const ROSA = data as unknown as RosterSnapshot;
