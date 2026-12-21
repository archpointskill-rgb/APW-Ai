import type { DmitEngineInputPayload, DmitEngineOutputPayload } from '../types/ekasa.ts';
// @ts-expect-error TS moduleResolution:bundler maps .js to sibling dmitEngine.ts; Vite resolves exact dmitEngine.js
import { computeDMIT as computeDMITRaw } from './dmitEngine.js';

export const computeDMIT = computeDMITRaw as (
  input: DmitEngineInputPayload
) => DmitEngineOutputPayload;
