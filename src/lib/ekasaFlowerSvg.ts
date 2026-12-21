import type {
  EkasaHobbyTop5Item,
  EkasaMetricItem,
  EkasaMindMapBranch,
} from '../types/ekasa.ts';

function escSvg(val: unknown): string {
  return String(val ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

/**
 * Ornate lacy cream scalloped inner border for Cover (Page 1) & Back Cover (Page 28)
 */
export function ekasaCoverLacyBorderSvg(uid = 'p1'): string {
  const scallopsTop: string[] = [];
  const scallopsBottom: string[] = [];
  for (let i = 0; i < 36; i++) {
    const x1 = 30 + i * 20.4;
    const xm = x1 + 10.2;
    const x2 = x1 + 20.4;
    scallopsTop.push(`M${x1},36 Q${xm},21 ${x2},36`);
    scallopsBottom.push(`M${x1},1087 Q${xm},1102 ${x2},1087`);
  }
  const scallopsLeft: string[] = [];
  const scallopsRight: string[] = [];
  for (let i = 0; i < 51; i++) {
    const y1 = 36 + i * 20.6;
    const ym = y1 + 10.3;
    const y2 = y1 + 20.6;
    scallopsLeft.push(`M30,${y1} Q15,${ym} 30,${y2}`);
    scallopsRight.push(`M764,${y1} Q779,${ym} 764,${y2}`);
  }
  return `
  <svg viewBox="0 0 794 1123" width="794" height="1123" style="position:absolute;inset:0;pointer-events:none;" aria-hidden="true">
    <defs>
      <radialGradient id="ekBg-${uid}" cx="50%" cy="45%" r="65%">
        <stop offset="0%" stop-color="#7F1016"/>
        <stop offset="65%" stop-color="#65090D"/>
        <stop offset="100%" stop-color="#4A0407"/>
      </radialGradient>
    </defs>
    <rect x="0" y="0" width="794" height="1123" fill="url(#ekBg-${uid})"/>
    <rect x="30" y="36" width="734" height="1051" fill="none" stroke="#F8F0E0" stroke-width="2.2" opacity="0.95"/>
    <rect x="38" y="44" width="718" height="1035" fill="none" stroke="#F8F0E0" stroke-width="1" stroke-dasharray="3 4" opacity="0.72"/>
    <path d="${scallopsTop.join(' ')} ${scallopsBottom.join(' ')} ${scallopsLeft.join(' ')} ${scallopsRight.join(' ')}" fill="none" stroke="#F8F0E0" stroke-width="2" opacity="0.92"/>
  </svg>`;
}

/**
 * Gold Art-Nouveau Corner Filigree + Side Frame (Pages 2–27)
 */
export function ekasaCreamFrameSvg(): string {
  const cornerPath = `
    M 14 92 L 14 26 Q 14 14 26 14 L 94 14
    M 22 72 C 22 40 40 22 72 22
    M 22 22 C 34 28 38 36 30 48 C 24 40 22 30 22 22 Z
    M 22 22 C 28 34 36 38 48 30 C 40 24 30 22 22 22 Z
    M 14 54 C 24 54 28 46 28 38
    M 54 14 C 54 24 46 28 38 28
    M 36 36 C 46 36 52 44 48 54
    M 36 36 C 36 46 44 52 54 48
  `;
  return `
  <svg viewBox="0 0 794 1123" width="794" height="1123" style="position:absolute;inset:0;pointer-events:none;" aria-hidden="true">
    <!-- Top-left -->
    <g transform="translate(8,8)" stroke="#B88E38" stroke-width="2.2" fill="none" stroke-linecap="round">
      <path d="${cornerPath}"/>
      <circle cx="30" cy="30" r="3" fill="#B88E38"/>
    </g>
    <!-- Top-right -->
    <g transform="translate(786,8) scale(-1,1)" stroke="#B88E38" stroke-width="2.2" fill="none" stroke-linecap="round">
      <path d="${cornerPath}"/>
      <circle cx="30" cy="30" r="3" fill="#B88E38"/>
    </g>
    <!-- Bottom-left -->
    <g transform="translate(8,1115) scale(1,-1)" stroke="#B88E38" stroke-width="2.2" fill="none" stroke-linecap="round">
      <path d="${cornerPath}"/>
      <circle cx="30" cy="30" r="3" fill="#B88E38"/>
    </g>
    <!-- Bottom-right -->
    <g transform="translate(786,1115) scale(-1,-1)" stroke="#B88E38" stroke-width="2.2" fill="none" stroke-linecap="round">
      <path d="${cornerPath}"/>
      <circle cx="30" cy="30" r="3" fill="#B88E38"/>
    </g>
    <!-- Side edge gold lines with diamond tips -->
    <line x1="22" y1="112" x2="22" y2="1011" stroke="#C8A24A" stroke-width="1.6"/>
    <line x1="772" y1="112" x2="772" y2="1011" stroke="#C8A24A" stroke-width="1.6"/>
    <polygon points="22,106 26,112 22,118 18,112" fill="#C8A24A"/>
    <polygon points="22,1005 26,1011 22,1017 18,1011" fill="#C8A24A"/>
    <polygon points="772,106 776,112 772,118 768,112" fill="#C8A24A"/>
    <polygon points="772,1005 776,1011 772,1017 768,1011" fill="#C8A24A"/>
  </svg>`;
}

/**
 * Page 1 Cover Gold Gemstone Mandala Emblem
 */
export function ekasaCoverMandalaSvg(): string {
  const petals: string[] = [];
  for (let i = 0; i < 16; i++) {
    const angle = i * 22.5;
    petals.push(`
      <g transform="rotate(${angle} 150 150)">
        <path d="M150 22 C164 46 164 74 150 96 C136 74 136 46 150 22 Z" fill="url(#ekGoldM)" stroke="#FFF3C4" stroke-width="0.9"/>
        <circle cx="150" cy="40" r="3.5" fill="#7A0E12" stroke="#F8E29B" stroke-width="0.9"/>
      </g>
    `);
  }
  const innerPetals: string[] = [];
  for (let i = 0; i < 8; i++) {
    const angle = i * 45 + 22.5;
    innerPetals.push(`
      <g transform="rotate(${angle} 150 150)">
        <path d="M150 74 C162 92 162 114 150 128 C138 114 138 92 150 74 Z" fill="#E6C36B" stroke="#5E080B" stroke-width="1"/>
      </g>
    `);
  }
  return `
  <svg viewBox="0 0 300 300" width="230" height="230" xmlns="http://www.w3.org/2000/svg">
    <defs>
      <linearGradient id="ekGoldM" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stop-color="#FFF2B8"/>
        <stop offset="45%" stop-color="#D9AC49"/>
        <stop offset="100%" stop-color="#9B6E1C"/>
      </linearGradient>
    </defs>
    <circle cx="150" cy="150" r="134" fill="none" stroke="#E8C66D" stroke-width="1.8" stroke-dasharray="4 4"/>
    <circle cx="150" cy="150" r="120" fill="#520609" stroke="url(#ekGoldM)" stroke-width="2.5"/>
    ${petals.join('')}
    <circle cx="150" cy="150" r="78" fill="#68090D" stroke="#F4D782" stroke-width="2"/>
    ${innerPetals.join('')}
    <circle cx="150" cy="150" r="46" fill="url(#ekGoldM)" stroke="#5E080B" stroke-width="2"/>
    <circle cx="150" cy="150" r="28" fill="#68090D" stroke="#FFF1BA" stroke-width="1.8"/>
    <path d="M150 128 L158 144 L174 150 L158 156 L150 172 L142 156 L126 150 L142 144 Z" fill="#FFE89C"/>
  </svg>`;
}

/**
 * Page 2: 12-Petal EKASA Flower Radial Infographic
 */
export function ekasaTwelvePetalFlowerSvg(): string {
  const nodes: Array<{ label: string; sub?: string; color: string; angle: number; symbol: string }> = [
    { label: 'Personality', sub: 'Type', color: '#E07A5F', angle: -90, symbol: 'B' },
    { label: 'Personality', sub: 'Trait', color: '#81B29A', angle: -60, symbol: 'M' },
    { label: 'Brain', sub: 'Dominance', color: '#E9C46A', angle: -30, symbol: 'L/R' },
    { label: 'Learning', sub: 'Type', color: '#6BA3BE', angle: 0, symbol: 'F' },
    { label: 'Knowledge', sub: 'Acquiring Method', color: '#D48C84', angle: 30, symbol: 'VAK' },
    { label: 'Leadership', sub: 'Style', color: '#70A288', angle: 60, symbol: 'L' },
    { label: 'Hobby', sub: 'Skills', color: '#8D99AE', angle: 90, symbol: 'H' },
    { label: 'Subjective', sub: 'Skills', color: '#9B72AA', angle: 120, symbol: 'S' },
    { label: 'IEACQ', sub: 'Quotient Analysis', color: '#D97B93', angle: 150, symbol: 'Q' },
    { label: 'Handwriting', sub: 'Analysis', color: '#4EA8DE', angle: 180, symbol: 'W' },
    { label: 'Astrology,', sub: 'Numerology, Chakra', color: '#E09F3E', angle: 210, symbol: 'ॐ' },
    { label: 'Life Story &', sub: 'Word Picture', color: '#5E8B7E', angle: 240, symbol: '★' },
  ];

  const petals = nodes.map((n, idx) => {
    const rad = (n.angle * Math.PI) / 180;
    const cx = 310 + Math.cos(rad) * 140;
    const cy = 225 + Math.sin(rad) * 140;
    const iconX = 310 + Math.cos(rad) * 98;
    const iconY = 225 + Math.sin(rad) * 98;
    const labelX = 310 + Math.cos(rad) * 196;
    const labelY = 225 + Math.sin(rad) * 182;
    const textAnchor = Math.cos(rad) > 0.25 ? 'start' : Math.cos(rad) < -0.25 ? 'end' : 'middle';
    const xAdj = Math.cos(rad) > 0.25 ? labelX - 16 : Math.cos(rad) < -0.25 ? labelX + 16 : labelX;

    return `
      <line x1="310" y1="225" x2="${cx.toFixed(1)}" y2="${cy.toFixed(1)}" stroke="${n.color}" stroke-width="2.5" opacity="0.72"/>
      <g transform="translate(${iconX.toFixed(1)}, ${iconY.toFixed(1)})">
        <circle cx="0" cy="0" r="22" fill="${n.color}" stroke="#FFFFFF" stroke-width="2.5"/>
        <text x="0" y="5" text-anchor="middle" fill="#FFFFFF" font-family="Georgia,serif" font-size="${n.symbol.length > 2 ? '11' : '14'}" font-weight="700">${escSvg(n.symbol)}</text>
      </g>
      <circle cx="${cx.toFixed(1)}" cy="${cy.toFixed(1)}" r="8" fill="${n.color}" stroke="#FBF3E4" stroke-width="2"/>
      <text x="${xAdj.toFixed(1)}" y="${(labelY - 3).toFixed(1)}" text-anchor="${textAnchor}" fill="#2C1B18" font-family="Georgia,serif" font-size="11.5" font-weight="700">${escSvg(n.label)}</text>
      ${n.sub ? `<text x="${xAdj.toFixed(1)}" y="${(labelY + 11).toFixed(1)}" text-anchor="${textAnchor}" fill="#4A3530" font-family="Georgia,serif" font-size="11" font-weight="600">${escSvg(n.sub)}</text>` : ''}
      ${idx === -1 ? '' : ''}
    `;
  }).join('');

  return `
  <svg viewBox="0 0 620 450" width="100%" style="max-width:600px; display:block; margin:0 auto;" xmlns="http://www.w3.org/2000/svg">
    <circle cx="310" cy="225" r="142" fill="none" stroke="#E2D3B8" stroke-width="1.5" stroke-dasharray="5 5"/>
    ${petals}
    <circle cx="310" cy="225" r="56" fill="#FBF3E4" stroke="#6B7280" stroke-width="5"/>
    <circle cx="310" cy="225" r="46" fill="#FFFFFF" stroke="#C8A24A" stroke-width="1.8"/>
    <text x="310" y="220" text-anchor="middle" fill="#68090D" font-family="Georgia,serif" font-size="16" font-weight="700">EKASA</text>
    <text x="310" y="239" text-anchor="middle" fill="#4A3530" font-family="Georgia,serif" font-size="13" font-weight="700">Flower</text>
  </svg>`;
}

/**
 * Page 3: Curved Red Ribbon Banner "CONGRATULATIONS"
 */
export function ekasaCongratsBannerSvg(headline = 'CONGRATULATIONS'): string {
  return `
  <svg viewBox="0 0 560 92" width="520" height="86" style="display:block;margin:0 auto;" xmlns="http://www.w3.org/2000/svg">
    <path d="M52 24 L20 24 L32 45 L18 66 L64 66 Z" fill="#9E2429"/>
    <path d="M508 24 L540 24 L528 45 L542 66 L496 66 Z" fill="#9E2429"/>
    <path d="M44 20 Q280 2 516 20 L516 68 Q280 50 44 68 Z" fill="#C43339" stroke="#781214" stroke-width="2"/>
    <text x="280" y="48" text-anchor="middle" fill="#FFFDF6" font-family="Georgia,serif" font-size="27" font-weight="700" letter-spacing="2.2">${escSvg(headline.toUpperCase())}</text>
    <!-- Sparkles -->
    <path d="M88 10 L92 18 L100 20 L92 22 L88 30 L84 22 L76 20 L84 18 Z" fill="#D9A338"/>
    <path d="M472 10 L476 18 L484 20 L476 22 L472 30 L468 22 L460 20 L468 18 Z" fill="#D9A338"/>
    <circle cx="114" cy="14" r="3" fill="#D9A338"/>
    <circle cx="446" cy="14" r="3" fill="#D9A338"/>
  </svg>`;
}

/**
 * Pages 4-9 Gold Laurel Portrait Medallion & Fleur-de-lis Divider
 */
export function ekasaLaurelPortraitSvg(initials: string, accentBg = '#781214', nameHint = ''): string {
  return `
  <svg viewBox="0 0 180 180" width="144" height="144" xmlns="http://www.w3.org/2000/svg" aria-label="${escSvg(nameHint)}">
    <defs>
      <linearGradient id="ekLaurel-${escSvg(initials)}" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stop-color="#F6DC88"/>
        <stop offset="100%" stop-color="#A87A24"/>
      </linearGradient>
    </defs>
    <!-- Gold laurel wreath arcs -->
    <circle cx="90" cy="90" r="82" fill="none" stroke="url(#ekLaurel-${escSvg(initials)})" stroke-width="5" stroke-dasharray="10 4"/>
    <circle cx="90" cy="90" r="72" fill="#F9EED7" stroke="#C8A24A" stroke-width="3"/>
    <circle cx="90" cy="90" r="65" fill="${accentBg}"/>
    <!-- Stylized human bust silhouette -->
    <circle cx="90" cy="70" r="21" fill="#FBF3E4" opacity="0.92"/>
    <path d="M44 140 C48 108 66 96 90 96 C114 96 132 108 136 140 Z" fill="#FBF3E4" opacity="0.92"/>
    <text x="90" y="77" text-anchor="middle" fill="${accentBg}" font-family="Georgia,serif" font-size="16" font-weight="700">${escSvg(initials)}</text>
  </svg>`;
}

export function ekasaFleurDividerSvg(): string {
  return `
  <svg viewBox="0 0 540 36" width="460" height="30" style="display:block;margin:8px auto;" xmlns="http://www.w3.org/2000/svg">
    <line x1="20" y1="18" x2="225" y2="18" stroke="#781214" stroke-width="1.8"/>
    <line x1="315" y1="18" x2="520" y2="18" stroke="#781214" stroke-width="1.8"/>
    <path d="M270 4 C276 12 276 20 270 30 C264 20 264 12 270 4 Z" fill="#781214"/>
    <path d="M254 18 C258 10 266 10 268 18 C262 24 256 22 254 18 Z" fill="#C8A24A"/>
    <path d="M286 18 C282 10 274 10 272 18 C278 24 284 22 286 18 Z" fill="#C8A24A"/>
    <circle cx="238" cy="18" r="3" fill="#781214"/>
    <circle cx="302" cy="18" r="3" fill="#781214"/>
  </svg>`;
}

/**
 * Page 10: Personality Bird Emblem (Dove / Eagle / Peacock / Owl) & Right Hillscape Emblem
 */
export function ekasaBirdBadgeSvg(birdRaw: string): string {
  const b = birdRaw.toLowerCase();
  let palette = { bg: '#E3F0FB', wing: '#5B8FB9', body: '#FFFFFF', beak: '#D99B26', title: 'DOVE' };
  if (b.includes('eagle')) {
    palette = { bg: '#FCEEE6', wing: '#7C3E26', body: '#A0522D', beak: '#EAB308', title: 'EAGLE' };
  } else if (b.includes('peacock')) {
    palette = { bg: '#E8F7F4', wing: '#1D7874', body: '#1E40AF', beak: '#F59E0B', title: 'PEACOCK' };
  } else if (b.includes('owl')) {
    palette = { bg: '#F2ECF9', wing: '#5B4B8A', body: '#8D7B99', beak: '#F59E0B', title: 'OWL' };
  }
  return `
  <svg viewBox="0 0 150 150" width="132" height="132" xmlns="http://www.w3.org/2000/svg">
    <circle cx="75" cy="75" r="70" fill="#FFF8E8" stroke="#C8A24A" stroke-width="3.5"/>
    <circle cx="75" cy="75" r="62" fill="${palette.bg}" stroke="#B88E38" stroke-width="1.5"/>
    <!-- Olive branch -->
    <path d="M36 105 Q75 112 114 100" fill="none" stroke="#5A8F4E" stroke-width="2.5"/>
    <ellipse cx="52" cy="108" rx="6" ry="3" transform="rotate(-25 52 108)" fill="#6FA85B"/>
    <ellipse cx="96" cy="105" rx="6" ry="3" transform="rotate(20 96 105)" fill="#6FA85B"/>
    <!-- Stylized Bird -->
    <path d="M46 78 C50 56 76 48 92 64 C104 74 102 92 84 96 C66 100 50 92 46 78 Z" fill="${palette.body}" stroke="${palette.wing}" stroke-width="2"/>
    <path d="M34 52 C52 44 72 52 78 72 C62 76 46 68 34 52 Z" fill="${palette.wing}" opacity="0.88"/>
    <circle cx="94" cy="56" r="12" fill="${palette.body}" stroke="${palette.wing}" stroke-width="1.8"/>
    <polygon points="105,54 115,57 105,60" fill="${palette.beak}"/>
    <circle cx="97" cy="54" r="2.2" fill="#1F2937"/>
    <rect x="44" y="114" width="62" height="15" rx="7" fill="#781214"/>
    <text x="75" y="125" text-anchor="middle" fill="#FFFDF6" font-family="Georgia,serif" font-size="9.5" font-weight="700" letter-spacing="1">${palette.title}</text>
  </svg>`;
}

export function ekasaClientLandscapeCircleSvg(): string {
  return `
  <svg viewBox="0 0 150 150" width="132" height="132" xmlns="http://www.w3.org/2000/svg">
    <circle cx="75" cy="75" r="70" fill="#FFF8E8" stroke="#C8A24A" stroke-width="3.5"/>
    <clipPath id="ekHillClip"><circle cx="75" cy="75" r="61"/></clipPath>
    <g clip-path="url(#ekHillClip)">
      <rect x="10" y="10" width="130" height="90" fill="#89C4F4"/>
      <ellipse cx="48" cy="44" rx="18" ry="10" fill="#FFFFFF" opacity="0.9"/>
      <ellipse cx="62" cy="40" rx="14" ry="9" fill="#FFFFFF" opacity="0.95"/>
      <ellipse cx="106" cy="50" rx="16" ry="8" fill="#FFFFFF" opacity="0.85"/>
      <path d="M10 92 Q52 72 95 88 T140 84 L140 140 L10 140 Z" fill="#8CC63F"/>
      <path d="M10 105 Q68 84 140 104 L140 140 L10 140 Z" fill="#6AA82B"/>
    </g>
    <circle cx="75" cy="75" r="61" fill="none" stroke="#B88E38" stroke-width="1.5"/>
  </svg>`;
}

/**
 * Page 11: Bird Pair Perched + 6-Branch Mind Map
 */
export function ekasaBirdPairIllustrationSvg(primaryBird: string, secondaryBird: string): string {
  const colorFor = (b: string) => {
    const l = b.toLowerCase();
    if (l.includes('eagle')) return { body: '#A0522D', wing: '#5C2C16' };
    if (l.includes('peacock')) return { body: '#1D7874', wing: '#1E3A8A' };
    if (l.includes('owl')) return { body: '#7C6990', wing: '#4C3D63' };
    return { body: '#F8FAFC', wing: '#7DA2C4' };
  };
  const c1 = colorFor(primaryBird);
  const c2 = colorFor(secondaryBird);
  return `
  <svg viewBox="0 0 380 155" width="320" height="130" style="display:block;margin:0 auto;" xmlns="http://www.w3.org/2000/svg">
    <!-- Branch & leaves -->
    <path d="M40 124 Q190 106 340 120" fill="none" stroke="#7A5230" stroke-width="7" stroke-linecap="round"/>
    <ellipse cx="68" cy="112" rx="11" ry="5" transform="rotate(-30 68 112)" fill="#7CB342"/>
    <ellipse cx="310" cy="112" rx="11" ry="5" transform="rotate(28 310 112)" fill="#7CB342"/>
    <!-- Left Bird (Primary) -->
    <g transform="translate(88, 36)">
      <path d="M24 64 C22 40 46 28 66 42 C78 52 76 74 56 80 L28 84 Z" fill="${c1.body}" stroke="#4A3530" stroke-width="1.8"/>
      <path d="M10 42 C26 32 46 38 54 58 C38 64 20 56 10 42 Z" fill="${c1.wing}"/>
      <circle cx="64" cy="34" r="14" fill="${c1.body}" stroke="#4A3530" stroke-width="1.8"/>
      <polygon points="77,32 88,35 77,38" fill="#EAB308"/>
      <circle cx="68" cy="31" r="2.5" fill="#1F2937"/>
    </g>
    <!-- Right Bird (Secondary) -->
    <g transform="translate(200, 42) scale(-1,1) translate(-96,0)">
      <path d="M24 60 C22 38 44 26 64 40 C76 50 74 70 54 76 L28 80 Z" fill="${c2.body}" stroke="#4A3530" stroke-width="1.8"/>
      <path d="M10 40 C26 30 44 36 52 54 C36 60 20 52 10 40 Z" fill="${c2.wing}"/>
      <circle cx="62" cy="32" r="13" fill="${c2.body}" stroke="#4A3530" stroke-width="1.8"/>
      <polygon points="74,30 85,33 74,36" fill="#EAB308"/>
      <circle cx="66" cy="29" r="2.3" fill="#1F2937"/>
    </g>
    <path d="M188 44 C188 38 196 36 198 42 C200 36 208 38 208 44 C208 50 198 56 198 56 C198 56 188 50 188 44 Z" fill="#D9534F"/>
  </svg>`;
}

export function ekasaPersonalityMindMapSvg(centerTitle: string, branches: EkasaMindMapBranch[]): string {
  const layout = [
    { cx: 120, cy: 76, color: '#6BB8A9', align: 'end' as const, anchorX: 112 },     // top-left
    { cx: 105, cy: 174, color: '#E07A82', align: 'end' as const, anchorX: 98 },     // mid-left
    { cx: 124, cy: 274, color: '#7BB661', align: 'end' as const, anchorX: 116 },    // bot-left
    { cx: 560, cy: 76, color: '#E89B4C', align: 'start' as const, anchorX: 568 },   // top-right
    { cx: 575, cy: 174, color: '#9D85D6', align: 'start' as const, anchorX: 582 },  // mid-right
    { cx: 556, cy: 274, color: '#4EA8DE', align: 'start' as const, anchorX: 564 },  // bot-right
  ];

  const itemsSvg = layout.map((pos, idx) => {
    const branch = branches[idx] || { title: `Dimension ${idx + 1}`, items: ['Balanced strength'] };
    const startX = 340 + (pos.cx < 340 ? -62 : 62);
    const ctrlX = (startX + pos.cx) / 2;
    const bullets = (branch.items || []).slice(0, 3);
    const bx = pos.cx < 340 ? 8 : pos.cx + 12;
    const txAnchor = pos.cx < 340 ? 'start' : 'start';

    return `
      <path d="M ${startX} 174 C ${ctrlX} 174, ${ctrlX} ${pos.cy}, ${pos.cx} ${pos.cy}" fill="none" stroke="${pos.color}" stroke-width="3.2"/>
      <rect x="${(pos.cx - 56).toFixed(0)}" y="${(pos.cy - 14).toFixed(0)}" width="112" height="28" rx="14" fill="${pos.color}" stroke="#FFFFFF" stroke-width="1.6"/>
      <text x="${pos.cx}" y="${pos.cy + 4}" text-anchor="middle" fill="#FFFFFF" font-family="Georgia,serif" font-size="11" font-weight="700">${escSvg((branch.title || '').slice(0, 17))}</text>
      ${bullets
        .map(
          (b, bi) => `
          <text x="${pos.cx < 340 ? bx : pos.cx - 46}" y="${pos.cy + 27 + bi * 13}" text-anchor="${txAnchor}" fill="#312420" font-family="Georgia,serif" font-size="10.2">• ${escSvg(b.slice(0, 26))}</text>
        `
        )
        .join('')}
    `;
  }).join('');

  return `
  <svg viewBox="0 0 680 355" width="100%" style="display:block;margin:0 auto;" xmlns="http://www.w3.org/2000/svg">
    ${itemsSvg}
    <rect x="262" y="138" width="156" height="72" rx="36" fill="#C9A24B" stroke="#781214" stroke-width="2.5"/>
    <text x="340" y="170" text-anchor="middle" fill="#FFFFFF" font-family="Georgia,serif" font-size="14" font-weight="700">${escSvg(centerTitle)}</text>
    <text x="340" y="189" text-anchor="middle" fill="#FFFDF6" font-family="Georgia,serif" font-size="12">Personality</text>
  </svg>`;
}

/**
 * Page 12: Personality Masks Emblem & Maroon Botanical Garland
 */
export function ekasaMasksBadgeSvg(): string {
  return `
  <svg viewBox="0 0 120 120" width="96" height="96" style="display:block;margin:0 auto;" xmlns="http://www.w3.org/2000/svg">
    <circle cx="60" cy="60" r="54" fill="#F6E5BD" stroke="#C8A24A" stroke-width="3"/>
    <path d="M28 42 Q44 36 58 44 L54 74 Q42 84 30 74 Z" fill="#C88A3B" stroke="#5A3310" stroke-width="2"/>
    <path d="M62 36 Q78 28 92 38 L88 68 Q76 78 64 68 Z" fill="#DFAA54" stroke="#5A3310" stroke-width="2"/>
    <circle cx="39" cy="54" r="2.2" fill="#3A2008"/><circle cx="48" cy="54" r="2.2" fill="#3A2008"/>
    <path d="M38 64 Q44 68 49 64" fill="none" stroke="#3A2008" stroke-width="1.8"/>
    <circle cx="72" cy="49" r="2.2" fill="#3A2008"/><circle cx="82" cy="49" r="2.2" fill="#3A2008"/>
    <path d="M71 58 Q77 64 83 58" fill="none" stroke="#3A2008" stroke-width="1.8"/>
  </svg>`;
}

export function ekasaGarlandDividerSvg(): string {
  const leaves: string[] = [];
  for (let i = 0; i < 11; i++) {
    const x = 60 + i * 44;
    const rot = i % 2 === 0 ? -25 : 25;
    leaves.push(`<ellipse cx="${x}" cy="16" rx="11" ry="4.5" transform="rotate(${rot} ${x} 16)" fill="#781214" opacity="0.88"/>`);
  }
  return `
  <svg viewBox="0 0 560 32" width="490" height="28" style="display:block;margin:6px auto;" xmlns="http://www.w3.org/2000/svg">
    <path d="M30 16 Q280 26 530 16" fill="none" stroke="#781214" stroke-width="2"/>
    ${leaves.join('')}
  </svg>`;
}

/**
 * Page 13: Dual Hemisphere Split Brain SVG + % Callouts
 */
export function ekasaBrainSplitSvg(leftPct: string, rightPct: string): string {
  return `
  <svg viewBox="0 0 620 265" width="100%" style="display:block;margin:0 auto;" xmlns="http://www.w3.org/2000/svg">
    <!-- Left Percentage Badge -->
    <path d="M24 106 Q16 74 52 72 L134 72 Q160 74 156 106 L152 146 Q148 176 116 176 L56 176 Q22 174 24 106 Z" fill="#EDE0C9" stroke="#C8A24A" stroke-width="2"/>
    <text x="90" y="132" text-anchor="middle" fill="#1F2937" font-family="Georgia,serif" font-size="29" font-weight="700">${escSvg(leftPct)}</text>
    <text x="90" y="158" text-anchor="middle" fill="#781214" font-family="Georgia,serif" font-size="12" font-weight="700">LEFT BRAIN</text>

    <!-- Right Percentage Badge -->
    <path d="M466 106 Q462 74 494 72 L572 72 Q602 74 598 106 L594 146 Q590 176 558 176 L496 176 Q464 174 466 106 Z" fill="#EDE0C9" stroke="#C8A24A" stroke-width="2"/>
    <text x="532" y="132" text-anchor="middle" fill="#1F2937" font-family="Georgia,serif" font-size="29" font-weight="700">${escSvg(rightPct)}</text>
    <text x="532" y="158" text-anchor="middle" fill="#781214" font-family="Georgia,serif" font-size="12" font-weight="700">RIGHT BRAIN</text>

    <!-- Connector Lines -->
    <line x1="158" y1="124" x2="210" y2="124" stroke="#60A5FA" stroke-width="2.5" stroke-dasharray="4 3"/>
    <line x1="410" y1="124" x2="464" y2="124" stroke="#F59E0B" stroke-width="2.5" stroke-dasharray="4 3"/>

    <!-- Left Hemisphere (Cool Blue) -->
    <path d="M306 32 C264 32 224 58 214 96 C204 134 218 178 248 196 C268 208 294 202 306 186 Z" fill="#73B7F4" stroke="#1E3A8A" stroke-width="2.5"/>
    <path d="M242 84 Q266 72 284 90 M232 122 Q264 110 288 130 M248 158 Q272 148 290 164" fill="none" stroke="#1E40AF" stroke-width="2.2" stroke-linecap="round"/>

    <!-- Right Hemisphere (Warm Coral/Amber) -->
    <defs>
      <linearGradient id="ekRightBrain" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stop-color="#FBBF24"/>
        <stop offset="55%" stop-color="#F97316"/>
        <stop offset="100%" stop-color="#EF4444"/>
      </linearGradient>
    </defs>
    <path d="M314 32 C356 32 396 58 406 96 C416 134 402 178 372 196 C352 208 326 202 314 186 Z" fill="url(#ekRightBrain)" stroke="#7C2D12" stroke-width="2.5"/>
    <path d="M378 84 Q354 72 336 90 M388 122 Q356 110 332 130 M372 158 Q348 148 330 164" fill="none" stroke="#7C2D12" stroke-width="2.2" stroke-linecap="round"/>

    <!-- Brain Stem -->
    <path d="M294 196 L326 196 L322 238 Q310 248 298 238 Z" fill="#D6B89C" stroke="#5A3E2B" stroke-width="2"/>
  </svg>`;
}

/**
 * Page 14: Golden Thumbprint + 3 Bracket Callouts
 */
export function ekasaFingerprintSvg(ulnarPct: string, archPct: string, whorlPct: string): string {
  const ridges: string[] = [];
  for (let i = 0; i < 8; i++) {
    const r = 14 + i * 9;
    ridges.push(`<ellipse cx="310" cy="142" rx="${r * 0.72}" ry="${r}" fill="none" stroke="#9B6E1C" stroke-width="2.5" stroke-dasharray="${18 + i * 5} 6"/>`);
  }
  return `
  <svg viewBox="0 0 620 275" width="100%" style="display:block;margin:0 auto;" xmlns="http://www.w3.org/2000/svg">
    <ellipse cx="310" cy="142" rx="74" ry="96" fill="#F9EBC8" stroke="#C8A24A" stroke-width="2.5"/>
    ${ridges.join('')}

    <!-- Top-left: Ulnar Loop (Affective) -->
    <polyline points="248,96 218,64 168,64" fill="none" stroke="#781214" stroke-width="2"/>
    <circle cx="248" cy="96" r="4" fill="#781214"/>
    <text x="162" y="54" text-anchor="end" fill="#1F2937" font-family="Georgia,serif" font-size="13.5" font-weight="700">Ulnar Loop</text>
    <text x="162" y="70" text-anchor="end" fill="#4A3530" font-family="Georgia,serif" font-size="12">(Affective Learner)</text>
    <text x="162" y="90" text-anchor="end" fill="#68090D" font-family="Georgia,serif" font-size="15.5" font-weight="700">${escSvg(ulnarPct)}</text>

    <!-- Top-right: Arch Type (Reflective) -->
    <polyline points="372,96 402,64 452,64" fill="none" stroke="#781214" stroke-width="2"/>
    <circle cx="372" cy="96" r="4" fill="#781214"/>
    <text x="458" y="54" text-anchor="start" fill="#1F2937" font-family="Georgia,serif" font-size="13.5" font-weight="700">Arch Type</text>
    <text x="458" y="70" text-anchor="start" fill="#4A3530" font-family="Georgia,serif" font-size="12">(Reflective Learner)</text>
    <text x="458" y="90" text-anchor="start" fill="#68090D" font-family="Georgia,serif" font-size="15.5" font-weight="700">${escSvg(archPct)}</text>

    <!-- Bottom-left/center: Whorl Type (Cognitive) -->
    <polyline points="256,192 222,224 168,224" fill="none" stroke="#781214" stroke-width="2"/>
    <circle cx="256" cy="192" r="4" fill="#781214"/>
    <text x="162" y="216" text-anchor="end" fill="#1F2937" font-family="Georgia,serif" font-size="13.5" font-weight="700">Whorl Type</text>
    <text x="162" y="232" text-anchor="end" fill="#4A3530" font-family="Georgia,serif" font-size="12">(Cognitive Learner)</text>
    <text x="162" y="252" text-anchor="end" fill="#68090D" font-family="Georgia,serif" font-size="15.5" font-weight="700">${escSvg(whorlPct)}</text>
  </svg>`;
}

/**
 * Page 15: Multitasking Learner + VAK Winner Podium
 */
export function ekasaVakPodiumSvg(vakSorted: EkasaMetricItem[]): string {
  const first = vakSorted[0] || { label: 'Auditory', pct: '36.00%' };
  const second = vakSorted[1] || { label: 'Visual', pct: '33.00%' };
  const third = vakSorted[2] || { label: 'Kinesthetic', pct: '31.00%' };

  const iconFor = (label: string, cx: number, cy: number) => {
    const l = label.toLowerCase();
    if (l.includes('visual')) {
      return `
        <ellipse cx="${cx}" cy="${cy}" rx="20" ry="12" fill="#FFFFFF" stroke="#1F2937" stroke-width="2.2"/>
        <circle cx="${cx}" cy="${cy}" r="6.5" fill="#1D9BF0"/>
        <circle cx="${cx}" cy="${cy}" r="2.5" fill="#111827"/>
      `;
    }
    if (l.includes('audit')) {
      return `
        <path d="M${cx - 14} ${cy + 2} A14 14 0 0 1 ${cx + 14} ${cy + 2}" fill="none" stroke="#FFFFFF" stroke-width="3.2"/>
        <rect x="${cx - 17}" y="${cy}" width="6" height="12" rx="3" fill="#FFFDF6"/>
        <rect x="${cx + 11}" y="${cy}" width="6" height="12" rx="3" fill="#FFFDF6"/>
        <circle cx="${cx}" cy="${cy + 4}" r="6" fill="#FDE68A"/>
      `;
    }
    return `
      <rect x="${cx - 11}" y="${cy - 13}" width="22" height="26" rx="3" fill="#FFFFFF" stroke="#1F2937" stroke-width="1.8"/>
      <line x1="${cx - 6}" y1="${cy - 4}" x2="${cx + 6}" y2="${cy - 4}" stroke="#1F2937" stroke-width="1.8"/>
      <line x1="${cx - 6}" y1="${cy + 3}" x2="${cx + 6}" y2="${cy + 3}" stroke="#1F2937" stroke-width="1.8"/>
      <path d="M${cx + 4} ${cy + 9} L${cx + 14} ${cy - 2}" stroke="#F59E0B" stroke-width="3" stroke-linecap="round"/>
    `;
  };

  return `
  <svg viewBox="0 0 600 300" width="100%" style="max-width:560px;display:block;margin:0 auto;" xmlns="http://www.w3.org/2000/svg">
    <!-- Top Multitasking Learner Illustration -->
    <circle cx="300" cy="48" r="18" fill="#F6D5B0" stroke="#4A3530" stroke-width="1.8"/>
    <path d="M282 44 Q300 22 318 44" fill="#3B2314"/>
    <path d="M270 92 C272 68 328 68 330 92 Z" fill="#6BA3BE" stroke="#4A3530" stroke-width="1.8"/>
    <circle cx="242" cy="48" r="12" fill="#E8F4FA" stroke="#5B8FB9" stroke-width="1.5"/>
    <text x="242" y="52" text-anchor="middle" fill="#1E40AF" font-size="11" font-weight="700">EYE</text>
    <circle cx="358" cy="48" r="12" fill="#E8F9EE" stroke="#2EBE82" stroke-width="1.5"/>
    <text x="358" y="52" text-anchor="middle" fill="#065F46" font-size="11" font-weight="700">EAR</text>

    <!-- 2nd Place (Left Column - Lime) -->
    <rect x="66" y="168" width="148" height="106" rx="10" fill="#8DC63F" stroke="#FFFFFF" stroke-width="2"/>
    <text x="140" y="156" text-anchor="middle" fill="#4F771B" font-family="Georgia,serif" font-size="14" font-weight="700">${escSvg(second.label)}</text>
    ${iconFor(second.label, 140, 206)}
    <text x="140" y="252" text-anchor="middle" fill="#FFFFFF" font-family="Georgia,serif" font-size="21" font-weight="700">${escSvg(second.pct)}</text>

    <!-- 1st Place (Center Column - Tallest Emerald) -->
    <rect x="226" y="132" width="148" height="142" rx="10" fill="#2EBE82" stroke="#FFFFFF" stroke-width="2.5"/>
    <text x="300" y="120" text-anchor="middle" fill="#177A52" font-family="Georgia,serif" font-size="15" font-weight="700">${escSvg(first.label)}</text>
    ${iconFor(first.label, 300, 180)}
    <text x="300" y="246" text-anchor="middle" fill="#FFFFFF" font-family="Georgia,serif" font-size="24" font-weight="700">${escSvg(first.pct)}</text>

    <!-- 3rd Place (Right Column - Sky Blue) -->
    <rect x="386" y="192" width="148" height="82" rx="10" fill="#1D9BF0" stroke="#FFFFFF" stroke-width="2"/>
    <text x="460" y="180" text-anchor="middle" fill="#106299" font-family="Georgia,serif" font-size="14" font-weight="700">${escSvg(third.label)}</text>
    ${iconFor(third.label, 460, 222)}
    <text x="460" y="260" text-anchor="middle" fill="#FFFFFF" font-family="Georgia,serif" font-size="20" font-weight="700">${escSvg(third.pct)}</text>

    <!-- Podium Baseline -->
    <line x1="40" y1="276" x2="560" y2="276" stroke="#C8A24A" stroke-width="3" stroke-linecap="round"/>
  </svg>`;
}

/**
 * Page 16: 4-Branch Leadership Mind Map + 4 Angled Chevrons
 */
export function ekasaLeadershipDiagramSvg(
  metrics: EkasaMetricItem[],
  notes: Array<{ title: string; description: string }>
): string {
  const palette = ['#8BC34A', '#FB923C', '#F87171', '#EC4899'];
  const sorted = [...metrics].slice(0, 4);
  while (sorted.length < 4) {
    sorted.push({ label: 'Leadership', pct: '25.00%' });
  }

  const branchCards = notes.slice(0, 4).map((n, i) => {
    const x = i % 2 === 0 ? 12 : 346;
    const y = i < 2 ? 12 : 128;
    const bullets = String(n.description || '')
      .split(/\n|•|;/)
      .map((s) => s.trim())
      .filter(Boolean)
      .slice(0, 3);
    const color = palette[i % palette.length];
    return `
      <rect x="${x}" y="${y}" width="282" height="98" rx="12" fill="#FFFDF7" stroke="${color}" stroke-width="2.2"/>
      <rect x="${x}" y="${y}" width="282" height="24" rx="10" fill="${color}"/>
      <text x="${x + 12}" y="${y + 16}" fill="#FFFFFF" font-family="Georgia,serif" font-size="11.5" font-weight="700">${escSvg(n.title.slice(0, 36))}</text>
      ${bullets
        .map(
          (b, bi) => `
          <text x="${x + 12}" y="${y + 42 + bi * 18}" fill="#2C1B18" font-family="Georgia,serif" font-size="10.2">• ${escSvg(b.slice(0, 44))}</text>
        `
        )
        .join('')}
    `;
  }).join('');

  const chevrons = sorted.map((m, i) => {
    const x = 18 + i * 150;
    const c = palette[i % palette.length];
    return `
      <polygon points="${x},262 ${x + 132},262 ${x + 150},306 ${x + 132},350 ${x},350 ${x + 18},306" fill="${c}" stroke="#FFFFFF" stroke-width="2"/>
      <text x="${x + 80}" y="294" text-anchor="middle" fill="#FFFFFF" font-family="Georgia,serif" font-size="19" font-weight="700">${escSvg(m.pct)}</text>
      <text x="${x + 80}" y="315" text-anchor="middle" fill="#FFFDF6" font-family="Georgia,serif" font-size="9.5" font-weight="700">${escSvg(m.label.replace(/Leading/i, '').trim().slice(0, 18))}</text>
      <text x="${x + 80}" y="330" text-anchor="middle" fill="#FFFDF6" font-family="Georgia,serif" font-size="9.5" font-weight="700">Leading</text>
    `;
  }).join('');

  return `
  <svg viewBox="0 0 640 370" width="100%" style="display:block;margin:0 auto;" xmlns="http://www.w3.org/2000/svg">
    <line x1="320" y1="118" x2="294" y2="62" stroke="#8BC34A" stroke-width="2.5"/>
    <line x1="320" y1="118" x2="346" y2="62" stroke="#FB923C" stroke-width="2.5"/>
    <line x1="320" y1="118" x2="294" y2="174" stroke="#F87171" stroke-width="2.5"/>
    <line x1="320" y1="118" x2="346" y2="174" stroke="#EC4899" stroke-width="2.5"/>
    ${branchCards}
    <circle cx="320" cy="118" r="24" fill="#781214" stroke="#F6DC88" stroke-width="2.5"/>
    <text x="320" y="122" text-anchor="middle" fill="#FFFDF6" font-family="Georgia,serif" font-size="9.5" font-weight="700">STYLE</text>
    ${chevrons}
  </svg>`;
}

/**
 * Page 17: Multi-Color Top 5 Hobbies Pie Chart + Juggling Person Illustration
 */
export function ekasaHobbiesPieSvg(top5: EkasaHobbyTop5Item[]): string {
  const colors = ['#4D82F3', '#B39DDB', '#EEB067', '#FFE055', '#F16C79'];
  const items = top5.slice(0, 5);
  const cx = 300;
  const cy = 175;
  const r = 112;
  let startAngle = -90;

  const slices = items.map((item, idx) => {
    const sweep = (item.sharePct / 100) * 360;
    const endAngle = startAngle + sweep;
    const largeArc = sweep > 180 ? 1 : 0;
    const rad1 = (startAngle * Math.PI) / 180;
    const rad2 = (endAngle * Math.PI) / 180;
    const midRad = (((startAngle + endAngle) / 2) * Math.PI) / 180;

    const x1 = cx + Math.cos(rad1) * r;
    const y1 = cy + Math.sin(rad1) * r;
    const x2 = cx + Math.cos(rad2) * r;
    const y2 = cy + Math.sin(rad2) * r;

    const lx1 = cx + Math.cos(midRad) * (r + 4);
    const ly1 = cy + Math.sin(midRad) * (r + 4);
    const lx2 = cx + Math.cos(midRad) * (r + 32);
    const ly2 = cy + Math.sin(midRad) * (r + 32);
    const rightSide = Math.cos(midRad) >= 0;
    const lx3 = lx2 + (rightSide ? 26 : -26);
    const tx = lx3 + (rightSide ? 6 : -6);
    const anchor = rightSide ? 'start' : 'end';

    startAngle = endAngle;
    return `
      <path d="M ${cx} ${cy} L ${x1.toFixed(1)} ${y1.toFixed(1)} A ${r} ${r} 0 ${largeArc} 1 ${x2.toFixed(1)} ${y2.toFixed(1)} Z" fill="${colors[idx % colors.length]}" stroke="#FBF3E4" stroke-width="2.5"/>
      <polyline points="${lx1.toFixed(1)},${ly1.toFixed(1)} ${lx2.toFixed(1)},${ly2.toFixed(1)} ${lx3.toFixed(1)},${ly2.toFixed(1)}" fill="none" stroke="${colors[idx % colors.length]}" stroke-width="2"/>
      <text x="${tx.toFixed(1)}" y="${(ly2 - 2).toFixed(1)}" text-anchor="${anchor}" fill="#1F2937" font-family="Georgia,serif" font-size="12" font-weight="700">${escSvg(item.label)}</text>
      <text x="${tx.toFixed(1)}" y="${(ly2 + 13).toFixed(1)}" text-anchor="${anchor}" fill="#68090D" font-family="Georgia,serif" font-size="12.5" font-weight="700">${item.sharePct.toFixed(1)}% <tspan fill="#6B7280" font-size="10">(${escSvg(item.rawPct)})</tspan></text>
    `;
  }).join('');

  return `
  <svg viewBox="0 0 600 355" width="100%" style="display:block;margin:0 auto;" xmlns="http://www.w3.org/2000/svg">
    ${slices}
    <circle cx="${cx}" cy="${cy}" r="22" fill="#FBF3E4" stroke="#C8A24A" stroke-width="2"/>
  </svg>`;
}

export function ekasaJugglingCharacterSvg(): string {
  return `
  <svg viewBox="0 0 220 130" width="180" height="106" style="display:block;margin:4px auto 0;" xmlns="http://www.w3.org/2000/svg">
    <circle cx="110" cy="52" r="14" fill="#F6D5B0" stroke="#312420" stroke-width="1.8"/>
    <path d="M90 105 C92 76 128 76 130 105 Z" fill="#4D82F3" stroke="#312420" stroke-width="1.8"/>
    <path d="M94 82 L66 64 M126 82 L154 64" stroke="#312420" stroke-width="3.2" stroke-linecap="round"/>
    <circle cx="58" cy="40" r="10" fill="#FFE055" stroke="#B88E38" stroke-width="1.5"/>
    <circle cx="88" cy="20" r="10" fill="#F16C79" stroke="#781214" stroke-width="1.5"/>
    <circle cx="134" cy="20" r="10" fill="#81B29A" stroke="#1E40AF" stroke-width="1.5"/>
    <circle cx="162" cy="40" r="10" fill="#B39DDB" stroke="#4C1D95" stroke-width="1.5"/>
  </svg>`;
}

/**
 * Page 18: Target-Arrow & Lightbulb-Magnifier Icons
 */
export function ekasaTargetIconSvg(): string {
  return `
  <svg viewBox="0 0 64 64" width="44" height="44" xmlns="http://www.w3.org/2000/svg">
    <circle cx="30" cy="34" r="22" fill="none" stroke="#312420" stroke-width="2.5"/>
    <circle cx="30" cy="34" r="14" fill="none" stroke="#312420" stroke-width="2.2"/>
    <circle cx="30" cy="34" r="6" fill="#781214"/>
    <line x1="30" y1="34" x2="54" y2="10" stroke="#312420" stroke-width="2.5"/>
    <polygon points="50,6 58,6 58,14" fill="#C8A24A"/>
  </svg>`;
}

export function ekasaBulbMagnifierIconSvg(): string {
  return `
  <svg viewBox="0 0 64 64" width="44" height="44" xmlns="http://www.w3.org/2000/svg">
    <circle cx="28" cy="28" r="18" fill="#FFFDF6" stroke="#312420" stroke-width="2.5"/>
    <line x1="41" y1="41" x2="56" y2="56" stroke="#312420" stroke-width="4" stroke-linecap="round"/>
    <path d="M28 16 C22 16 19 21 22 26 C24 28 24 31 24 33 L32 33 C32 31 32 28 34 26 C37 21 34 16 28 16 Z" fill="#FDE047" stroke="#312420" stroke-width="1.6"/>
  </svg>`;
}

/**
 * Page 19: 4-Quadrant IEACQ Circular Hub
 */
export function ekasaIeacqHubSvg(): string {
  return `
  <svg viewBox="0 0 180 180" width="136" height="136" style="display:block;margin:0 auto;" xmlns="http://www.w3.org/2000/svg">
    <circle cx="90" cy="90" r="82" fill="#FFFDF7" stroke="#C8A24A" stroke-width="2.5"/>
    <!-- Top-left: EQ Amber -->
    <path d="M90 90 L90 14 A76 76 0 0 0 14 90 Z" fill="#FEF3C7" stroke="#FFFFFF" stroke-width="3"/>
    <text x="54" y="62" text-anchor="middle" fill="#B45309" font-family="Georgia,serif" font-size="17" font-weight="700">EQ</text>
    <!-- Top-right: IQ Purple -->
    <path d="M90 90 L166 90 A76 76 0 0 0 90 14 Z" fill="#EDE9FE" stroke="#FFFFFF" stroke-width="3"/>
    <text x="126" y="62" text-anchor="middle" fill="#6D28D9" font-family="Georgia,serif" font-size="17" font-weight="700">IQ</text>
    <!-- Bottom-left: AQ Pink -->
    <path d="M90 90 L14 90 A76 76 0 0 0 90 166 Z" fill="#FCE7F3" stroke="#FFFFFF" stroke-width="3"/>
    <text x="54" y="128" text-anchor="middle" fill="#BE185D" font-family="Georgia,serif" font-size="17" font-weight="700">AQ</text>
    <!-- Bottom-right: CQ Sky Blue -->
    <path d="M90 90 L90 166 A76 76 0 0 0 166 90 Z" fill="#E0F2FE" stroke="#FFFFFF" stroke-width="3"/>
    <text x="126" y="128" text-anchor="middle" fill="#0369A1" font-family="Georgia,serif" font-size="17" font-weight="700">CQ</text>
    <circle cx="90" cy="90" r="24" fill="#781214" stroke="#F6DC88" stroke-width="2.5"/>
    <text x="90" y="94" text-anchor="middle" fill="#FFFDF6" font-family="Georgia,serif" font-size="11" font-weight="700">IEACQ</text>
  </svg>`;
}

/**
 * Page 20: Gold Scroll Filigree Divider + Quill Hand SVG
 */
export function ekasaGoldScrollSvg(): string {
  return `
  <svg viewBox="0 0 540 34" width="460" height="28" style="display:block;margin:6px auto;" xmlns="http://www.w3.org/2000/svg">
    <path d="M30 17 C90 4 170 30 230 17 M310 17 C370 4 450 30 510 17" fill="none" stroke="#C8A24A" stroke-width="2.2"/>
    <circle cx="270" cy="17" r="7" fill="none" stroke="#C8A24A" stroke-width="2"/>
    <circle cx="270" cy="17" r="2.5" fill="#781214"/>
  </svg>`;
}

export function ekasaQuillHandSvg(): string {
  return `
  <svg viewBox="0 0 140 90" width="120" height="78" xmlns="http://www.w3.org/2000/svg">
    <path d="M22 68 Q62 56 108 66" fill="none" stroke="#781214" stroke-width="2" stroke-dasharray="3 3"/>
    <path d="M84 56 L112 14 C122 18 124 30 112 42 L92 60 Z" fill="#C8A24A" stroke="#5A3E1B" stroke-width="1.6"/>
    <path d="M74 68 L86 54 L92 60 Z" fill="#312420"/>
  </svg>`;
}

/**
 * Page 21: Golden Om + 7-Chakra Meditating Silhouette + Beej Lotus Nodes
 */
export function ekasaOmSymbolSvg(): string {
  return `
  <svg viewBox="0 0 90 70" width="76" height="58" style="display:block;margin:0 auto;" xmlns="http://www.w3.org/2000/svg">
    <text x="45" y="54" text-anchor="middle" fill="#D99B26" font-family="Georgia,serif" font-size="48" font-weight="700">ॐ</text>
  </svg>`;
}

export function ekasaChakrasDiagramSvg(
  items: Array<{ key: string; name: string; subtitle: string; beej: string; balancePct: number; insight: string }>
): string {
  const defaultChakras = [
    { key: 'sahasrara', name: 'Sahasrara (Crown)', beej: 'ॐ', color: '#C026D3', y: 66 },
    { key: 'ajna', name: 'Ajna (Third Eye)', beej: 'ॐ', color: '#6366F1', y: 122 },
    { key: 'vishuddha', name: 'Vishuddha (Throat)', beej: 'हं', color: '#0EA5E9', y: 184 },
    { key: 'anahata', name: 'Anahata (Heart)', beej: 'यं', color: '#22C55E', y: 248 },
    { key: 'manipura', name: 'Manipura (Solar Plexus)', beej: 'रं', color: '#EAB308', y: 312 },
    { key: 'svadhishthana', name: 'Svadhishthana (Sacral)', beej: 'वं', color: '#F97316', y: 374 },
    { key: 'muladhara', name: 'Muladhara (Root)', beej: 'लं', color: '#EF4444', y: 432 },
  ];

  const rows = defaultChakras.map((def, i) => {
    const item = items[i] || {
      key: def.key,
      name: def.name,
      subtitle: '',
      beej: def.beej,
      balancePct: 76,
      insight: 'Balanced inner flow and steady emotional harmony.',
    };
    const isLeft = i % 2 === 1;
    const textX = isLeft ? 18 : 420;
    const boxW = 240;
    const lineStartX = isLeft ? 260 : 386;
    const lineEndX = 340;
    const insightWords = String(item.insight || '').trim();
    const mid = Math.min(46, Math.ceil(insightWords.length / 2));
    const breakAt = insightWords.indexOf(' ', Math.max(26, mid - 6));
    const line1 = breakAt > 0 ? insightWords.slice(0, breakAt) : insightWords.slice(0, 44);
    const line2 = breakAt > 0 ? insightWords.slice(breakAt + 1, breakAt + 48) : insightWords.slice(44, 88);

    return `
      <line x1="${lineStartX}" y1="${def.y}" x2="${lineEndX}" y2="${def.y}" stroke="${def.color}" stroke-width="2" stroke-dasharray="3 2"/>
      <rect x="${textX}" y="${def.y - 30}" width="${boxW}" height="60" rx="8" fill="#FFFDF8" stroke="${def.color}" stroke-width="1.6"/>
      <text x="${textX + 10}" y="${def.y - 13}" fill="#312420" font-family="Georgia,serif" font-size="10.8" font-weight="700">${escSvg(item.name.slice(0, 24))}</text>
      <text x="${textX + boxW - 10}" y="${def.y - 13}" text-anchor="end" fill="${def.color}" font-family="Georgia,serif" font-size="10.8" font-weight="700">Balance: ${item.balancePct}%</text>
      <text x="${textX + 10}" y="${def.y + 4}" fill="#4A3530" font-family="Georgia,serif" font-size="9.6">${escSvg(line1)}</text>
      ${line2 ? `<text x="${textX + 10}" y="${def.y + 18}" fill="#4A3530" font-family="Georgia,serif" font-size="9.6">${escSvg(line2)}</text>` : ''}
      <circle cx="340" cy="${def.y}" r="18" fill="${def.color}" stroke="#FFFFFF" stroke-width="2.2"/>
      <text x="340" y="${def.y + 5}" text-anchor="middle" fill="#FFFFFF" font-family="Georgia,serif" font-size="13" font-weight="700">${escSvg(item.beej || def.beej)}</text>
    `;
  }).join('');

  return `
  <svg viewBox="0 0 680 485" width="100%" style="display:block;margin:0 auto;" xmlns="http://www.w3.org/2000/svg">
    <!-- Meditating Silhouette Backdrop -->
    <circle cx="340" cy="116" r="36" fill="#E5E7EB"/>
    <path d="M294 218 C294 172 386 172 386 218 L402 356 L278 356 Z" fill="#E5E7EB"/>
    <path d="M214 432 C230 374 282 362 340 362 C398 362 450 374 466 432 C424 456 256 456 214 432 Z" fill="#E5E7EB"/>
    <line x1="340" y1="66" x2="340" y2="432" stroke="#D1D5DB" stroke-width="4"/>
    ${rows}
  </svg>`;
}

/**
 * Page 22: 12-Sign Zodiac Wheel SVG
 */
export function ekasaZodiacWheelSvg(rashi: string, element: string): string {
  const spokes: string[] = [];
  for (let i = 0; i < 12; i++) {
    const a = (i * 30 * Math.PI) / 180;
    const x1 = 100 + Math.cos(a) * 38;
    const y1 = 100 + Math.sin(a) * 38;
    const x2 = 100 + Math.cos(a) * 86;
    const y2 = 100 + Math.sin(a) * 86;
    spokes.push(`<line x1="${x1.toFixed(1)}" y1="${y1.toFixed(1)}" x2="${x2.toFixed(1)}" y2="${y2.toFixed(1)}" stroke="#C8A24A" stroke-width="1.3"/>`);
  }
  const signs = ['♈','♉','♊','♋','♌','♍','♎','♏','♐','♑','♒','♓'];
  const glyphs = signs.map((g, i) => {
    const a = (((i * 30 + 15) - 90) * Math.PI) / 180;
    const x = 100 + Math.cos(a) * 66;
    const y = 100 + Math.sin(a) * 66;
    return `<text x="${x.toFixed(1)}" y="${(y + 4).toFixed(1)}" text-anchor="middle" fill="#68090D" font-size="13">${g}</text>`;
  }).join('');

  return `
  <svg viewBox="0 0 200 200" width="154" height="154" style="display:block;margin:0 auto;" xmlns="http://www.w3.org/2000/svg">
    <circle cx="100" cy="100" r="90" fill="#FFFDF6" stroke="#C8A24A" stroke-width="3"/>
    <circle cx="100" cy="100" r="82" fill="none" stroke="#781214" stroke-width="1.2"/>
    <circle cx="100" cy="100" r="38" fill="#FCE883" stroke="#C8A24A" stroke-width="2"/>
    ${spokes.join('')}
    ${glyphs}
    <text x="100" y="96" text-anchor="middle" fill="#781214" font-family="Georgia,serif" font-size="10.5" font-weight="700">${escSvg(rashi.split(' ')[0])}</text>
    <text x="100" y="112" text-anchor="middle" fill="#4A3530" font-family="Georgia,serif" font-size="9">${escSvg(element)} Element</text>
  </svg>`;
}

/**
 * Page 23: Artistic Textured Number Tile (Psychic Number Moolank)
 */
export function ekasaPsychicNumberBadgeSvg(moolank: number, bhagyank: number): string {
  return `
  <svg viewBox="0 0 180 120" width="170" height="114" style="display:block;margin:0 auto;" xmlns="http://www.w3.org/2000/svg">
    <rect x="26" y="8" width="128" height="92" rx="16" fill="#FCE883" stroke="#781214" stroke-width="3"/>
    <rect x="33" y="15" width="114" height="78" rx="12" fill="none" stroke="#C8A24A" stroke-width="1.5" stroke-dasharray="4 3"/>
    <text x="90" y="68" text-anchor="middle" fill="#68090D" font-family="Georgia,serif" font-size="54" font-weight="700">${moolank}</text>
    <rect x="40" y="92" width="100" height="22" rx="11" fill="#781214"/>
    <text x="90" y="107" text-anchor="middle" fill="#FFFDF6" font-family="Georgia,serif" font-size="10" font-weight="700">Life Path: ${bhagyank}</text>
  </svg>`;
}

/**
 * Page 24: Two Characters Climbing Stepped Purple Growth Arrow
 */
export function ekasaGrowthArrowSvg(): string {
  return `
  <svg viewBox="0 0 280 125" width="250" height="112" style="display:block;margin:4px auto;" xmlns="http://www.w3.org/2000/svg">
    <polygon points="34,104 94,104 94,76 154,76 154,48 214,48 214,22 252,38 228,68 228,56 168,56 168,84 108,84 108,112 34,112" fill="#8B5CF6" opacity="0.88"/>
    <circle cx="76" cy="70" r="9" fill="#F6D5B0" stroke="#312420" stroke-width="1.5"/>
    <path d="M68 96 L76 80 L84 96" stroke="#781214" stroke-width="3" fill="none"/>
    <circle cx="192" cy="18" r="9" fill="#F6D5B0" stroke="#312420" stroke-width="1.5"/>
    <path d="M184 42 L192 28 L200 42" stroke="#1E40AF" stroke-width="3" fill="none"/>
  </svg>`;
}

/**
 * Page 25: Hand Watering People in Pots + 3 People Chatting at Table
 */
export function ekasaCareerWateringSvg(): string {
  return `
  <svg viewBox="0 0 230 165" width="210" height="150" style="display:block;margin:0 auto;" xmlns="http://www.w3.org/2000/svg">
    <!-- Watering can -->
    <rect x="30" y="24" width="46" height="32" rx="6" fill="#60A5FA" stroke="#1E3A8A" stroke-width="1.8"/>
    <path d="M76 38 L104 52" stroke="#60A5FA" stroke-width="7" stroke-linecap="round"/>
    <circle cx="110" cy="64" r="2.5" fill="#3B82F6"/>
    <circle cx="118" cy="74" r="2.5" fill="#3B82F6"/>
    <circle cx="128" cy="68" r="2.5" fill="#3B82F6"/>
    <!-- 2 Pots with growing sprouts/figures -->
    <polygon points="74,118 112,118 106,148 80,148" fill="#D97706" stroke="#78350F" stroke-width="1.8"/>
    <polygon points="134,118 172,118 166,148 140,148" fill="#E07A5F" stroke="#781214" stroke-width="1.8"/>
    <circle cx="93" cy="96" r="10" fill="#F6D5B0" stroke="#312420" stroke-width="1.5"/>
    <path d="M84 118 C84 106 102 106 102 118" fill="#22C55E"/>
    <circle cx="153" cy="90" r="11" fill="#F6D5B0" stroke="#312420" stroke-width="1.5"/>
    <path d="M142 118 C142 104 164 104 164 118" fill="#3B82F6"/>
  </svg>`;
}

export function ekasaRelationshipTableSvg(): string {
  return `
  <svg viewBox="0 0 240 160" width="220" height="145" style="display:block;margin:0 auto;" xmlns="http://www.w3.org/2000/svg">
    <ellipse cx="120" cy="116" rx="74" ry="14" fill="#D9A338" stroke="#78350F" stroke-width="2"/>
    <circle cx="72" cy="74" r="13" fill="#F6D5B0" stroke="#312420" stroke-width="1.5"/>
    <circle cx="120" cy="66" r="13" fill="#F6D5B0" stroke="#312420" stroke-width="1.5"/>
    <circle cx="168" cy="74" r="13" fill="#F6D5B0" stroke="#312420" stroke-width="1.5"/>
    <path d="M56 108 C58 88 86 88 88 108 Z" fill="#EC4899"/>
    <path d="M104 104 C106 82 134 82 136 104 Z" fill="#3B82F6"/>
    <path d="M152 108 C154 88 182 88 184 108 Z" fill="#22C55E"/>
    <!-- Speech bubbles -->
    <rect x="44" y="24" width="44" height="22" rx="8" fill="#E0F2FE" stroke="#0284C7" stroke-width="1.4"/>
    <rect x="102" y="18" width="46" height="22" rx="8" fill="#FCE7F3" stroke="#DB2777" stroke-width="1.4"/>
    <rect x="156" y="28" width="42" height="22" rx="8" fill="#DCFCE7" stroke="#16A34A" stroke-width="1.4"/>
  </svg>`;
}

/**
 * Page 28: Back Cover Whimsical Blooming Mind Illustration + "You are doing GREAT!" Sticker + White APW Emblem
 */
export function ekasaBackCoverIllustrationSvg(): string {
  return `
  <svg viewBox="0 0 360 280" width="310" height="240" style="display:block;margin:0 auto;" xmlns="http://www.w3.org/2000/svg">
    <!-- Botanical blooms sprouting from serene profile -->
    <path d="M174 118 Q138 66 104 54" fill="none" stroke="#86EFAC" stroke-width="4" stroke-linecap="round"/>
    <path d="M180 116 Q180 54 182 32" fill="none" stroke="#86EFAC" stroke-width="4" stroke-linecap="round"/>
    <path d="M188 118 Q226 68 258 56" fill="none" stroke="#86EFAC" stroke-width="4" stroke-linecap="round"/>
    <circle cx="104" cy="54" r="18" fill="#F472B6" stroke="#FFFDF6" stroke-width="2"/>
    <circle cx="104" cy="54" r="6" fill="#FDE047"/>
    <circle cx="182" cy="34" r="22" fill="#FBBF24" stroke="#FFFDF6" stroke-width="2"/>
    <circle cx="182" cy="34" r="8" fill="#781214"/>
    <circle cx="258" cy="56" r="18" fill="#60A5FA" stroke="#FFFDF6" stroke-width="2"/>
    <circle cx="258" cy="56" r="6" fill="#FFFDF6"/>
    <circle cx="140" cy="86" r="11" fill="#A78BFA"/>
    <circle cx="222" cy="88" r="11" fill="#34D399"/>
    <!-- Calm Head Profile -->
    <path d="M142 146 C142 114 218 114 218 156 C218 190 202 214 180 218 L180 250 L150 250 L150 214 C144 198 142 174 142 146 Z" fill="#93C5FD" stroke="#FFFDF6" stroke-width="2.5"/>
    <path d="M168 164 Q178 170 188 164" fill="none" stroke="#1E3A8A" stroke-width="2.4" stroke-linecap="round"/>
    <path d="M172 192 Q180 198 188 192" fill="none" stroke="#1E3A8A" stroke-width="2.2" stroke-linecap="round"/>
    <!-- Butterflies -->
    <path d="M72 98 C62 86 76 80 82 94 C88 80 102 86 92 98 Z" fill="#FDE047"/>
    <path d="M276 102 C266 90 280 84 286 98 C292 84 306 90 296 102 Z" fill="#F472B6"/>
  </svg>`;
}

export function ekasaDoingGreatStickerSvg(): string {
  return `
  <svg viewBox="0 0 220 96" width="188" height="82" xmlns="http://www.w3.org/2000/svg">
    <rect x="8" y="8" width="204" height="80" rx="26" fill="#0F766E" stroke="#F6DC88" stroke-width="2.5" transform="rotate(-3 110 48)"/>
    <text x="110" y="39" text-anchor="middle" fill="#F9A8D4" font-family="Georgia,serif" font-size="16" font-weight="700">You are doing</text>
    <text x="110" y="69" text-anchor="middle" fill="#FFFFFF" font-family="Georgia,serif" font-size="25" font-weight="700" letter-spacing="1.5">GREAT!</text>
  </svg>`;
}

export function ekasaApwWhiteMarkSvg(): string {
  return `
  <svg viewBox="0 0 180 56" width="150" height="46" xmlns="http://www.w3.org/2000/svg">
    <path d="M16 40 L30 12 L44 40 M22 31 L38 31" fill="none" stroke="#FFFFFF" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>
    <circle cx="30" cy="24" r="18" fill="none" stroke="#F6DC88" stroke-width="1.6"/>
    <text x="56" y="27" fill="#FFFFFF" font-family="Georgia,serif" font-size="15" font-weight="700" letter-spacing="1">ARCH POINT</text>
    <text x="56" y="42" fill="#F6DC88" font-family="Georgia,serif" font-size="9.5" font-style="italic">Your dream is our mission</text>
  </svg>`;
}
