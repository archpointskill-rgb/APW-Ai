import type { FingerAngle, FingerAngleScan, FingerCode, FingerInput } from '../types/ekasa.ts';

const FINGER_SEQUENCE: FingerCode[] = [
  'L1',
  'L2',
  'L3',
  'L4',
  'L5',
  'R1',
  'R2',
  'R3',
  'R4',
  'R5',
];

/**
 * Matches scanner file naming patterns like:
 * L1ThumbC, L1ThumbL, L1ThumbR, L2IndexC, L3MiddleL, L4RingR, L5LittleC,
 * R1ThumbC .. R5LittleR (with any separator or extension such as .bmp/.png/.jpg).
 */
export function parseScannerFilename(filename: string): {
  finger: FingerCode;
  angle: FingerAngle;
} | null {
  const base = filename.replace(/\.[^/.]+$/, '').trim();
  const compact = base.replace(/[^a-zA-Z0-9]/g, '').toLowerCase();

  // Direct scanner match: L1ThumbC, R4RingL, L5LittleR, L1C, etc.
  const direct = compact.match(/^([lr][1-5])(?:thumb|index|middle|ring|little)?(center|left|right|c|l|r)$/);
  if (direct) {
    const finger = direct[1].toUpperCase() as FingerCode;
    const rawAng = direct[2];
    const angle: FingerAngle =
      rawAng.startsWith('l') ? 'L' : rawAng.startsWith('r') ? 'R' : 'C';
    return { finger, angle };
  }

  // Flexible token match anywhere in filename (e.g. "01_L2_Index_L_scan.bmp" or "Left_Thumb_C")
  let finger: FingerCode | null = null;
  const codeHit = compact.match(/([lr][1-5])/);
  if (codeHit) {
    finger = codeHit[1].toUpperCase() as FingerCode;
  } else {
    const isLeft = compact.includes('left');
    const isRight = compact.includes('right');
    if (isLeft || isRight) {
      const prefix = isLeft ? 'L' : 'R';
      if (compact.includes('thumb')) finger = `${prefix}1` as FingerCode;
      else if (compact.includes('index')) finger = `${prefix}2` as FingerCode;
      else if (compact.includes('middle')) finger = `${prefix}3` as FingerCode;
      else if (compact.includes('ring')) finger = `${prefix}4` as FingerCode;
      else if (compact.includes('little') || compact.includes('pinky')) {
        finger = `${prefix}5` as FingerCode;
      }
    }
  }

  if (!finger) return null;

  let angle: FingerAngle = 'C';
  if (/(?:left|l)$/.test(compact) || /[_-]l(?:eft)?$/i.test(base)) {
    angle = 'L';
  } else if (/(?:right|r)$/.test(compact) || /[_-]r(?:ight)?$/i.test(base)) {
    angle = 'R';
  } else if (/(?:center|centre|c)$/.test(compact) || /[_-]c(?:ent(?:er|re))?$/i.test(base)) {
    angle = 'C';
  }

  return { finger, angle };
}

export function scoreImageElementQuality(
  imgEl: HTMLImageElement
): NonNullable<FingerInput['quality']> {
  const resolutionOk = imgEl.naturalWidth >= 140 && imgEl.naturalHeight >= 140;
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 128;
  const ctx = c.getContext('2d');
  if (!ctx) {
    return {
      resolutionOk,
      contrastOk: true,
      sharpnessOk: true,
      score: 84,
      note: 'Acceptable clarity',
    };
  }
  ctx.drawImage(imgEl, 0, 0, 128, 128);
  const data = ctx.getImageData(0, 0, 128, 128).data;

  let minL = 255;
  let maxL = 0;
  let lapSum = 0;
  let foregroundPixels = 0;
  const totalPixels = data.length / 4;

  for (let i = 0; i < data.length; i += 4) {
    const lum = 0.299 * data[i] + 0.587 * data[i + 1] + 0.114 * data[i + 2];
    if (lum < minL) minL = lum;
    if (lum > maxL) maxL = lum;
    if (lum > 35 && lum < 235) foregroundPixels += 1;
    if (i >= 4) {
      const prev = 0.299 * data[i - 4] + 0.587 * data[i - 3] + 0.114 * data[i - 2];
      lapSum += Math.abs(lum - prev);
    }
  }

  const contrast = maxL - minL;
  const avgEdge = lapSum / totalPixels;
  const coverage = foregroundPixels / totalPixels;
  const contrastOk = contrast >= 45;
  const sharpnessOk = avgEdge >= 4;

  // Score rewards ridge edge definition, contrast, resolution, and centered fingerprint coverage
  const rawScore =
    (contrast / 255) * 35 +
    Math.min(avgEdge, 28) * 1.45 +
    Math.min(coverage / 0.55, 1) * 18 +
    (resolutionOk ? 12 : 4);
  const score = Math.max(20, Math.min(99, Math.round(rawScore)));

  const note = !resolutionOk
    ? 'Low resolution scan'
    : !contrastOk
    ? 'Low contrast — Enhance (E) suggested'
    : !sharpnessOk
    ? 'Soft ridges — Enhance (E) suggested'
    : score >= 80
    ? 'Crisp 500-DPI ridge clarity'
    : 'Usable ridge detail';

  return { resolutionOk, contrastOk, sharpnessOk, score, note };
}

function readAndNormalizeScanFile(file: File): Promise<{
  imageDataUrl: string;
  enhancedImageDataUrl: string;
  quality: NonNullable<FingerInput['quality']>;
}> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error(`Could not read ${file.name}`));
    reader.onload = () => {
      const rawUrl = String(reader.result || '');
      const img = new Image();
      img.onerror = () => reject(new Error(`Invalid image format: ${file.name}`));
      img.onload = () => {
        const w = Math.min(540, Math.max(160, img.naturalWidth || 360));
        const h = Math.min(620, Math.max(160, img.naturalHeight || 420));

        // 1. Original normalized PNG dataUrl (ensures .bmp / any format renders universally)
        const origCanvas = document.createElement('canvas');
        origCanvas.width = w;
        origCanvas.height = h;
        const oCtx = origCanvas.getContext('2d');
        if (!oCtx) {
          resolve({
            imageDataUrl: rawUrl,
            enhancedImageDataUrl: rawUrl,
            quality: scoreImageElementQuality(img),
          });
          return;
        }
        oCtx.fillStyle = '#0F0F12';
        oCtx.fillRect(0, 0, w, h);
        oCtx.drawImage(img, 0, 0, w, h);
        const imageDataUrl = origCanvas.toDataURL('image/png');

        // 2. High-contrast ridge-enhanced version
        const enhCanvas = document.createElement('canvas');
        enhCanvas.width = w;
        enhCanvas.height = h;
        const eCtx = enhCanvas.getContext('2d');
        let enhancedImageDataUrl = imageDataUrl;
        if (eCtx) {
          eCtx.drawImage(img, 0, 0, w, h);
          const imgData = eCtx.getImageData(0, 0, w, h);
          const d = imgData.data;
          for (let i = 0; i < d.length; i += 4) {
            const gray = 0.299 * d[i] + 0.587 * d[i + 1] + 0.114 * d[i + 2];
            const stretched = Math.max(0, Math.min(255, (gray - 120) * 1.75 + 128));
            d[i] = stretched;
            d[i + 1] = stretched;
            d[i + 2] = stretched;
          }
          eCtx.putImageData(imgData, 0, 0);
          enhancedImageDataUrl = enhCanvas.toDataURL('image/png');
        }

        const quality = scoreImageElementQuality(img);
        resolve({ imageDataUrl, enhancedImageDataUrl, quality });
      };
      img.src = rawUrl;
    };
    reader.readAsDataURL(file);
  });
}

export function pickBestAngle(
  angles: Partial<Record<FingerAngle, FingerAngleScan>> | undefined
): FingerAngle {
  if (!angles) return 'C';
  const order: FingerAngle[] = ['C', 'L', 'R'];
  let best: FingerAngle = angles.C ? 'C' : angles.L ? 'L' : 'R';
  let bestScore = (angles[best]?.quality?.score ?? 0) + (best === 'C' ? 2 : 0);

  for (const ang of order) {
    const scan = angles[ang];
    if (!scan) continue;
    // Slight +2 preference to Center (C) when scores are virtually tied
    const weighted = (scan.quality?.score ?? 70) + (ang === 'C' ? 2 : 0);
    if (weighted > bestScore) {
      bestScore = weighted;
      best = ang;
    }
  }
  return best;
}

/**
 * Extracts all File objects from a drag-and-drop DataTransfer, including files nested inside dropped folders.
 */
export async function extractFilesFromDataTransfer(dt: DataTransfer): Promise<File[]> {
  const items = dt.items ? Array.from(dt.items) : [];
  const entries = items
    .map((item) => (typeof item.webkitGetAsEntry === 'function' ? item.webkitGetAsEntry() : null))
    .filter((e): e is FileSystemEntry => Boolean(e));

  if (entries.length === 0) {
    return Array.from(dt.files || []);
  }

  const collected: File[] = [];
  const walkEntry = async (entry: FileSystemEntry): Promise<void> => {
    if (entry.isFile) {
      const fileEntry = entry as FileSystemFileEntry;
      await new Promise<void>((resolve) => {
        fileEntry.file(
          (f) => {
            collected.push(f);
            resolve();
          },
          () => resolve()
        );
      });
    } else if (entry.isDirectory) {
      const dirEntry = entry as FileSystemDirectoryEntry;
      const reader = dirEntry.createReader();
      await new Promise<void>((resolve) => {
        const readBatch = () => {
          reader.readEntries(
            async (batch) => {
              if (!batch || batch.length === 0) {
                resolve();
                return;
              }
              for (const child of batch) {
                await walkEntry(child);
              }
              readBatch();
            },
            () => resolve()
          );
        };
        readBatch();
      });
    }
  };

  for (const entry of entries) {
    await walkEntry(entry);
  }
  return collected.length > 0 ? collected : Array.from(dt.files || []);
}

export interface StagedBatchScan {
  id: string;
  filename: string;
  assignedFinger: FingerCode;
  assignedAngle: FingerAngle;
  autoDetectedFinger: FingerCode | null;
  autoDetectedAngle: FingerAngle;
  imageDataUrl: string;
  enhancedImageDataUrl: string;
  quality: NonNullable<FingerInput['quality']>;
  verified: boolean;
}

export async function stageBatchFingerprintFiles(files: File[]): Promise<{
  staged: StagedBatchScan[];
  unmatchedFiles: string[];
}> {
  const imageFiles = files.filter(
    (f) => f.type.startsWith('image/') || /\.(png|jpe?g|bmp|webp|gif|tif?f)$/i.test(f.name)
  );

  // Sort naturally so fallback sequential order aligns L1..R5 C/L/R if filenames lack tags
  const sorted = [...imageFiles].sort((a, b) =>
    a.name.localeCompare(b.name, undefined, { numeric: true })
  );

  const unmatchedFiles: string[] = [];
  const parsedEntries: Array<{
    file: File;
    finger: FingerCode;
    angle: FingerAngle;
    autoDetectedFinger: FingerCode | null;
  }> = [];

  for (const file of sorted) {
    const parsed = parseScannerFilename(file.name);
    if (parsed) {
      parsedEntries.push({
        file,
        finger: parsed.finger,
        angle: parsed.angle,
        autoDetectedFinger: parsed.finger,
      });
    } else {
      unmatchedFiles.push(file.name);
    }
  }

  // Fallback sequential assignment for unnamed scanner dumps (10 or 30 files)
  if (parsedEntries.length === 0 && sorted.length > 0) {
    const perFinger = sorted.length >= 20 ? 3 : 1;
    const angleSeq: FingerAngle[] = ['C', 'L', 'R'];
    sorted.slice(0, 30).forEach((file, idx) => {
      const fIdx = Math.min(9, Math.floor(idx / perFinger));
      const aIdx = perFinger === 3 ? idx % 3 : 0;
      parsedEntries.push({
        file,
        finger: FINGER_SEQUENCE[fIdx],
        angle: angleSeq[aIdx],
        autoDetectedFinger: null,
      });
    });
    unmatchedFiles.length = 0;
  } else if (unmatchedFiles.length > 0 && parsedEntries.length < 30) {
    // Also stage leftover unmatched images into open slots so user can reassign in carousel
    const usedSlots = new Set(parsedEntries.map((e) => `${e.finger}-${e.angle}`));
    const openSlots: Array<{ finger: FingerCode; angle: FingerAngle }> = [];
    for (const f of FINGER_SEQUENCE) {
      for (const a of ['C', 'L', 'R'] as FingerAngle[]) {
        if (!usedSlots.has(`${f}-${a}`)) openSlots.push({ finger: f, angle: a });
      }
    }
    const stillSkipped: string[] = [];
    for (const file of sorted) {
      if (parseScannerFilename(file.name)) continue;
      const slot = openSlots.shift();
      if (slot) {
        parsedEntries.push({
          file,
          finger: slot.finger,
          angle: slot.angle,
          autoDetectedFinger: null,
        });
      } else {
        stillSkipped.push(file.name);
      }
    }
    unmatchedFiles.length = 0;
    unmatchedFiles.push(...stillSkipped);
  }

  const staged: StagedBatchScan[] = [];
  for (let i = 0; i < parsedEntries.length; i++) {
    const entry = parsedEntries[i];
    try {
      const processed = await readAndNormalizeScanFile(entry.file);
      staged.push({
        id: `staged-${Date.now()}-${i}-${Math.random().toString(36).slice(2, 6)}`,
        filename: entry.file.name,
        assignedFinger: entry.finger,
        assignedAngle: entry.angle,
        autoDetectedFinger: entry.autoDetectedFinger,
        autoDetectedAngle: entry.angle,
        imageDataUrl: processed.imageDataUrl,
        enhancedImageDataUrl: processed.enhancedImageDataUrl,
        quality: processed.quality,
        verified: Boolean(entry.autoDetectedFinger),
      });
    } catch {
      unmatchedFiles.push(entry.file.name);
    }
  }

  return { staged, unmatchedFiles };
}

export function finalizeStagedScansIntoFingers(
  staged: StagedBatchScan[],
  existingFingers: Record<FingerCode, FingerInput>,
  preferredMode: 'best' | 'center' = 'best'
): {
  updatedFingers: Record<FingerCode, FingerInput>;
  mappedCount: number;
  fingerCount: number;
} {
  const nextFingers: Record<FingerCode, FingerInput> = { ...existingFingers };
  const touchedFingers = new Set<FingerCode>();

  // Reset angle maps on fingers touched in this finalized batch so reassignments replace cleanly
  staged.forEach((item) => {
    if (!touchedFingers.has(item.assignedFinger)) {
      nextFingers[item.assignedFinger] = {
        ...nextFingers[item.assignedFinger],
        angles: {},
      };
      touchedFingers.add(item.assignedFinger);
    }
  });

  for (const item of staged) {
    const cur = nextFingers[item.assignedFinger];
    const nextAngles: Partial<Record<FingerAngle, FingerAngleScan>> = {
      ...(cur.angles || {}),
      [item.assignedAngle]: {
        angle: item.assignedAngle,
        filename: item.filename,
        imageDataUrl: item.imageDataUrl,
        enhancedImageDataUrl: item.enhancedImageDataUrl,
        quality: item.quality,
      },
    };
    nextFingers[item.assignedFinger] = {
      ...cur,
      angles: nextAngles,
    };
  }

  touchedFingers.forEach((code) => {
    const cur = nextFingers[code];
    const bestAng = pickBestAngle(cur.angles);
    const chosenAng: FingerAngle =
      preferredMode === 'center' && cur.angles?.C ? 'C' : bestAng;
    const chosenScan = cur.angles?.[chosenAng] || cur.angles?.C || cur.angles?.L || cur.angles?.R;

    if (chosenScan) {
      nextFingers[code] = {
        ...cur,
        bestAngle: bestAng,
        activeAngle: chosenAng,
        imageDataUrl: chosenScan.imageDataUrl,
        enhancedImageDataUrl: chosenScan.enhancedImageDataUrl,
        quality: chosenScan.quality,
        delta2XY: null,
      };
    }
  });

  return {
    updatedFingers: nextFingers,
    mappedCount: staged.length,
    fingerCount: touchedFingers.size,
  };
}

export async function processBatchFingerprintFiles(
  files: File[],
  existingFingers: Record<FingerCode, FingerInput>,
  preferredMode: 'best' | 'center' = 'best'
): Promise<{
  updatedFingers: Record<FingerCode, FingerInput>;
  mappedCount: number;
  fingerCount: number;
  unmatchedFiles: string[];
}> {
  const { staged, unmatchedFiles } = await stageBatchFingerprintFiles(files);
  const finalized = finalizeStagedScansIntoFingers(staged, existingFingers, preferredMode);
  return {
    updatedFingers: finalized.updatedFingers,
    mappedCount: finalized.mappedCount,
    fingerCount: finalized.fingerCount,
    unmatchedFiles,
  };
}
