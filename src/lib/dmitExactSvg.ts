import type { BirdKey } from './dmitExactReportText.ts';

function esc(s: unknown): string {
  return String(s ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

export function buildCoverCollageSvg(): string {
  return `<svg viewBox="0 0 680 620" width="100%" height="100%" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Dermatoglyphics Multiple Intelligence Test Illustration">
  <defs>
    <radialGradient id="cvBg" cx="50%" cy="48%" r="48%">
      <stop offset="0%" stop-color="#FEF3C7" stop-opacity="0.75"/>
      <stop offset="65%" stop-color="#E0F2FE" stop-opacity="0.45"/>
      <stop offset="100%" stop-color="#FFFFFF" stop-opacity="0"/>
    </radialGradient>
    <linearGradient id="cvBrainL" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#2563EB"/>
      <stop offset="100%" stop-color="#0EA5E9"/>
    </linearGradient>
    <linearGradient id="cvBrainR" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#D946EF"/>
      <stop offset="100%" stop-color="#F59E0B"/>
    </linearGradient>
  </defs>
  <circle cx="340" cy="310" r="285" fill="url(#cvBg)" />
  <circle cx="340" cy="310" r="235" fill="none" stroke="#CBD5E1" stroke-width="1.5" stroke-dasharray="6 6"/>
  <circle cx="340" cy="310" r="175" fill="none" stroke="#E2E8F0" stroke-width="1.5"/>

  <!-- Radial Spokes -->
  <g stroke="#94A3B8" stroke-width="1.4" stroke-dasharray="3 3" opacity="0.75">
    <line x1="340" y1="310" x2="340" y2="75"/>
    <line x1="340" y1="310" x2="545" y2="165"/>
    <line x1="340" y1="310" x2="575" y2="335"/>
    <line x1="340" y1="310" x2="495" y2="495"/>
    <line x1="340" y1="310" x2="185" y2="495"/>
    <line x1="340" y1="310" x2="105" y2="335"/>
    <line x1="340" y1="310" x2="135" y2="165"/>
  </g>

  <!-- Central Dual Hemisphere Brain + Fingerprint Emblem -->
  <g transform="translate(340,310)">
    <circle cx="0" cy="0" r="108" fill="#FFFFFF" stroke="#1E3A8A" stroke-width="3"/>
    <!-- Left Hemisphere -->
    <path d="M-4,-76 C-52,-76 -84,-42 -84,2 C-84,48 -50,76 -4,76 Z" fill="url(#cvBrainL)" opacity="0.9"/>
    <!-- Right Hemisphere -->
    <path d="M4,-76 C52,-76 84,-42 84,2 C84,48 50,76 4,76 Z" fill="url(#cvBrainR)" opacity="0.9"/>
    <!-- Brain Sulci Curves -->
    <g fill="none" stroke="#FFFFFF" stroke-width="2.5" stroke-linecap="round" opacity="0.88">
      <path d="M-16,-48 C-42,-44 -58,-22 -48,-2 C-38,14 -64,24 -52,44"/>
      <path d="M-24,-18 C-46,-16 -60,4 -40,22"/>
      <path d="M16,-48 C42,-44 58,-22 48,-2 C38,14 64,24 52,44"/>
      <path d="M24,-18 C46,-16 60,4 40,22"/>
    </g>
    <!-- Central Fingerprint Overlay Badge -->
    <circle cx="0" cy="4" r="34" fill="#FFFFFF" stroke="#B45309" stroke-width="2.5"/>
    <g fill="none" stroke="#991B1B" stroke-width="1.8" opacity="0.85">
      <path d="M-14,16 C-16,-6 -8,-20 0,-20 C8,-20 16,-6 14,16"/>
      <path d="M-9,18 C-10,-2 -5,-13 0,-13 C5,-13 10,-2 9,18"/>
      <path d="M-4,19 C-4,3 -2,-6 0,-6 C2,-6 4,3 4,19"/>
      <path d="M-20,10 C-22,-14 -10,-26 0,-26 C10,-26 22,-14 20,10"/>
    </g>
  </g>

  <!-- Top Node: Academic / Graduation -->
  <g transform="translate(340,75)">
    <circle cx="0" cy="0" r="46" fill="#EFF6FF" stroke="#1D4ED8" stroke-width="2"/>
    <polygon points="0,-20 26,-6 0,8 -26,-6" fill="#1E3A8A"/>
    <path d="M-14,2 L-14,14 C-14,19 14,19 14,14 L14,2" fill="#3B82F6"/>
    <line x1="22" y1="-4" x2="22" y2="14" stroke="#F59E0B" stroke-width="2.5"/>
    <circle cx="22" cy="16" r="3.5" fill="#F59E0B"/>
    <text x="0" y="34" text-anchor="middle" font-family="Georgia,serif" font-size="9.5" font-weight="700" fill="#1E3A8A">LEARNING</text>
  </g>

  <!-- Top Right Node: Logical / Science -->
  <g transform="translate(545,165)">
    <circle cx="0" cy="0" r="44" fill="#ECFDF5" stroke="#059669" stroke-width="2"/>
    <ellipse cx="0" cy="-4" rx="20" ry="8" fill="none" stroke="#059669" stroke-width="2" transform="rotate(30 0 -4)"/>
    <ellipse cx="0" cy="-4" rx="20" ry="8" fill="none" stroke="#059669" stroke-width="2" transform="rotate(-30 0 -4)"/>
    <circle cx="0" cy="-4" r="4" fill="#10B981"/>
    <text x="0" y="31" text-anchor="middle" font-family="Georgia,serif" font-size="9.5" font-weight="700" fill="#065F46">LOGIC</text>
  </g>

  <!-- Mid Right Node: Musical / Audio -->
  <g transform="translate(575,335)">
    <circle cx="0" cy="0" r="44" fill="#F5F3FF" stroke="#7C3AED" stroke-width="2"/>
    <path d="M-6,10 L-6,-14 L14,-18 L14,6" fill="none" stroke="#7C3AED" stroke-width="3"/>
    <circle cx="-11" cy="10" r="6" fill="#7C3AED"/>
    <circle cx="9" cy="6" r="6" fill="#7C3AED"/>
    <text x="0" y="31" text-anchor="middle" font-family="Georgia,serif" font-size="9.5" font-weight="700" fill="#5B21B6">MUSICAL</text>
  </g>

  <!-- Bottom Right Node: Leadership / DISC -->
  <g transform="translate(495,495)">
    <circle cx="0" cy="0" r="46" fill="#FEF3C7" stroke="#D97706" stroke-width="2"/>
    <polygon points="0,-22 6,-7 22,-7 9,3 14,18 0,9 -14,18 -9,3 -22,-7 -6,-7" fill="#F59E0B" stroke="#B45309" stroke-width="1.2"/>
    <text x="0" y="33" text-anchor="middle" font-family="Georgia,serif" font-size="9.5" font-weight="700" fill="#92400E">LEADERSHIP</text>
  </g>

  <!-- Bottom Left Node: Kinesthetic / Sports -->
  <g transform="translate(185,495)">
    <circle cx="0" cy="0" r="46" fill="#FFF1F2" stroke="#E11D48" stroke-width="2"/>
    <circle cx="0" cy="-14" r="6" fill="#E11D48"/>
    <path d="M-12,2 L0,-6 L14,0 M0,-6 L-4,10 L-14,18 M-4,10 L10,16" fill="none" stroke="#E11D48" stroke-width="3" stroke-linecap="round"/>
    <text x="0" y="33" text-anchor="middle" font-family="Georgia,serif" font-size="9.5" font-weight="700" fill="#9F1239">POTENTIAL</text>
  </g>

  <!-- Mid Left Node: Visual / Creative -->
  <g transform="translate(105,335)">
    <circle cx="0" cy="0" r="44" fill="#FDF2F8" stroke="#DB2777" stroke-width="2"/>
    <path d="M-20,0 C-10,-14 10,-14 20,0 C10,14 -10,14 -20,0 Z" fill="none" stroke="#DB2777" stroke-width="2.5"/>
    <circle cx="0" cy="0" r="7" fill="#EC4899"/>
    <circle cx="2" cy="-2" r="2.2" fill="#FFFFFF"/>
    <text x="0" y="31" text-anchor="middle" font-family="Georgia,serif" font-size="9.5" font-weight="700" fill="#9D174D">VISUAL</text>
  </g>

  <!-- Top Left Node: Linguistic / Communication -->
  <g transform="translate(135,165)">
    <circle cx="0" cy="0" r="44" fill="#F0FDFA" stroke="#0D9488" stroke-width="2"/>
    <rect x="-18" y="-16" width="36" height="24" rx="6" fill="#0D9488"/>
    <polygon points="-8,8 -14,17 2,8" fill="#0D9488"/>
    <line x1="-10" y1="-7" x2="10" y2="-7" stroke="#FFFFFF" stroke-width="2"/>
    <line x1="-10" y1="0" x2="5" y2="0" stroke="#FFFFFF" stroke-width="2"/>
    <text x="0" y="31" text-anchor="middle" font-family="Georgia,serif" font-size="9.5" font-weight="700" fill="#115E59">LINGUISTIC</text>
  </g>
</svg>`;
}

export function buildConfidentialStampSvg(): string {
  return `<svg viewBox="0 0 210 72" width="170" height="58" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Confidential Stamp">
  <g transform="rotate(-12 105 36)">
    <rect x="8" y="10" width="194" height="50" rx="5" fill="none" stroke="#DC2626" stroke-width="3.5" opacity="0.88"/>
    <rect x="13" y="15" width="184" height="40" rx="3" fill="none" stroke="#DC2626" stroke-width="1.2" opacity="0.7"/>
    <text x="105" y="43" text-anchor="middle" font-family="Arial,sans-serif" font-weight="900" font-size="22" letter-spacing="2.5" fill="#DC2626" opacity="0.88">CONFIDENTIAL</text>
  </g>
</svg>`;
}

export function buildDiscWheelSvg(): string {
  return `<svg viewBox="0 0 320 260" width="240" height="195" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="DISC Bird Personality Quadrant">
  <text x="160" y="16" text-anchor="middle" font-family="Arial,sans-serif" font-weight="700" font-size="11" fill="#1E293B">Goal / Task Oriented</text>
  <line x1="160" y1="22" x2="160" y2="238" stroke="#64748B" stroke-width="1.5"/>
  <line x1="25" y1="130" x2="295" y2="130" stroke="#64748B" stroke-width="1.5"/>
  <text x="20" y="124" font-family="Arial,sans-serif" font-weight="700" font-size="10.5" fill="#1E293B">Active</text>
  <text x="262" y="124" font-family="Arial,sans-serif" font-weight="700" font-size="10.5" fill="#1E293B">Passive</text>
  <text x="160" y="253" text-anchor="middle" font-family="Arial,sans-serif" font-weight="700" font-size="11" fill="#1E293B">People / Relationship Oriented</text>

  <!-- Top Left: D EAGLE (Blue) -->
  <path d="M160,130 L160,40 A90,90 0 0,0 70,130 Z" fill="#1D4ED8" stroke="#FFFFFF" stroke-width="2.5"/>
  <text x="122" y="92" text-anchor="middle" font-family="Arial,sans-serif" font-weight="900" font-size="24" fill="#FFFFFF">D</text>
  <text x="122" y="110" text-anchor="middle" font-family="Arial,sans-serif" font-weight="700" font-size="10" fill="#DBEAFE">EAGLE</text>

  <!-- Top Right: C OWL (Green) -->
  <path d="M160,130 L250,130 A90,90 0 0,0 160,40 Z" fill="#16A34A" stroke="#FFFFFF" stroke-width="2.5"/>
  <text x="198" y="92" text-anchor="middle" font-family="Arial,sans-serif" font-weight="900" font-size="24" fill="#FFFFFF">C</text>
  <text x="198" y="110" text-anchor="middle" font-family="Arial,sans-serif" font-weight="700" font-size="10" fill="#DCFCE7">OWL</text>

  <!-- Bottom Left: I PEACOCK (Gold/Amber) -->
  <path d="M160,130 L70,130 A90,90 0 0,0 160,220 Z" fill="#EAB308" stroke="#FFFFFF" stroke-width="2.5"/>
  <text x="122" y="166" text-anchor="middle" font-family="Arial,sans-serif" font-weight="900" font-size="24" fill="#1E293B">I</text>
  <text x="122" y="184" text-anchor="middle" font-family="Arial,sans-serif" font-weight="700" font-size="10" fill="#1E293B">PEACOCK</text>

  <!-- Bottom Right: S DOVE (Red) -->
  <path d="M160,130 L160,220 A90,90 0 0,0 250,130 Z" fill="#DC2626" stroke="#FFFFFF" stroke-width="2.5"/>
  <text x="198" y="166" text-anchor="middle" font-family="Arial,sans-serif" font-weight="900" font-size="24" fill="#FFFFFF">S</text>
  <text x="198" y="184" text-anchor="middle" font-family="Arial,sans-serif" font-weight="700" font-size="10" fill="#FEE2E2">DOVE</text>

  <circle cx="160" cy="130" r="18" fill="#FFFFFF" stroke="#1E3A68" stroke-width="2"/>
  <text x="160" y="134" text-anchor="middle" font-family="Arial,sans-serif" font-weight="800" font-size="9.5" fill="#1E3A68">DISC</text>
</svg>`;
}

export function buildBirdIconSvg(bird: BirdKey, size = 64): string {
  const palette: Record<BirdKey, { bg: string; main: string; accent: string; label: string }> = {
    eagle: { bg: '#DBEAFE', main: '#1E3A8A', accent: '#F59E0B', label: 'EAGLE' },
    peacock: { bg: '#FEF3C7', main: '#0D9488', accent: '#D97706', label: 'PEACOCK' },
    dove: { bg: '#FEE2E2', main: '#DC2626', accent: '#F97316', label: 'DOVE' },
    owl: { bg: '#DCFCE7', main: '#15803D', accent: '#CA8A04', label: 'OWL' },
  };
  const c = palette[bird];

  if (bird === 'eagle') {
    return `<svg viewBox="0 0 80 80" width="${size}" height="${size}" xmlns="http://www.w3.org/2000/svg">
      <rect width="80" height="80" rx="10" fill="${c.bg}"/>
      <path d="M12,48 C22,30 34,24 44,24 L62,16 L54,28 L66,28 L52,38 L62,48 L42,50 L26,64 L22,52 Z" fill="${c.main}"/>
      <path d="M52,24 L67,25 L57,31 Z" fill="${c.accent}"/>
      <circle cx="46" cy="28" r="2.2" fill="#FFFFFF"/>
    </svg>`;
  }
  if (bird === 'peacock') {
    return `<svg viewBox="0 0 80 80" width="${size}" height="${size}" xmlns="http://www.w3.org/2000/svg">
      <rect width="80" height="80" rx="10" fill="${c.bg}"/>
      <circle cx="40" cy="36" r="24" fill="#0F766E" opacity="0.25"/>
      <g fill="#0D9488">
        <circle cx="20" cy="28" r="6"/><circle cx="30" cy="18" r="6"/><circle cx="44" cy="16" r="6"/><circle cx="56" cy="22" r="6"/><circle cx="62" cy="34" r="6"/>
      </g>
      <g fill="#F59E0B">
        <circle cx="20" cy="28" r="2.5"/><circle cx="30" cy="18" r="2.5"/><circle cx="44" cy="16" r="2.5"/><circle cx="56" cy="22" r="2.5"/><circle cx="62" cy="34" r="2.5"/>
      </g>
      <path d="M35,64 C35,50 40,38 40,28 C40,24 46,24 46,28 C46,38 50,52 46,64 Z" fill="#1D4ED8"/>
      <polygon points="46,27 54,29 46,31" fill="${c.accent}"/>
    </svg>`;
  }
  if (bird === 'dove') {
    return `<svg viewBox="0 0 80 80" width="${size}" height="${size}" xmlns="http://www.w3.org/2000/svg">
      <rect width="80" height="80" rx="10" fill="${c.bg}"/>
      <path d="M16,52 C24,42 30,36 30,22 C36,24 44,32 46,38 C52,32 58,28 64,28 C60,36 58,42 52,46 C58,48 62,52 64,56 C50,58 34,58 16,52 Z" fill="#FFFFFF" stroke="${c.main}" stroke-width="2.2"/>
      <polygon points="62,28 69,30 62,33" fill="${c.accent}"/>
      <circle cx="56" cy="31" r="1.8" fill="${c.main}"/>
    </svg>`;
  }
  return `<svg viewBox="0 0 80 80" width="${size}" height="${size}" xmlns="http://www.w3.org/2000/svg">
    <rect width="80" height="80" rx="10" fill="${c.bg}"/>
    <ellipse cx="40" cy="46" rx="18" ry="22" fill="${c.main}"/>
    <circle cx="33" cy="36" r="7" fill="#FFFFFF"/><circle cx="47" cy="36" r="7" fill="#FFFFFF"/>
    <circle cx="33" cy="36" r="3" fill="#111827"/><circle cx="47" cy="36" r="3" fill="#111827"/>
    <polygon points="40,40 36,46 44,46" fill="${c.accent}"/>
    <path d="M24,25 L31,30 M56,25 L49,30" stroke="${c.main}" stroke-width="3.5" stroke-linecap="round"/>
  </svg>`;
}

const MULTI_BAR_PALETTE = [
  '#2563EB', '#DC2626', '#65A30D', '#7C3AED', '#0891B2', '#EA580C',
  '#4F46E5', '#059669', '#D97706', '#BE185D', '#0284C7', '#16A34A',
];

export function buildHorizontalBarChartSvg(
  items: Array<{ label: string; numericValue: number; pctText?: string }>,
  opts?: {
    width?: number;
    rowHeight?: number;
    maxDomain?: number;
    decimals?: number;
    labelWidth?: number;
    barColor?: string;
    multiColor?: boolean;
  }
): string {
  const width = opts?.width ?? 680;
  const rowHeight = opts?.rowHeight ?? 23;
  const labelWidth = opts?.labelWidth ?? 195;
  const decimals = opts?.decimals ?? 2;
  const rightPad = 56;
  const topPad = 14;
  const bottomPad = 24;
  const plotW = width - labelWidth - rightPad;
  const height = topPad + items.length * rowHeight + bottomPad;

  const rawMax = Math.max(...items.map((i) => i.numericValue), 0.05);
  const maxDom =
    opts?.maxDomain ??
    (rawMax > 0.25 ? Math.ceil(rawMax * 10) / 10 : Math.ceil(rawMax * 50) / 50);

  const ticksCount = 5;
  const gridLines = Array.from({ length: ticksCount + 1 }, (_, idx) => {
    const frac = idx / ticksCount;
    const x = labelWidth + frac * plotW;
    const valPct = (frac * maxDom * 100).toFixed(decimals === 0 ? 0 : 1);
    return `
      <line x1="${x.toFixed(1)}" y1="${topPad}" x2="${x.toFixed(1)}" y2="${
        height - bottomPad
      }" stroke="#E2E8F0" stroke-width="1"/>
      <text x="${x.toFixed(1)}" y="${
        height - 7
      }" text-anchor="middle" font-family="Arial,sans-serif" font-size="9" fill="#475569">${valPct}%</text>`;
  }).join('');

  const bars = items
    .map((item, idx) => {
      const y = topPad + idx * rowHeight;
      const fill = opts?.multiColor
        ? MULTI_BAR_PALETTE[idx % MULTI_BAR_PALETTE.length]
        : opts?.barColor ?? '#2563EB';
      const w = Math.max(4, Math.min(plotW, (item.numericValue / maxDom) * plotW));
      const pctLabel =
        item.pctText ?? `${(item.numericValue * 100).toFixed(decimals)}%`;
      const barH = Math.max(10, rowHeight - 7);
      return `
        <text x="${labelWidth - 8}" y="${
          y + barH * 0.78
        }" text-anchor="end" font-family="Arial,sans-serif" font-size="10" font-weight="600" fill="#1E293B">${esc(
          item.label
        )}</text>
        <rect x="${labelWidth}" y="${
          y + 2
        }" width="${w.toFixed(1)}" height="${barH}" rx="2" fill="${fill}"/>
        <text x="${(labelWidth + w + 5).toFixed(1)}" y="${
          y + barH * 0.78
        }" font-family="'JetBrains Mono',monospace" font-size="9.5" font-weight="700" fill="#1E293B">${esc(
          pctLabel
        )}</text>`;
    })
    .join('');

  return `<svg viewBox="0 0 ${width} ${height}" width="100%" height="${height}" xmlns="http://www.w3.org/2000/svg">
    <rect x="${labelWidth}" y="${topPad}" width="${plotW}" height="${
      items.length * rowHeight
    }" fill="#FFFFFF" stroke="#CBD5E1" stroke-width="1"/>
    ${gridLines}
    ${bars}
  </svg>`;
}

export function buildVerticalBarChartSvg(
  items: Array<{ label: string; numericValue: number; pctText?: string; color?: string }>,
  opts?: {
    width?: number;
    height?: number;
    maxDomain?: number;
    decimals?: number;
  }
): string {
  const width = opts?.width ?? 640;
  const height = opts?.height ?? 210;
  const decimals = opts?.decimals ?? 0;
  const leftPad = 36;
  const rightPad = 12;
  const topPad = 24;
  const bottomPad = 34;
  const plotW = width - leftPad - rightPad;
  const plotH = height - topPad - bottomPad;

  const rawMax = Math.max(...items.map((i) => i.numericValue), 0.1);
  const maxDom =
    opts?.maxDomain ??
    (rawMax > 0.35 ? Math.ceil(rawMax * 10) / 10 : Math.ceil(rawMax * 20) / 20);

  const ticks = 4;
  const yGrid = Array.from({ length: ticks + 1 }, (_, idx) => {
    const frac = idx / ticks;
    const y = topPad + plotH - frac * plotH;
    const valLabel = `${Math.round(frac * maxDom * 100)}%`;
    return `
      <line x1="${leftPad}" y1="${y.toFixed(1)}" x2="${
        leftPad + plotW
      }" y2="${y.toFixed(1)}" stroke="#E2E8F0" stroke-width="1"/>
      <text x="${leftPad - 5}" y="${(y + 3).toFixed(
        1
      )}" text-anchor="end" font-family="Arial,sans-serif" font-size="8.5" fill="#64748B">${valLabel}</text>`;
  }).join('');

  const slotW = plotW / Math.max(1, items.length);
  const barW = Math.min(48, slotW * 0.54);

  const cols = items
    .map((item, idx) => {
      const cx = leftPad + idx * slotW + slotW / 2;
      const barH = Math.max(4, Math.min(plotH, (item.numericValue / maxDom) * plotH));
      const y = topPad + plotH - barH;
      const fill = item.color ?? MULTI_BAR_PALETTE[idx % MULTI_BAR_PALETTE.length];
      const lbl =
        item.pctText ?? `${(item.numericValue * 100).toFixed(decimals)}%`;
      return `
        <rect x="${(cx - barW / 2).toFixed(1)}" y="${y.toFixed(
          1
        )}" width="${barW.toFixed(1)}" height="${barH.toFixed(
          1
        )}" rx="2" fill="${fill}"/>
        <text x="${cx.toFixed(1)}" y="${(y - 5).toFixed(
          1
        )}" text-anchor="middle" font-family="'JetBrains Mono',monospace" font-size="9.5" font-weight="700" fill="#1E293B">${esc(
          lbl
        )}</text>
        <text x="${cx.toFixed(1)}" y="${
          height - 14
        }" text-anchor="middle" font-family="Arial,sans-serif" font-size="9.5" font-weight="700" fill="#1E293B">${esc(
          item.label
        )}</text>`;
    })
    .join('');

  return `<svg viewBox="0 0 ${width} ${height}" width="100%" height="${height}" xmlns="http://www.w3.org/2000/svg">
    <rect x="${leftPad}" y="${topPad}" width="${plotW}" height="${plotH}" fill="#FFFFFF" stroke="#94A3B8" stroke-width="1"/>
    ${yGrid}
    ${cols}
  </svg>`;
}

export function buildSplitBrainSvg(leftPctText: string, rightPctText: string): string {
  return `<svg viewBox="0 0 380 215" width="320" height="180" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Left vs Right Brain Dominance">
  <!-- Left Hemisphere (Blue) -->
  <path d="M186,20 C120,20 72,58 72,110 C72,162 115,192 186,192 Z" fill="#1D4ED8" stroke="#FFFFFF" stroke-width="2.5"/>
  <!-- Right Hemisphere (Colorful Gradient / Magenta-Orange) -->
  <path d="M194,20 C260,20 308,58 308,110 C308,162 265,192 194,192 Z" fill="#E11D48" stroke="#FFFFFF" stroke-width="2.5"/>
  <!-- Brain Convolutions -->
  <g fill="none" stroke="#FFFFFF" stroke-width="2.2" opacity="0.72" stroke-linecap="round">
    <path d="M168,48 C132,50 105,74 122,96 C136,112 96,132 120,162"/>
    <path d="M158,86 C128,88 112,116 142,134"/>
    <path d="M212,48 C248,50 275,74 258,96 C244,112 284,132 260,162"/>
    <path d="M222,86 C252,88 268,116 238,134"/>
  </g>
  <!-- Left Label Badge -->
  <rect x="8" y="84" width="84" height="44" rx="6" fill="#C9A449" stroke="#1E3A68" stroke-width="1.5"/>
  <text x="50" y="102" text-anchor="middle" font-family="Arial,sans-serif" font-size="10" font-weight="700" fill="#1E293B">LEFT BRAIN</text>
  <text x="50" y="120" text-anchor="middle" font-family="'JetBrains Mono',monospace" font-size="12.5" font-weight="800" fill="#FFFFFF">${esc(leftPctText)}</text>

  <!-- Right Label Badge -->
  <rect x="288" y="84" width="84" height="44" rx="6" fill="#C9A449" stroke="#1E3A68" stroke-width="1.5"/>
  <text x="330" y="102" text-anchor="middle" font-family="Arial,sans-serif" font-size="10" font-weight="700" fill="#1E293B">RIGHT BRAIN</text>
  <text x="330" y="120" text-anchor="middle" font-family="'JetBrains Mono',monospace" font-size="12.5" font-weight="800" fill="#FFFFFF">${esc(rightPctText)}</text>
</svg>`;
}

export function buildBrainLobesDiagramSvg(
  lobes: Array<{ shortName: string; leftPct: string; rightPct: string; totalPct: string }>
): string {
  const byName = new Map(lobes.map((l) => [l.shortName.toLowerCase(), l]));
  const pre = byName.get('prefrontal') || { leftPct: '0%', rightPct: '0%', totalPct: '0%' };
  const fro = byName.get('frontal') || { leftPct: '0%', rightPct: '0%', totalPct: '0%' };
  const par = byName.get('parietal') || { leftPct: '0%', rightPct: '0%', totalPct: '0%' };
  const tem = byName.get('temporal') || { leftPct: '0%', rightPct: '0%', totalPct: '0%' };
  const occ = byName.get('occipital') || { leftPct: '0%', rightPct: '0%', totalPct: '0%' };

  const box = (
    x: number,
    y: number,
    title: string,
    color: string,
    d: { leftPct: string; rightPct: string; totalPct: string }
  ) => `
    <g transform="translate(${x},${y})">
      <rect x="0" y="0" width="136" height="48" rx="4" fill="#FFFFFF" stroke="${color}" stroke-width="1.6"/>
      <rect x="0" y="0" width="136" height="16" rx="3" fill="${color}"/>
      <text x="68" y="11.5" text-anchor="middle" font-family="Arial,sans-serif" font-size="9.5" font-weight="700" fill="#FFFFFF">${title} (${esc(d.totalPct)})</text>
      <text x="8" y="30" font-family="Arial,sans-serif" font-size="8.5" font-weight="700" fill="#1E293B">Left: ${esc(d.leftPct)}</text>
      <text x="74" y="30" font-family="Arial,sans-serif" font-size="8.5" font-weight="700" fill="#1E293B">Right: ${esc(d.rightPct)}</text>
      <text x="68" y="43" text-anchor="middle" font-family="'JetBrains Mono',monospace" font-size="8.5" font-weight="700" fill="${color}">Total: ${esc(d.totalPct)}</text>
    </g>`;

  return `<svg viewBox="0 0 680 225" width="100%" height="210" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Brain Lobes Map">
  <!-- Brain Lateral Silhouette (Prefrontal/Frontal Left -> Occipital Right) -->
  <g transform="translate(225,22)">
    <!-- Prefrontal (Green) -->
    <path d="M55,44 C24,52 12,86 24,116 C32,126 52,128 68,120 L74,48 Z" fill="#84CC16" stroke="#FFFFFF" stroke-width="2"/>
    <!-- Frontal (Blue) -->
    <path d="M55,44 C76,18 118,12 146,20 L132,96 L68,120 Z" fill="#3B82F6" stroke="#FFFFFF" stroke-width="2"/>
    <!-- Parietal (Orange) -->
    <path d="M146,20 C186,24 218,46 226,84 L152,102 L132,96 Z" fill="#F97316" stroke="#FFFFFF" stroke-width="2"/>
    <!-- Temporal (Teal) -->
    <path d="M74,118 C110,104 156,100 186,116 C180,140 132,152 84,140 Z" fill="#14B8A6" stroke="#FFFFFF" stroke-width="2"/>
    <!-- Occipital (Purple) -->
    <path d="M226,84 C236,112 224,138 194,142 C182,142 178,126 186,116 L152,102 Z" fill="#8B5CF6" stroke="#FFFFFF" stroke-width="2"/>
    <!-- Cerebellum / Brainstem accent -->
    <path d="M168,144 C194,146 206,162 186,174 C166,176 154,162 168,144 Z" fill="#CBD5E1" stroke="#64748B" stroke-width="1.5"/>
  </g>

  <!-- Connector lines -->
  <line x1="142" y1="128" x2="255" y2="115" stroke="#4F772D" stroke-width="1.5" stroke-dasharray="3 2"/>
  <line x1="142" y1="44" x2="318" y2="62" stroke="#1D4ED8" stroke-width="1.5" stroke-dasharray="3 2"/>
  <line x1="538" y1="44" x2="412" y2="68" stroke="#C2410C" stroke-width="1.5" stroke-dasharray="3 2"/>
  <line x1="538" y1="112" x2="438" y2="132" stroke="#6D28D9" stroke-width="1.5" stroke-dasharray="3 2"/>
  <line x1="390" y1="176" x2="365" y2="152" stroke="#0F766E" stroke-width="1.5" stroke-dasharray="3 2"/>

  ${box(6, 20, 'FRONTAL LOBE', '#1D4ED8', fro)}
  ${box(6, 104, 'PREFRONTAL LOBE', '#4F772D', pre)}
  ${box(538, 20, 'PARIETAL LOBE', '#C2410C', par)}
  ${box(538, 92, 'OCCIPITAL LOBE', '#6D28D9', occ)}
  ${box(538, 164, 'TEMPORAL LOBE', '#0F766E', tem)}
</svg>`;
}

export function buildTrcStepsSvg(trcVal: number): string {
  const milestones = [60, 80, 100, 120, 140, 160, 180, 200, 220];
  let activeIdx = milestones.findIndex((m) => trcVal <= m);
  if (activeIdx === -1) activeIdx = milestones.length - 1;

  const stepsSvg = milestones
    .map((m, idx) => {
      const x = 24 + idx * 58;
      const h = 24 + idx * 14;
      const y = 185 - h;
      const fill = idx <= 1 ? '#DC2626' : idx <= 3 ? '#F59E0B' : idx <= 6 ? '#2563EB' : '#16A34A';
      const isHere = idx === activeIdx;
      return `
        <rect x="${x}" y="${y}" width="54" height="${h}" fill="${fill}" opacity="${
          isHere ? '1' : '0.82'
        }" stroke="#FFFFFF" stroke-width="1.5"/>
        <text x="${x + 27}" y="${
          y + 15
        }" text-anchor="middle" font-family="Arial,sans-serif" font-size="10.5" font-weight="800" fill="#FFFFFF">${m}</text>
        ${
          isHere
            ? `<polygon points="${x + 27},${y - 4} ${x + 21},${y - 14} ${x + 33},${y - 14}" fill="#B91C1C"/>
               <rect x="${x + 5}" y="${y - 32}" width="44" height="16" rx="3" fill="#1E3A68"/>
               <text x="${x + 27}" y="${y - 21}" text-anchor="middle" font-family="'JetBrains Mono',monospace" font-size="9.5" font-weight="800" fill="#FFFFFF">${trcVal}</text>`
            : ''
        }`;
    })
    .join('');

  return `<svg viewBox="0 0 650 200" width="100%" height="185" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="TRC Potential Steps">
    <rect x="0" y="0" width="650" height="200" rx="8" fill="#F8FAFC" stroke="#CBD5E1"/>
    ${stepsSvg}
    <!-- Hyper Active Sign -->
    <g transform="translate(556,28)">
      <rect x="0" y="0" width="76" height="44" rx="5" fill="#166534" stroke="#FACC15" stroke-width="2"/>
      <text x="38" y="19" text-anchor="middle" font-family="Arial,sans-serif" font-size="10" font-weight="800" fill="#FFFFFF">HYPER</text>
      <text x="38" y="34" text-anchor="middle" font-family="Arial,sans-serif" font-size="10" font-weight="800" fill="#FDE047">ACTIVE</text>
      <line x1="38" y1="44" x2="38" y2="157" stroke="#64748B" stroke-width="3"/>
    </g>
    <line x1="18" y1="185" x2="635" y2="185" stroke="#1E293B" stroke-width="2"/>
  </svg>`;
}

export function buildAtdPalmSvg(atdDeg: number): string {
  return `<svg viewBox="0 0 260 270" width="210" height="218" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="ATD Angle on Palm">
  <rect x="4" y="4" width="252" height="262" rx="8" fill="#FFFBF0" stroke="#D97706" stroke-width="1.5"/>
  <!-- Stylized Palm Outline -->
  <path d="M88,242 L86,184 C74,178 52,150 44,126 C40,116 48,108 58,116 L76,138 L74,60 C74,48 88,48 88,60 L92,108 L104,36 C106,24 120,24 120,38 L118,106 L138,34 C140,22 154,24 154,38 L146,108 L170,56 C176,44 188,50 184,62 L168,128 C172,158 164,186 154,200 L154,242 Z" fill="#FDE68A" stroke="#92400E" stroke-width="2"/>
  <!-- Triradius Points A, T, D -->
  <circle cx="96" cy="116" r="4.5" fill="#DC2626"/>
  <circle cx="164" cy="126" r="4.5" fill="#DC2626"/>
  <circle cx="122" cy="214" r="4.5" fill="#DC2626"/>
  <!-- ATD Angle Lines -->
  <line x1="96" y1="116" x2="122" y2="214" stroke="#1D4ED8" stroke-width="2.2"/>
  <line x1="164" y1="126" x2="122" y2="214" stroke="#1D4ED8" stroke-width="2.2"/>
  <path d="M113,182 A32,32 0 0,1 134,185" fill="none" stroke="#DC2626" stroke-width="2"/>
  <text x="82" y="114" font-family="Arial,sans-serif" font-weight="800" font-size="12" fill="#991B1B">a</text>
  <text x="172" y="124" font-family="Arial,sans-serif" font-weight="800" font-size="12" fill="#991B1B">d</text>
  <text x="129" y="220" font-family="Arial,sans-serif" font-weight="800" font-size="12" fill="#991B1B">t</text>
  <text x="126" y="172" text-anchor="middle" font-family="'JetBrains Mono',monospace" font-weight="800" font-size="12" fill="#1E3A8A">${atdDeg}°</text>
</svg>`;
}

export function buildFingerprintDiagramSvg(
  type: 'whorl' | 'ulnar' | 'radial' | 'arch' | 'composite'
): string {
  let ridges = '';
  if (type === 'whorl') {
    ridges = `
      <ellipse cx="45" cy="52" rx="28" ry="36" />
      <ellipse cx="45" cy="52" rx="21" ry="27" />
      <ellipse cx="45" cy="52" rx="14" ry="18" />
      <ellipse cx="45" cy="52" rx="7" ry="9" />
      <circle cx="45" cy="52" r="2.2" fill="#1E3A68"/>`;
  } else if (type === 'ulnar') {
    ridges = `
      <path d="M18,84 C16,44 26,20 46,20 C62,20 68,36 62,56 C56,74 36,74 30,84" />
      <path d="M24,84 C23,50 31,30 46,30 C56,30 58,42 53,56 C49,66 39,68 35,84" />
      <path d="M31,84 C30,58 37,40 46,40 C51,40 50,50 45,62" />
      <path d="M12,82 C12,36 26,12 46,12 C68,12 76,34 74,78" />`;
  } else if (type === 'radial') {
    ridges = `
      <path d="M72,84 C74,44 64,20 44,20 C28,20 22,36 28,56 C34,74 54,74 60,84" />
      <path d="M66,84 C67,50 59,30 44,30 C34,30 32,42 37,56 C41,66 51,68 55,84" />
      <path d="M59,84 C60,58 53,40 44,40 C39,40 40,50 45,62" />
      <path d="M78,82 C78,36 64,12 44,12 C22,12 14,34 16,78" />`;
  } else if (type === 'arch') {
    ridges = `
      <path d="M14,76 Q45,56 76,76" />
      <path d="M14,64 Q45,40 76,64" />
      <path d="M14,52 Q45,24 76,52" />
      <path d="M16,40 Q45,10 74,40" />
      <line x1="45" y1="36" x2="45" y2="74" stroke-dasharray="2 2"/>`;
  } else {
    ridges = `
      <path d="M22,76 C18,52 28,28 46,28 C60,28 60,46 46,52 C32,58 32,76 48,76 C64,76 74,56 70,30" />
      <path d="M14,72 C14,38 28,16 48,16 C68,16 78,42 74,76" />
      <path d="M30,44 C36,36 48,36 50,44" />`;
  }
  return `<svg viewBox="0 0 90 100" width="76" height="84" xmlns="http://www.w3.org/2000/svg">
    <rect x="2" y="2" width="86" height="96" rx="42" fill="#F8FAFC" stroke="#94A3B8" stroke-width="1.5"/>
    <g fill="none" stroke="#1E3A68" stroke-width="2" stroke-linecap="round">${ridges}</g>
  </svg>`;
}

export function buildPieChartSvg(
  slices: Array<{ label: string; value: number; color: string }>,
  size = 190
): string {
  const total = slices.reduce((s, x) => s + Math.max(0, x.value), 0) || 1;
  const cx = 100;
  const cy = 100;
  const r = 82;
  let angle = -Math.PI / 2;

  const paths = slices
    .map((slice) => {
      const frac = Math.max(0, slice.value) / total;
      const sweep = frac * Math.PI * 2;
      const x1 = cx + r * Math.cos(angle);
      const y1 = cy + r * Math.sin(angle);
      const x2 = cx + r * Math.cos(angle + sweep);
      const y2 = cy + r * Math.sin(angle + sweep);
      const largeArc = sweep > Math.PI ? 1 : 0;
      const midAngle = angle + sweep / 2;
      const tx = cx + r * 0.62 * Math.cos(midAngle);
      const ty = cy + r * 0.62 * Math.sin(midAngle);
      angle += sweep;
      return `
        <path d="M${cx},${cy} L${x1.toFixed(1)},${y1.toFixed(
          1
        )} A${r},${r} 0 ${largeArc},1 ${x2.toFixed(1)},${y2.toFixed(1)} Z" fill="${
          slice.color
        }" stroke="#FFFFFF" stroke-width="2"/>
        ${
          frac >= 0.08
            ? `<text x="${tx.toFixed(1)}" y="${(ty + 4).toFixed(
                1
              )}" text-anchor="middle" font-family="'JetBrains Mono',monospace" font-size="10" font-weight="800" fill="#FFFFFF">${(
                frac * 100
              ).toFixed(1)}%</text>`
            : ''
        }`;
    })
    .join('');

  return `<svg viewBox="0 0 200 200" width="${size}" height="${size}" xmlns="http://www.w3.org/2000/svg">${paths}</svg>`;
}

export function buildMiWheelSvg(
  items: Array<{ label: string; pctText: string }>
): string {
  const colors = [
    '#2563EB', '#DC2626', '#16A34A', '#7C3AED',
    '#D97706', '#0891B2', '#BE185D', '#4F46E5',
  ];
  const cx = 115;
  const cy = 115;
  const rOut = 100;
  const rIn = 34;

  const segs = items
    .slice(0, 8)
    .map((item, idx) => {
      const a0 = -Math.PI / 2 + (idx * Math.PI * 2) / 8;
      const a1 = -Math.PI / 2 + ((idx + 1) * Math.PI * 2) / 8;
      const x1 = cx + rOut * Math.cos(a0);
      const y1 = cy + rOut * Math.sin(a0);
      const x2 = cx + rOut * Math.cos(a1);
      const y2 = cy + rOut * Math.sin(a1);
      const ix2 = cx + rIn * Math.cos(a1);
      const iy2 = cy + rIn * Math.sin(a1);
      const ix1 = cx + rIn * Math.cos(a0);
      const iy1 = cy + rIn * Math.sin(a0);
      const mid = (a0 + a1) / 2;
      const lx = cx + 68 * Math.cos(mid);
      const ly = cy + 68 * Math.sin(mid);
      const short = item.label.slice(0, 7);
      return `
        <path d="M${x1.toFixed(1)},${y1.toFixed(1)} A${rOut},${rOut} 0 0,1 ${x2.toFixed(
          1
        )},${y2.toFixed(1)} L${ix2.toFixed(1)},${iy2.toFixed(
          1
        )} A${rIn},${rIn} 0 0,0 ${ix1.toFixed(1)},${iy1.toFixed(1)} Z" fill="${
          colors[idx % colors.length]
        }" stroke="#FFFFFF" stroke-width="2"/>
        <text x="${lx.toFixed(1)}" y="${(ly - 2).toFixed(
          1
        )}" text-anchor="middle" font-family="Arial,sans-serif" font-size="8.5" font-weight="700" fill="#FFFFFF">${esc(
          short
        )}</text>
        <text x="${lx.toFixed(1)}" y="${(ly + 9).toFixed(
          1
        )}" text-anchor="middle" font-family="'JetBrains Mono',monospace" font-size="8" font-weight="700" fill="#FEF08A">${esc(
          item.pctText
        )}</text>`;
    })
    .join('');

  return `<svg viewBox="0 0 230 230" width="205" height="205" xmlns="http://www.w3.org/2000/svg">
    ${segs}
    <circle cx="${cx}" cy="${cy}" r="${rIn}" fill="#FFFFFF" stroke="#1E3A68" stroke-width="2"/>
    <text x="${cx}" y="${cy - 2}" text-anchor="middle" font-family="Arial,sans-serif" font-size="10" font-weight="800" fill="#1E3A68">8 M.I.</text>
    <text x="${cx}" y="${cy + 10}" text-anchor="middle" font-family="Arial,sans-serif" font-size="8" font-weight="700" fill="#C9A449">GARDNER</text>
  </svg>`;
}

export function buildThoughtLightbulbSvg(): string {
  return `<svg viewBox="0 0 180 180" width="145" height="145" xmlns="http://www.w3.org/2000/svg">
    <circle cx="90" cy="84" r="68" fill="#FEF3C7" opacity="0.55"/>
    <path d="M52,78 C52,48 70,30 90,30 C110,30 128,48 128,78 C128,96 116,108 112,122 L68,122 C64,108 52,96 52,78 Z" fill="#FDE047" stroke="#B45309" stroke-width="2.5"/>
    <rect x="70" y="122" width="40" height="10" rx="3" fill="#94A3B8" stroke="#475569" stroke-width="1.5"/>
    <rect x="74" y="134" width="32" height="9" rx="3" fill="#CBD5E1" stroke="#475569" stroke-width="1.5"/>
    <path d="M74,80 C74,64 82,56 90,56 C98,56 106,64 106,80 M82,92 L90,72 L98,92" fill="none" stroke="#9A3412" stroke-width="2.5" stroke-linecap="round"/>
    <g stroke="#F59E0B" stroke-width="2.5" stroke-linecap="round">
      <line x1="90" y1="10" x2="90" y2="22"/><line x1="34" y1="34" x2="44" y2="44"/>
      <line x1="146" y1="34" x2="136" y2="44"/><line x1="20" y1="78" x2="34" y2="78"/>
      <line x1="146" y1="78" x2="160" y2="78"/>
    </g>
  </svg>`;
}

export function buildSmallTopicIconSvg(topic: string, color = '#1E3A68'): string {
  const t = topic.toLowerCase();
  if (t.includes('visual') || t.includes('see')) {
    return `<svg viewBox="0 0 60 60" width="48" height="48" xmlns="http://www.w3.org/2000/svg"><circle cx="30" cy="30" r="28" fill="#FEF3C7" stroke="${color}" stroke-width="1.5"/><path d="M10,30 C18,17 42,17 50,30 C42,43 18,43 10,30 Z" fill="#FFFFFF" stroke="${color}" stroke-width="2"/><circle cx="30" cy="30" r="7" fill="${color}"/></svg>`;
  }
  if (t.includes('auditory') || t.includes('musical') || t.includes('listen')) {
    return `<svg viewBox="0 0 60 60" width="48" height="48" xmlns="http://www.w3.org/2000/svg"><circle cx="30" cy="30" r="28" fill="#EFF6FF" stroke="${color}" stroke-width="1.5"/><path d="M18,34 L18,26 L26,26 L36,18 L36,42 L26,34 Z" fill="${color}"/><path d="M41,23 C45,27 45,33 41,37" fill="none" stroke="${color}" stroke-width="2.2" stroke-linecap="round"/><path d="M45,19 C51,25 51,35 45,41" fill="none" stroke="${color}" stroke-width="2" stroke-linecap="round"/></svg>`;
  }
  if (t.includes('kinesthetic') || t.includes('touch') || t.includes('body')) {
    return `<svg viewBox="0 0 60 60" width="48" height="48" xmlns="http://www.w3.org/2000/svg"><circle cx="30" cy="30" r="28" fill="#ECFDF5" stroke="${color}" stroke-width="1.5"/><circle cx="30" cy="17" r="5" fill="${color}"/><path d="M18,28 L30,24 L42,28 M30,24 L30,36 L22,48 M30,36 L38,48" stroke="${color}" stroke-width="3" fill="none" stroke-linecap="round"/></svg>`;
  }
  if (t.includes('logical') || t.includes('iq')) {
    return `<svg viewBox="0 0 60 60" width="48" height="48" xmlns="http://www.w3.org/2000/svg"><circle cx="30" cy="30" r="28" fill="#EFF6FF" stroke="${color}" stroke-width="1.5"/><rect x="15" y="15" width="30" height="30" rx="5" fill="none" stroke="${color}" stroke-width="2"/><text x="30" y="35" text-anchor="middle" font-family="Arial,sans-serif" font-weight="800" font-size="13" fill="${color}">IQ</text></svg>`;
  }
  if (t.includes('emotional') || t.includes('eq') || t.includes('inter')) {
    return `<svg viewBox="0 0 60 60" width="48" height="48" xmlns="http://www.w3.org/2000/svg"><circle cx="30" cy="30" r="28" fill="#FEF2F2" stroke="${color}" stroke-width="1.5"/><path d="M30,43 C18,34 14,24 21,18 C26,14 30,19 30,22 C30,19 34,14 39,18 C46,24 42,34 30,43 Z" fill="${color}"/></svg>`;
  }
  if (t.includes('adversity') || t.includes('aq')) {
    return `<svg viewBox="0 0 60 60" width="48" height="48" xmlns="http://www.w3.org/2000/svg"><circle cx="30" cy="30" r="28" fill="#FFFBEB" stroke="${color}" stroke-width="1.5"/><polygon points="14,42 28,20 36,32 42,24 48,42" fill="${color}"/></svg>`;
  }
  return `<svg viewBox="0 0 60 60" width="48" height="48" xmlns="http://www.w3.org/2000/svg"><circle cx="30" cy="30" r="28" fill="#F5F3FF" stroke="${color}" stroke-width="1.5"/><polygon points="30,13 35,24 47,25 38,34 40,46 30,40 20,46 22,34 13,25 25,24" fill="${color}"/></svg>`;
}
