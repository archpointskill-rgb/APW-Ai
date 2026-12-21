import { APW_LOGO_PRINT_SVG } from '../components/ApwLogo.tsx';
import type {
  DmitEngineInputPayload,
  DmitEngineOutputPayload,
  Member,
} from '../types/ekasa.ts';
import {
  extractDmitReportViewModel,
  formatPct2,
  getSplitLobeBand,
} from './dmitReportData.ts';
import {
  ACQUIRING_CARDS,
  APW_COVER_FOOTER,
  ATD_PAGE_TEXT,
  BRAIN_DOMINANCE_TEXT,
  BRAIN_LOBES_TEXT,
  CAREER_GUIDE_PAGE38_DOMAINS,
  CAREER_GUIDE_PAGE39_DOMAINS,
  DISC_BIRD_SUMMARIES,
  DISC_PAGE5_INTRO,
  INDEX_ENTRIES,
  LEADERSHIP_PAGE_TEXT,
  MAKING_SENSE_TEXT,
  MCKENZIE_TEXT,
  MI_DETAIL_PAGES,
  MI_OVERVIEW_TEXT,
  PAGE1_DISCLAIMER,
  PAGE2_LETTER_PARAGRAPHS,
  PAGE3_INTERPRET_POINTS,
  PAGE3_MESSAGE_TO_PARENTS,
  PAGE_QUOTES,
  PERSONALITY_PROFILES,
  QUOTIENTS_PAGE_TEXT,
  REPORT_SUMMARY_TEXT,
  RIASEC_FOOTER_NOTE,
  RIASEC_INTRO_PARAS,
  RIASEC_TYPES_DETAIL,
  SPLIT_LOBES_META,
  THOUGHT_PROCESS_ITEMS,
  TRC_PAGE_TEXT,
  VAK_TEXT,
} from './dmitExactReportText.ts';
import {
  buildAtdPalmSvg,
  buildBirdIconSvg,
  buildBrainLobesDiagramSvg,
  buildConfidentialStampSvg,
  buildCoverCollageSvg,
  buildDiscWheelSvg,
  buildFingerprintDiagramSvg,
  buildHorizontalBarChartSvg,
  buildMiWheelSvg,
  buildPieChartSvg,
  buildSmallTopicIconSvg,
  buildSplitBrainSvg,
  buildThoughtLightbulbSvg,
  buildTrcStepsSvg,
  buildVerticalBarChartSvg,
} from './dmitExactSvg.ts';

function esc(s: unknown): string {
  return String(s ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function getStarHtml(starsText: string): string {
  const count = (String(starsText || '').match(/\*/g) || []).length;
  const filled = '★'.repeat(count);
  const empty = '☆'.repeat(Math.max(0, 5 - count));
  return `<span class="d45-stars"><span class="d45-star-on">${filled}</span><span class="d45-star-off">${empty}</span></span>`;
}

function getMiStatusColor(pctDec: number): { color: string; status: string } {
  const pct = pctDec * 100;
  if (pct > 13) return { color: '#16A34A', status: 'High Dominant' };
  if (pct >= 11) return { color: '#EA580C', status: 'Dominant' };
  if (pct >= 9) return { color: '#2563EB', status: 'Average Dominant' };
  return { color: '#DC2626', status: 'Less Dominant' };
}

export const DMIT_45_PAGE_CSS = `
.dmit45-root * {
  box-sizing: border-box;
  -webkit-print-color-adjust: exact !important;
  print-color-adjust: exact !important;
}
.dmit45-root {
  font-family: "Segoe UI", Arial, Helvetica, sans-serif;
  color: #1E293B;
  line-height: 1.38;
}
.dmit45-root section.page {
  width: 794px;
  height: 1123px;
  background: #FFFFFF;
  padding: 16px 20px 14px;
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  overflow: hidden;
  page-break-after: always;
  break-after: page;
  position: relative;
}
.dmit45-root section.page:last-child {
  page-break-after: auto;
  break-after: auto;
}
.d45-outer {
  flex: 1;
  border: 1.4px solid #334155;
  display: flex;
  flex-direction: column;
  overflow: hidden;
  background: #FFFFFF;
}
.d45-top-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 6px 12px 4px;
  min-height: 54px;
  background: #FFFFFF;
}
.d45-top-header svg {
  height: 44px;
  width: auto;
  display: block;
}
.d45-quote {
  max-width: 445px;
  text-align: right;
  font-family: Georgia, "Times New Roman", serif;
  font-style: italic;
  font-size: 10.6px;
  line-height: 1.28;
  color: #A21CAF;
  font-weight: 600;
}
.d45-gold-banner {
  background: linear-gradient(90deg, #C9A449 0%, #DBBC6A 50%, #C9A449 100%);
  border-top: 1.2px solid #334155;
  border-bottom: 1.2px solid #334155;
  padding: 5px 14px;
  font-size: 13.5px;
  font-weight: 800;
  letter-spacing: 0.05em;
  text-transform: uppercase;
  color: #1E293B;
}
.d45-body {
  flex: 1;
  padding: 10px 13px;
  overflow: hidden;
  display: flex;
  flex-direction: column;
}
.d45-footer-strip {
  display: grid;
  grid-template-columns: 160px 1fr 48px;
  border-top: 1.2px solid #334155;
  font-size: 10.5px;
  font-weight: 700;
  background: #F8FAFC;
  min-height: 24px;
}
.d45-footer-cell {
  padding: 4px 10px;
  display: flex;
  align-items: center;
  color: #1E293B;
}
.d45-footer-cell + .d45-footer-cell {
  border-left: 1.2px solid #334155;
}
.d45-page-pill {
  background: #1E3A68;
  color: #FFFFFF !important;
  justify-content: center;
  font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
}
.d45-company-foot {
  text-align: center;
  font-size: 10.2px;
  font-weight: 700;
  color: #1E3A68;
  padding-top: 4px;
  letter-spacing: 0.03em;
}
.d45-navy-bar {
  background: #1E3A68;
  color: #FFFFFF;
  padding: 5px 10px;
  font-size: 11.5px;
  font-weight: 700;
  text-transform: uppercase;
  letter-spacing: 0.04em;
}
.d45-gold-subbar {
  background: #DFC67E;
  color: #1E293B;
  padding: 4px 10px;
  font-size: 11px;
  font-weight: 800;
  text-transform: uppercase;
  border-bottom: 1px solid #94A3B8;
}
.d45-mono {
  font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
  font-variant-numeric: tabular-nums;
}
.d45-p {
  font-size: 11.4px;
  line-height: 1.46;
  margin: 0 0 8px;
  text-align: justify;
  color: #1E293B;
}
.d45-p-sm {
  font-size: 10.3px;
  line-height: 1.38;
  margin: 0 0 6px;
  text-align: justify;
  color: #1E293B;
}
.d45-card {
  border: 1px solid #CBD5E1;
  border-radius: 5px;
  background: #FFFFFF;
  overflow: hidden;
}
.d45-tbl {
  width: 100%;
  border-collapse: collapse;
}
.d45-tbl th,
.d45-tbl td {
  border: 1px solid #94A3B8;
  padding: 4px 7px;
  font-size: 10.4px;
  vertical-align: top;
}
.d45-tbl th {
  background: #1E3A68;
  color: #FFFFFF;
  font-weight: 700;
  text-align: left;
}
.d45-ul {
  margin: 3px 0;
  padding-left: 16px;
  font-size: 10.3px;
  line-height: 1.35;
}
.d45-ul li {
  margin-bottom: 2px;
}
.d45-stars {
  letter-spacing: 0.5px;
  white-space: nowrap;
  font-size: 10.5px;
}
.d45-star-on { color: #D97706; }
.d45-star-off { color: #CBD5E1; }

/* Cover Page */
.d45-cover-wrap {
  flex: 1;
  border: 2px solid #C9A449;
  outline: 1px solid #1E3A68;
  outline-offset: -6px;
  padding: 18px 24px 16px;
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  background: #FFFFFF;
}
.d45-cover-top {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
}
.d45-cover-top svg {
  height: 58px;
  width: auto;
}
.d45-cover-title {
  font-family: Georgia, "Times New Roman", serif;
  font-style: italic;
  font-size: 30px;
  font-weight: 700;
  color: #9D174D;
  text-align: center;
  line-height: 1.18;
  margin: 6px 0 8px;
}
.d45-cover-client-strip {
  border: 1.2px solid #C9A449;
  background: #FFFBEB;
  border-radius: 6px;
  padding: 9px 14px;
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  gap: 8px;
  font-size: 10.5px;
}
.d45-cover-foot {
  border-top: 2px solid #1E3A68;
  padding-top: 10px;
  text-align: center;
  color: #1E3A68;
  font-size: 11px;
  line-height: 1.4;
}

/* Index rows */
.d45-index-row {
  display: grid;
  grid-template-columns: 44px 1fr;
  margin-bottom: 3.5px;
  border-radius: 3px;
  overflow: hidden;
  border: 1px solid #1E3A68;
}
.d45-index-pg {
  background: #C9A449;
  color: #1E293B;
  font-weight: 800;
  font-size: 10.5px;
  display: flex;
  align-items: center;
  justify-content: center;
  border-right: 1px solid #1E3A68;
}
.d45-index-title {
  background: #1E3A68;
  color: #FFFFFF;
  font-weight: 700;
  font-size: 10.5px;
  padding: 4px 10px;
  letter-spacing: 0.03em;
}

/* Synopsis Page 4 */
.d45-syn-grid {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 8px;
  margin-top: 6px;
}
.d45-syn-box {
  border: 1.3px solid #1E3A68;
  border-radius: 6px;
  overflow: hidden;
  background: #FFFFFF;
}
.d45-syn-hd {
  background: #1E3A68;
  color: #FFFFFF;
  font-size: 10.2px;
  font-weight: 800;
  text-transform: uppercase;
  padding: 3.5px 9px;
  letter-spacing: 0.04em;
}
.d45-syn-row {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 3px 9px;
  font-size: 10px;
  border-bottom: 1px solid #F1F5F9;
}
.d45-syn-row:last-child { border-bottom: none; }

/* SWOT Matrix */
.d45-swot-wrap {
  display: grid;
  grid-template-columns: 1fr 48px 1fr;
  gap: 8px;
  flex: 1;
  align-items: stretch;
  margin-top: 6px;
}
.d45-swot-col {
  display: flex;
  flex-direction: column;
  gap: 10px;
}
.d45-swot-box {
  flex: 1;
  border: 1.5px solid #1E3A68;
  border-radius: 8px;
  padding: 10px 12px;
  background: #F8FAFC;
  display: flex;
  flex-direction: column;
}
.d45-swot-letter {
  font-family: Georgia, serif;
  font-size: 26px;
  font-weight: 900;
  line-height: 1;
}
.d45-swot-spine {
  background: #1E3A68;
  border-radius: 24px;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: space-evenly;
  padding: 16px 0;
  color: #FACC15;
  font-family: Georgia, serif;
  font-size: 22px;
  font-weight: 900;
}
`;

function wrapFrame(params: {
  pageNumber: number | 'ii';
  bannerTitle: string;
  clientCode: string;
  clientName: string;
  bodyHtml: string;
}): string {
  const { pageNumber, bannerTitle, clientCode, clientName, bodyHtml } = params;
  const quote =
    typeof pageNumber === 'number'
      ? PAGE_QUOTES[pageNumber] || PAGE_QUOTES[1]
      : '“Know thyself — every talent carries a distinct path of excellence.”';

  return `
  <section class="page" data-page="${pageNumber}">
    <div class="d45-outer">
      <div class="d45-top-header">
        <div>${APW_LOGO_PRINT_SVG}</div>
        <div class="d45-quote">${esc(quote)}</div>
      </div>
      <div class="d45-gold-banner">${esc(bannerTitle)}</div>
      <div class="d45-body">${bodyHtml}</div>
      <div class="d45-footer-strip">
        <div class="d45-footer-cell d45-mono">${esc(clientCode)}</div>
        <div class="d45-footer-cell">${esc(clientName)}</div>
        <div class="d45-footer-cell d45-page-pill">${esc(pageNumber)}</div>
      </div>
    </div>
    <div class="d45-company-foot">Arch Point Wellness Pvt Ltd</div>
  </section>`;
}

export function buildExactDmit45PagesHtml(params: {
  dmitReport: DmitEngineOutputPayload;
  dmitInput?: DmitEngineInputPayload;
  member?: Member;
  reportNo: string;
  qrSvg?: string;
  counsellorNotes?: string;
  parentNote?: string;
  remedialPlan?: string[];
  statusLabel?: string;
  approvedBy?: string;
  coverPhotoUrl?: string;
}): string {
  const {
    dmitReport,
    dmitInput,
    member,
    reportNo,
    qrSvg,
    counsellorNotes,
    parentNote,
    remedialPlan,
    statusLabel,
    approvedBy,
    coverPhotoUrl,
  } = params;

  const vm = extractDmitReportViewModel(dmitReport, dmitInput, member, reportNo);
  const clientCode = vm.coverProfile.find((f) => f.row === 1)?.value || reportNo;
  const clientName = vm.coverProfile.find((f) => f.row === 4)?.value || member?.name || 'Client';
  const reportDateText = vm.coverProfile.find((f) => f.row === 13)?.value || '—';
  const counsellorName = vm.counsellorDetails.find((f) => f.row === 16)?.value || '—';
  const centreName =
    vm.counsellorDetails.find((f) => f.row === 17)?.value || 'Arch Point Wellness';

  const primaryProfile = PERSONALITY_PROFILES[vm.personality.primaryBird];
  const secondaryProfile = PERSONALITY_PROFILES[vm.personality.secondaryBird];

  const getMetricVal = (row: number) => vm.toMetric(row);

  // ==================== PAGE 0: COVER ====================
  const page0Cover = `
  <section class="page" data-page="cover">
    <div class="d45-cover-wrap">
      <div class="d45-cover-top">
        <div>${APW_LOGO_PRINT_SVG}</div>
        <div style="display:flex;align-items:flex-start;gap:10px;">
          <div style="text-align:right;font-size:10px;color:#475569;">
            <div style="font-weight:700;color:#1E3A68;">OFFICIAL DMIT ASSESSMENT REPORT</div>
            <div class="d45-mono" style="margin-top:2px;">Report No: ${esc(clientCode)}</div>
            <div>Date: ${esc(reportDateText)}</div>
          </div>
          ${
            qrSvg
              ? `<div style="border:1px solid #CBD5E1;border-radius:4px;padding:3px;width:58px;height:58px;">${qrSvg}</div>`
              : ''
          }
        </div>
      </div>

      <div style="flex:1;display:flex;align-items:center;justify-content:center;padding:4px 0;">
        <div style="width:520px;height:475px;">${buildCoverCollageSvg()}</div>
      </div>

      <div>
        <h1 class="d45-cover-title">Dermatoglyphics Multiple Intelligence Test</h1>
        <div class="d45-cover-client-strip">
          <div><div style="color:#64748B;font-size:9px;text-transform:uppercase;">Client Name</div><div style="font-weight:800;color:#1E293B;">${esc(clientName)}</div></div>
          <div><div style="color:#64748B;font-size:9px;text-transform:uppercase;">Report No</div><div class="d45-mono" style="font-weight:700;">${esc(clientCode)}</div></div>
          <div><div style="color:#64748B;font-size:9px;text-transform:uppercase;">Counsellor</div><div style="font-weight:700;">${esc(counsellorName)}</div></div>
          <div><div style="color:#64748B;font-size:9px;text-transform:uppercase;">Centre</div><div style="font-weight:700;">${esc(centreName)}</div></div>
        </div>
      </div>

      <div class="d45-cover-foot">
        <div style="font-size:14px;font-weight:800;letter-spacing:0.03em;">${esc(APW_COVER_FOOTER.company)}</div>
        <div>${esc(APW_COVER_FOOTER.email)}</div>
        <div>${esc(APW_COVER_FOOTER.address)}</div>
        <div style="font-weight:700;">${esc(APW_COVER_FOOTER.contactLine)}</div>
      </div>
    </div>
  </section>`;

  // ==================== PAGE ii: INDEX ====================
  const pageIndex = wrapFrame({
    pageNumber: 'ii',
    bannerTitle: 'INDEX',
    clientCode,
    clientName,
    bodyHtml: `
      <div style="background:#1E3A68;color:#C9A449;text-align:center;font-weight:800;font-size:14px;letter-spacing:0.1em;padding:5px;margin-bottom:8px;border-radius:3px;">
        DMIT TEST · CONTENTS DIRECTORY
      </div>
      <div style="position:relative;flex:1;">
        ${INDEX_ENTRIES.map(
          (item) => `
          <div class="d45-index-row">
            <div class="d45-index-pg d45-mono">${item.page}</div>
            <div class="d45-index-title">${esc(item.title)}</div>
          </div>`
        ).join('')}
        <div style="position:absolute;right:18px;bottom:34px;pointer-events:none;">
          ${buildConfidentialStampSvg()}
        </div>
      </div>`,
  });

  // ==================== PAGE 1: WELCOME ====================
  const page1 = wrapFrame({
    pageNumber: 1,
    bannerTitle: 'WELCOME',
    clientCode,
    clientName,
    bodyHtml: `
      <div style="display:grid;grid-template-columns:1fr 148px;gap:12px;align-items:start;">
        <div class="d45-card">
          <div class="d45-navy-bar">PERSONAL DETAILS</div>
          <table class="d45-tbl">
            ${vm.coverProfile
              .map(
                (f) => `
              <tr>
                <td style="width:170px;font-weight:700;background:#F8FAFC;color:#1E3A68;">${esc(f.label)}</td>
                <td style="font-weight:600;">${esc(f.value)}</td>
              </tr>`
              )
              .join('')}
          </table>
        </div>

        <div style="display:flex;flex-direction:column;gap:10px;align-items:center;">
          <div style="width:140px;height:165px;border:1.5px solid #1E3A68;border-radius:4px;background:#F8FAFC;display:flex;align-items:center;justify-content:center;overflow:hidden;padding:4px;">
            ${
              coverPhotoUrl
                ? `<img src="${esc(coverPhotoUrl)}" alt="${esc(clientName)}" style="width:100%;height:100%;object-fit:cover;" />`
                : `<div style="text-align:center;color:#64748B;font-size:10px;">
                     <div style="font-size:28px;color:#94A3B8;margin-bottom:4px;">👤</div>
                     CLIENT PHOTO<br/>${esc(clientCode)}
                   </div>`
            }
          </div>
          ${
            statusLabel
              ? `<div style="width:140px;text-align:center;border:1px solid #C9A449;background:#FFFBEB;padding:5px;border-radius:4px;font-size:9.5px;font-weight:700;color:#92400E;">
                   ${esc(statusLabel)}${approvedBy ? `<br/>By ${esc(approvedBy)}` : ''}
                 </div>`
              : ''
          }
        </div>
      </div>

      <div class="d45-card" style="margin-top:10px;">
        <div class="d45-navy-bar">COUNSELOR'S DETAILS</div>
        <table class="d45-tbl">
          ${vm.counsellorDetails
            .map(
              (f) => `
            <tr>
              <td style="width:170px;font-weight:700;background:#F8FAFC;color:#1E3A68;">${esc(f.label)}</td>
              <td style="font-weight:600;">${esc(f.value)}</td>
            </tr>`
            )
            .join('')}
        </table>
      </div>

      <div class="d45-card" style="margin-top:12px;flex:1;background:#FFFDF7;border-color:#C9A449;">
        <div style="background:#C9A449;color:#1E293B;font-weight:800;font-size:11.5px;padding:5px 10px;letter-spacing:0.04em;">
          DISCLAIMER
        </div>
        <div style="padding:10px 12px;">
          <p class="d45-p" style="font-size:10.6px;line-height:1.48;">${esc(PAGE1_DISCLAIMER)}</p>
        </div>
      </div>`,
  });

  // ==================== PAGE 2: BE WHAT YOU WANT TO BE ====================
  const page2 = wrapFrame({
    pageNumber: 2,
    bannerTitle: 'BE WHAT YOU WANT TO BE',
    clientCode,
    clientName,
    bodyHtml: `
      <div style="padding:12px 10px;display:flex;flex-direction:column;justify-content:space-between;flex:1;">
        <div>
          <p style="font-size:14px;font-weight:700;color:#1E3A68;margin:0 0 14px;">Dear ${esc(clientName)},</p>
          ${PAGE2_LETTER_PARAGRAPHS.map(
            (para) => `<p class="d45-p" style="font-size:12.2px;line-height:1.62;margin-bottom:14px;">${esc(para)}</p>`
          ).join('')}
        </div>
        <div style="margin-top:16px;padding-top:14px;border-top:1.5px solid #E2E8F0;">
          <p style="font-size:12.5px;font-weight:800;color:#9D174D;margin:0 0 18px;">ALL THE BEST.</p>
          <p style="font-size:12px;font-weight:700;margin:0 0 4px;">Sincerely Yours,</p>
          <p style="font-size:13px;font-weight:800;color:#1E3A68;margin:0;">Team Arch Point Wellness Pvt Ltd</p>
        </div>
      </div>`,
  });

  // ==================== PAGE 3: HOW TO INTERPRET THIS REPORT ====================
  const page3 = wrapFrame({
    pageNumber: 3,
    bannerTitle: 'HOW TO INTERPRET THIS REPORT',
    clientCode,
    clientName,
    bodyHtml: `
      <div class="d45-card" style="padding:10px 14px;margin-bottom:10px;background:#F8FAFC;">
        <div style="font-weight:800;font-size:12px;color:#1E3A68;margin-bottom:8px;border-bottom:1px solid #CBD5E1;padding-bottom:4px;">
          KEY GUIDELINES FOR READING YOUR ANALYSIS
        </div>
        ${PAGE3_INTERPRET_POINTS.map(
          (pt) => `<p class="d45-p" style="font-size:11px;line-height:1.48;margin-bottom:8px;">${esc(pt)}</p>`
        ).join('')}
      </div>
      <div class="d45-card" style="flex:1;padding:12px 14px;background:#FFFBEB;border-color:#C9A449;">
        <div style="font-weight:800;font-size:12.5px;color:#92400E;margin-bottom:8px;border-bottom:1.5px solid #C9A449;padding-bottom:4px;">
          MESSAGE TO PARENTS &amp; EDUCATORS
        </div>
        ${PAGE3_MESSAGE_TO_PARENTS.map(
          (pt) => `<p class="d45-p" style="font-size:11.3px;line-height:1.52;margin-bottom:10px;">${esc(pt)}</p>`
        ).join('')}
      </div>`,
  });

  // ==================== PAGE 4: SYNOPSIS ====================
  const page4 = wrapFrame({
    pageNumber: 4,
    bannerTitle: 'SYNOPSIS',
    clientCode,
    clientName,
    bodyHtml: `
      <!-- Top Row: Brain Dominance + Personality + Learning Potential + ATD -->
      <div style="display:grid;grid-template-columns:1.25fr 1fr 0.95fr;gap:8px;">
        <div class="d45-syn-box">
          <div class="d45-syn-hd" style="display:flex;justify-content:space-between;">
            <span>LEFT</span><span>${esc(vm.brainDominanceTitle)}</span><span>RIGHT</span>
          </div>
          <div style="padding:7px 9px;">
            <div style="display:flex;height:20px;border-radius:3px;overflow:hidden;border:1px solid #1E3A68;">
              <div style="width:${(vm.brainDominance[0].numericValue * 100).toFixed(2)}%;background:#1D4ED8;color:#FFF;font-size:9.5px;font-weight:800;display:flex;align-items:center;justify-content:center;">${esc(vm.brainDominance[0].pctText)}</div>
              <div style="width:${(vm.brainDominance[1].numericValue * 100).toFixed(2)}%;background:#C9A449;color:#1E293B;font-size:9.5px;font-weight:800;display:flex;align-items:center;justify-content:center;">${esc(vm.brainDominance[1].pctText)}</div>
            </div>
            <div style="display:flex;justify-content:space-between;margin-top:4px;font-size:9.5px;font-weight:700;">
              <span>${esc(vm.brainDominance[0].label)}: ${esc(vm.brainDominance[0].pctText)}</span>
              <span>${esc(vm.brainDominance[1].label)}: ${esc(vm.brainDominance[1].pctText)}</span>
            </div>
          </div>
        </div>

        <div class="d45-syn-box">
          <div class="d45-syn-hd">PERSONALITY PROFILE</div>
          <div style="display:grid;grid-template-columns:1fr 1fr;gap:6px;padding:6px 8px;">
            <div style="background:#EFF6FF;border:1px solid #93C5FD;border-radius:4px;padding:4px 6px;text-align:center;">
              <div style="font-size:8.5px;font-weight:700;color:#1E3A8A;">${esc(vm.personality.primaryLabel)}</div>
              <div style="font-size:12px;font-weight:800;color:#1E293B;">${esc(vm.personality.primaryValue)}</div>
            </div>
            <div style="background:#FEF3C7;border:1px solid #FCD34D;border-radius:4px;padding:4px 6px;text-align:center;">
              <div style="font-size:8.5px;font-weight:700;color:#92400E;">${esc(vm.personality.secondaryLabel)}</div>
              <div style="font-size:12px;font-weight:800;color:#1E293B;">${esc(vm.personality.secondaryValue)}</div>
            </div>
          </div>
        </div>

        <div class="d45-syn-box">
          <div class="d45-syn-hd">TRC &amp; MY ATD</div>
          <div style="display:grid;grid-template-columns:1fr 1fr;gap:6px;padding:6px 8px;text-align:center;">
            <div style="background:#ECFDF5;border:1px solid #6EE7B7;border-radius:4px;padding:4px;">
              <div style="font-size:8.2px;font-weight:700;color:#065F46;">${esc(vm.learningPotential.label)}</div>
              <div class="d45-mono" style="font-size:13.5px;font-weight:800;color:#065F46;">${vm.learningPotential.value}</div>
            </div>
            <div style="background:#FFF1F2;border:1px solid #FDA4AF;border-radius:4px;padding:4px;">
              <div style="font-size:8.2px;font-weight:700;color:#9F1239;">${esc(vm.atd.title)}</div>
              <div class="d45-mono" style="font-size:11.5px;font-weight:800;color:#9F1239;">L:${vm.atd.leftValue}° R:${vm.atd.rightValue}°</div>
            </div>
          </div>
        </div>
      </div>

      <!-- Synopsis 7 Dashboard Cards Grid -->
      <div class="d45-syn-grid" style="flex:1;">
        <div class="d45-syn-box">
          <div class="d45-syn-hd">${esc(vm.multipleIntelligencesTitle)}</div>
          ${vm.multipleIntelligences
            .map(
              (m) => `<div class="d45-syn-row"><span style="font-weight:600;">${esc(m.label)}</span><span class="d45-mono" style="font-weight:800;color:#1E3A68;">${esc(m.pctText)}</span></div>`
            )
            .join('')}
        </div>

        <div style="display:flex;flex-direction:column;gap:8px;">
          <div class="d45-syn-box">
            <div class="d45-syn-hd">${esc(vm.quotientsTitle)}</div>
            ${vm.quotients
              .map(
                (q) => `<div class="d45-syn-row"><span style="font-weight:600;">${esc(q.label)}</span><span class="d45-mono" style="font-weight:800;color:#1E3A68;">${esc(q.pctText)}</span></div>`
              )
              .join('')}
          </div>
          <div class="d45-syn-box">
            <div class="d45-syn-hd">${esc(vm.learningStyleTitle)}</div>
            ${vm.learningStyle
              .map(
                (l) => `<div class="d45-syn-row"><span style="font-weight:600;">${esc(l.label)}</span><span class="d45-mono" style="font-weight:800;color:#0F766E;">${esc(l.pctText)}</span></div>`
              )
              .join('')}
          </div>
        </div>

        <div class="d45-syn-box">
          <div class="d45-syn-hd">${esc(vm.leadershipTitle)}</div>
          ${vm.leadership
            .map(
              (l) => `<div class="d45-syn-row"><span style="font-weight:600;">${esc(l.label)}</span><span class="d45-mono" style="font-weight:800;color:#1E3A68;">${esc(l.pctText)}</span></div>`
            )
            .join('')}
        </div>

        <div class="d45-syn-box">
          <div class="d45-syn-hd">${esc(vm.thinkingProcessTitle)}</div>
          ${vm.thinkingProcess
            .map(
              (t) => `<div class="d45-syn-row"><span style="font-weight:600;">${esc(t.label)}</span><span class="d45-mono" style="font-weight:800;color:#B45309;">${esc(t.pctText)}</span></div>`
            )
            .join('')}
        </div>

        <div class="d45-syn-box">
          <div class="d45-syn-hd">${esc(vm.sensesTitle)} (5 Senses)</div>
          ${vm.senses
            .map(
              (s) => `<div class="d45-syn-row"><span style="font-weight:600;">${esc(s.label)}</span><span class="d45-mono" style="font-weight:800;color:#15803D;">${esc(s.pctText)}</span></div>`
            )
            .join('')}
        </div>

        <div style="display:flex;flex-direction:column;gap:8px;">
          <div class="d45-syn-box">
            <div class="d45-syn-hd">${esc(vm.streamSelectionTitle)}</div>
            ${vm.streamSelection
              .map(
                (s) => `<div class="d45-syn-row"><span style="font-weight:600;">${esc(s.label)}</span><span class="d45-mono" style="font-weight:800;color:#1E3A68;">${esc(s.pctText)}</span></div>`
              )
              .join('')}
          </div>
          <div class="d45-syn-box" style="flex:1;">
            <div class="d45-syn-hd">${esc(vm.acquiringMethodTitle)}</div>
            ${vm.acquiringMethod
              .map(
                (a) => `<div class="d45-syn-row"><span style="font-weight:600;">${esc(a.label)}</span><span class="d45-mono" style="font-weight:800;color:#7C3AED;">${esc(a.pctText)}</span></div>`
              )
              .join('')}
          </div>
        </div>
      </div>`,
  });

  // ==================== PAGE 5: INBORN PERSONALITY AND BEHAVIOUR ====================
  const page5 = wrapFrame({
    pageNumber: 5,
    bannerTitle: 'INBORN PERSONALITY AND BEHAVIOUR',
    clientCode,
    clientName,
    bodyHtml: `
      <div style="display:grid;grid-template-columns:250px 1fr;gap:12px;align-items:center;">
        <div style="text-align:center;">${buildDiscWheelSvg()}</div>
        <div>
          <p class="d45-p" style="font-size:10.6px;line-height:1.45;">${esc(DISC_PAGE5_INTRO)}</p>
          <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-top:8px;">
            <div style="background:#1E3A68;color:#FFFFFF;border-radius:5px;padding:7px 10px;">
              <div style="font-size:9px;color:#FACC15;font-weight:700;text-transform:uppercase;">${esc(vm.personality.primaryLabel)}</div>
              <div style="font-size:14px;font-weight:800;">${esc(vm.personality.primaryValue)} (${esc(primaryProfile.birdName)})</div>
            </div>
            <div style="background:#C9A449;color:#1E293B;border-radius:5px;padding:7px 10px;">
              <div style="font-size:9px;font-weight:700;text-transform:uppercase;">${esc(vm.personality.secondaryLabel)}</div>
              <div style="font-size:14px;font-weight:800;">${esc(vm.personality.secondaryValue)} (${esc(secondaryProfile.birdName)})</div>
            </div>
          </div>
        </div>
      </div>

      <div style="display:flex;flex-direction:column;gap:9px;margin-top:10px;flex:1;justify-content:space-between;">
        ${DISC_BIRD_SUMMARIES.map((b) => {
          const ticked =
            vm.personality.tickMarks.find(
              (t) => t.label.toLowerCase().includes(b.key)
            )?.selected ?? b.key === vm.personality.primaryBird;
          return `
          <div class="d45-card" style="display:grid;grid-template-columns:72px 1fr 48px;align-items:center;border-color:${
            ticked ? '#1E3A68' : '#CBD5E1'
          };background:${ticked ? '#F0F9FF' : '#FFFFFF'};padding:6px 8px;gap:10px;">
            <div>${buildBirdIconSvg(b.key, 64)}</div>
            <div>
              <div style="font-size:11.5px;font-weight:800;color:#1E3A68;margin-bottom:2px;">${esc(b.heading)}</div>
              <div style="font-size:10px;line-height:1.35;color:#1E293B;text-align:justify;">${esc(b.text)}</div>
            </div>
            <div style="display:flex;align-items:center;justify-content:center;">
              <div style="width:32px;height:32px;border:2px solid #1E3A68;border-radius:4px;display:flex;align-items:center;justify-content:center;font-size:20px;font-weight:900;background:${
                ticked ? '#1E3A68' : '#FFFFFF'
              };color:#FFFFFF;">${ticked ? '√' : ''}</div>
            </div>
          </div>`;
        }).join('')}
      </div>`,
  });

  // ==================== PAGES 6 & 7: PERSONALITY AND BEHAVIOUR ====================
  const page6 = wrapFrame({
    pageNumber: 6,
    bannerTitle: 'PERSONALITY AND BEHAVIOUR',
    clientCode,
    clientName,
    bodyHtml: `
      <div style="display:flex;align-items:center;gap:14px;background:#F8FAFC;border:1.5px solid #1E3A68;border-radius:6px;padding:8px 12px;margin-bottom:9px;">
        <div>${buildBirdIconSvg(primaryProfile.key, 60)}</div>
        <div>
          <div style="font-size:18px;font-weight:900;color:#1E3A68;">${esc(primaryProfile.birdName)} — ${esc(primaryProfile.subtitle)}</div>
          <div style="font-size:11px;font-weight:700;color:#9D174D;">Primary Personality: ${esc(vm.personality.primaryValue)} | Secondary: ${esc(vm.personality.secondaryValue)} (${esc(secondaryProfile.birdName)})</div>
        </div>
      </div>

      <div class="d45-card" style="margin-bottom:8px;">
        <div class="d45-navy-bar">TYPICAL ${esc(primaryProfile.birdName)} BEHAVIOUR</div>
        <div style="padding:6px 10px;">
          <ul class="d45-ul">${primaryProfile.typicalBehaviour.map((x) => `<li>${esc(x)}</li>`).join('')}</ul>
        </div>
      </div>

      <div class="d45-card" style="margin-bottom:8px;">
        <div class="d45-navy-bar" style="background:#7F1D1D;">EXTREME ${esc(primaryProfile.birdName)} BEHAVIOUR</div>
        <div style="padding:6px 10px;">
          <ul class="d45-ul">${primaryProfile.extremeBehaviour.map((x) => `<li>${esc(x)}</li>`).join('')}</ul>
        </div>
      </div>

      <div class="d45-card" style="margin-bottom:8px;">
        <div class="d45-navy-bar" style="background:#0F766E;">WHAT ${esc(primaryProfile.birdName)}'s DESIRE</div>
        <div style="padding:7px 10px;"><p class="d45-p-sm" style="margin:0;">${esc(primaryProfile.whatDesire)}</p></div>
      </div>

      <div class="d45-card" style="flex:1;">
        <div class="d45-navy-bar" style="background:#B45309;">WHAT TURNS OFF ${esc(primaryProfile.birdName)}</div>
        <div style="padding:7px 10px;"><p class="d45-p-sm" style="margin:0;">${esc(primaryProfile.whatTurnsOff)}</p></div>
      </div>`,
  });

  const page7 = wrapFrame({
    pageNumber: 7,
    bannerTitle: 'PERSONALITY AND BEHAVIOUR',
    clientCode,
    clientName,
    bodyHtml: `
      <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-bottom:8px;">
        <div class="d45-card">
          <div class="d45-navy-bar" style="background:#15803D;">${esc(primaryProfile.birdName)} LOVE</div>
          <div style="padding:8px 10px;"><p class="d45-p-sm" style="margin:0;">${esc(primaryProfile.love)}</p></div>
        </div>
        <div class="d45-card">
          <div class="d45-navy-bar" style="background:#B91C1C;">${esc(primaryProfile.birdName)} HATE</div>
          <div style="padding:8px 10px;"><p class="d45-p-sm" style="margin:0;">${esc(primaryProfile.hate)}</p></div>
        </div>
        <div class="d45-card">
          <div class="d45-navy-bar">${esc(primaryProfile.birdName)} ARE MOTIVATED BY</div>
          <div style="padding:8px 10px;"><p class="d45-p-sm" style="margin:0;">${esc(primaryProfile.motivatedBy)}</p></div>
        </div>
        <div class="d45-card">
          <div class="d45-navy-bar" style="background:#6D28D9;">${esc(primaryProfile.birdName)} PREFER TO</div>
          <div style="padding:8px 10px;"><p class="d45-p-sm" style="margin:0;">${esc(primaryProfile.preferTo)}</p></div>
        </div>
      </div>

      <div class="d45-card" style="margin-bottom:8px;">
        <div class="d45-navy-bar" style="background:#9A3412;">WHAT TO WATCH OUT FOR</div>
        <div style="padding:6px 10px;">
          <ul class="d45-ul">${primaryProfile.watchOutFor.map((x) => `<li>${esc(x)}</li>`).join('')}</ul>
        </div>
      </div>

      <div class="d45-card" style="flex:1;background:#FFFDF7;border-color:#C9A449;">
        <div class="d45-gold-subbar">SUCCESS TIPS FOR ${esc(primaryProfile.birdName)}</div>
        <div style="padding:7px 10px;">
          <ul class="d45-ul" style="font-size:10.6px;line-height:1.42;">${primaryProfile.successTips.map((x) => `<li>${esc(x)}</li>`).join('')}</ul>
        </div>
      </div>`,
  });

  // ==================== PAGE 8: SWOT ANALYSIS ====================
  const page8 = wrapFrame({
    pageNumber: 8,
    bannerTitle: 'SWOT ANALYSIS',
    clientCode,
    clientName,
    bodyHtml: `
      <div style="display:flex;align-items:center;justify-content:space-between;background:#F8FAFC;border:1px solid #CBD5E1;border-radius:6px;padding:8px 12px;">
        <div>
          <div style="font-size:15px;font-weight:900;color:#1E3A68;">SWOT Analysis — ${esc(primaryProfile.birdName)} (${esc(primaryProfile.discName)})</div>
          <div style="font-size:10.5px;color:#475569;">Strategic overview of innate Strengths, Weaknesses, Opportunities, and potential Threats.</div>
        </div>
        <div>${buildBirdIconSvg(primaryProfile.key, 54)}</div>
      </div>

      <div class="d45-swot-wrap">
        <div class="d45-swot-col">
          <div class="d45-swot-box" style="border-color:#15803D;background:#F0FDF4;">
            <div style="display:flex;justify-content:space-between;align-items:center;border-bottom:1.5px solid #15803D;padding-bottom:6px;margin-bottom:8px;">
              <span style="font-size:14px;font-weight:800;color:#15803D;">STRENGTHS</span>
              <span class="d45-swot-letter" style="color:#15803D;">S</span>
            </div>
            <ul class="d45-ul" style="font-size:11.5px;line-height:1.55;">
              ${primaryProfile.swot.S.map((item) => `<li>${esc(item)}</li>`).join('')}
            </ul>
          </div>

          <div class="d45-swot-box" style="border-color:#B45309;background:#FFFBEB;">
            <div style="display:flex;justify-content:space-between;align-items:center;border-bottom:1.5px solid #B45309;padding-bottom:6px;margin-bottom:8px;">
              <span style="font-size:14px;font-weight:800;color:#B45309;">THREATS</span>
              <span class="d45-swot-letter" style="color:#B45309;">T</span>
            </div>
            <ul class="d45-ul" style="font-size:11.5px;line-height:1.55;">
              ${primaryProfile.swot.T.map((item) => `<li>${esc(item)}</li>`).join('')}
            </ul>
          </div>
        </div>

        <div class="d45-swot-spine">
          ${primaryProfile.letters.map((ch) => `<div>${esc(ch)}</div>`).join('')}
        </div>

        <div class="d45-swot-col">
          <div class="d45-swot-box" style="border-color:#DC2626;background:#FEF2F2;">
            <div style="display:flex;justify-content:space-between;align-items:center;border-bottom:1.5px solid #DC2626;padding-bottom:6px;margin-bottom:8px;">
              <span class="d45-swot-letter" style="color:#DC2626;">W</span>
              <span style="font-size:14px;font-weight:800;color:#DC2626;">WEAKNESSES</span>
            </div>
            <ul class="d45-ul" style="font-size:11.5px;line-height:1.55;">
              ${primaryProfile.swot.W.map((item) => `<li>${esc(item)}</li>`).join('')}
            </ul>
          </div>

          <div class="d45-swot-box" style="border-color:#1D4ED8;background:#EFF6FF;">
            <div style="display:flex;justify-content:space-between;align-items:center;border-bottom:1.5px solid #1D4ED8;padding-bottom:6px;margin-bottom:8px;">
              <span class="d45-swot-letter" style="color:#1D4ED8;">O</span>
              <span style="font-size:14px;font-weight:800;color:#1D4ED8;">OPPORTUNITIES</span>
            </div>
            <ul class="d45-ul" style="font-size:11.5px;line-height:1.55;">
              ${primaryProfile.swot.O.map((item) => `<li>${esc(item)}</li>`).join('')}
            </ul>
          </div>
        </div>
      </div>`,
  });

  // ==================== PAGES 9 & 10: RELATIONSHIP COMPATIBILITY ====================
  const renderRelPair = (
    otherKey: 'eagle' | 'peacock' | 'owl' | 'dove',
    otherTitle: string,
    pair: { summary: string; tip: string }
  ) => `
    <div class="d45-card" style="margin-bottom:10px;">
      <div class="d45-navy-bar" style="display:flex;justify-content:space-between;align-items:center;">
        <span>YOU (${esc(primaryProfile.birdName)}) &amp; ${esc(otherTitle)}</span>
      </div>
      <div style="display:grid;grid-template-columns:64px 1fr;gap:10px;padding:9px 10px;align-items:start;">
        <div>${buildBirdIconSvg(otherKey, 56)}</div>
        <div>
          <p class="d45-p-sm" style="font-size:10.6px;line-height:1.42;margin-bottom:6px;">${esc(pair.summary)}</p>
          <div style="background:#FFFBEB;border-left:3.5px solid #C9A449;padding:6px 9px;border-radius:3px;">
            <div style="font-size:10px;font-weight:800;color:#92400E;margin-bottom:2px;">BETTER RELATIONSHIP TIP</div>
            <p class="d45-p-sm" style="margin:0;font-size:10.3px;">${esc(pair.tip)}</p>
          </div>
        </div>
      </div>
    </div>`;

  const page9 = wrapFrame({
    pageNumber: 9,
    bannerTitle: 'RELATIONSHIP COMPATIBILITY',
    clientCode,
    clientName,
    bodyHtml: `
      <div class="d45-card" style="padding:9px 12px;margin-bottom:12px;background:#F8FAFC;">
        <p class="d45-p" style="font-size:11px;margin-bottom:5px;">
          Human relationships flourish when we recognize not only our own behavioral tendencies, but also how other personality styles perceive speed, detail, harmony, and authority.
        </p>
        <p class="d45-p" style="font-size:11px;margin:0;">
          Below is how your <strong style="color:#1E3A68;">${esc(primaryProfile.birdName)} (${esc(primaryProfile.discName)})</strong> profile naturally interacts with each of the four DISC styles.
        </p>
      </div>
      ${renderRelPair('eagle', 'EAGLE (DOMINANT)', primaryProfile.relationships.eagle)}
      ${renderRelPair('peacock', 'PEACOCK (INFLUENTIAL)', primaryProfile.relationships.peacock)}`,
  });

  const page10 = wrapFrame({
    pageNumber: 10,
    bannerTitle: 'RELATIONSHIP COMPATIBILITY',
    clientCode,
    clientName,
    bodyHtml: `
      ${renderRelPair('owl', 'OWL (COMPLIANT)', primaryProfile.relationships.owl)}
      ${renderRelPair('dove', 'DOVE (STEADY)', primaryProfile.relationships.dove)}
      <div class="d45-card" style="flex:1;background:#F0F9FF;border-color:#1E3A68;">
        <div class="d45-navy-bar">RELATIONSHIP TIP AT WORKPLACE</div>
        <div style="padding:10px 12px;">
          <p class="d45-p" style="font-size:10.7px;line-height:1.45;margin:0;">${esc(primaryProfile.workplaceTip)}</p>
        </div>
      </div>`,
  });

  // ==================== PAGES 11–13: R.I.A.S.E.C. THEORY OF PERSONALITY ====================
  const riasecSubPairs = vm.holland.flatMap((h) => h.subFactors);
  const riasecLeft6 = riasecSubPairs.slice(0, 6);
  const riasecRight6 = riasecSubPairs.slice(6, 12);

  const page11 = wrapFrame({
    pageNumber: 11,
    bannerTitle: 'R.I.A.S.E.C. THEORY OF PERSONALITY',
    clientCode,
    clientName,
    bodyHtml: `
      ${RIASEC_INTRO_PARAS.map(
        (p) => `<p class="d45-p" style="font-size:10.7px;line-height:1.42;margin-bottom:6px;">${esc(p)}</p>`
      ).join('')}

      <div style="display:grid;grid-template-columns:1fr 1fr;gap:10px;margin-top:4px;margin-bottom:8px;">
        <table class="d45-tbl">
          <thead><tr><th>Factor (1–6)</th><th style="width:74px;text-align:right;">Score</th></tr></thead>
          <tbody>
            ${riasecLeft6
              .map(
                (f, idx) =>
                  `<tr><td>${idx + 1}. ${esc(f.label)}</td><td class="d45-mono" style="text-align:right;font-weight:700;">${esc(f.pctText)}</td></tr>`
              )
              .join('')}
          </tbody>
        </table>
        <table class="d45-tbl">
          <thead><tr><th>Factor (7–12)</th><th style="width:74px;text-align:right;">Score</th></tr></thead>
          <tbody>
            ${riasecRight6
              .map(
                (f, idx) =>
                  `<tr><td>${idx + 7}. ${esc(f.label)}</td><td class="d45-mono" style="text-align:right;font-weight:700;">${esc(f.pctText)}</td></tr>`
              )
              .join('')}
          </tbody>
        </table>
      </div>

      <div class="d45-card" style="flex:1;padding:8px 10px;">
        <div style="font-size:11.5px;font-weight:800;color:#1E3A68;margin-bottom:4px;">HOLLAND (RIASEC) VOCATIONAL PROFILE</div>
        ${buildHorizontalBarChartSvg(
          vm.holland.map((h) => h.main),
          { width: 690, rowHeight: 40, multiColor: true, decimals: 2, labelWidth: 165 }
        )}
      </div>`,
  });

  const renderRiasecCards = (types: typeof RIASEC_TYPES_DETAIL) =>
    types
      .map(
        (t) => `
      <div class="d45-card" style="margin-bottom:10px;">
        <div class="d45-navy-bar" style="background:${t.color};display:flex;justify-content:space-between;">
          <span>${esc(t.name)}</span>
          <span style="color:#FDE047;">${esc(t.badge)}</span>
        </div>
        <table class="d45-tbl">
          <thead>
            <tr>
              <th style="width:42%;background:#F1F5F9;color:#1E293B;">CORE TRAITS</th>
              <th style="width:29%;background:#F1F5F9;color:#1E293B;">PERSONALITY</th>
              <th style="width:29%;background:#F1F5F9;color:#1E293B;">WORK ENVIRONMENTS</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td><ul class="d45-ul">${t.traits.map((x) => `<li>${esc(x)}</li>`).join('')}</ul></td>
              <td><ul class="d45-ul">${t.personality.map((x) => `<li>${esc(x)}</li>`).join('')}</ul></td>
              <td><ul class="d45-ul">${t.workEnvironments.map((x) => `<li>${esc(x)}</li>`).join('')}</ul></td>
            </tr>
          </tbody>
        </table>
      </div>`
      )
      .join('');

  const page12 = wrapFrame({
    pageNumber: 12,
    bannerTitle: 'R.I.A.S.E.C. THEORY OF PERSONALITY',
    clientCode,
    clientName,
    bodyHtml: `
      <div style="display:flex;flex-direction:column;justify-content:space-between;flex:1;">
        ${renderRiasecCards(RIASEC_TYPES_DETAIL.slice(0, 3))}
      </div>`,
  });

  const page13 = wrapFrame({
    pageNumber: 13,
    bannerTitle: 'R.I.A.S.E.C. THEORY OF PERSONALITY',
    clientCode,
    clientName,
    bodyHtml: `
      <div style="display:flex;flex-direction:column;justify-content:space-between;flex:1;">
        <div>${renderRiasecCards(RIASEC_TYPES_DETAIL.slice(3, 6))}</div>
        <div class="d45-card" style="padding:9px 12px;background:#FFFBEB;border-color:#C9A449;">
          <p class="d45-p-sm" style="margin:0;font-size:10.5px;line-height:1.45;">${esc(RIASEC_FOOTER_NOTE)}</p>
        </div>
      </div>`,
  });

  // ==================== PAGE 14: BRAIN DOMINANCE ====================
  const page14 = wrapFrame({
    pageNumber: 14,
    bannerTitle: 'BRAIN DOMINANCE',
    clientCode,
    clientName,
    bodyHtml: `
      <p class="d45-p" style="font-size:11px;margin-bottom:6px;">${esc(BRAIN_DOMINANCE_TEXT.intro)}</p>
      <div style="text-align:center;margin:2px 0 8px;">
        ${buildSplitBrainSvg(vm.brainDominance[0].pctText, vm.brainDominance[1].pctText)}
      </div>
      <div style="display:grid;grid-template-columns:1fr 1fr;gap:10px;margin-bottom:8px;">
        <div class="d45-card">
          <div class="d45-navy-bar" style="background:#1D4ED8;">LEFT DOMINANT BRAIN (${esc(vm.brainDominance[0].pctText)})</div>
          <div style="padding:6px 10px;">
            <ul class="d45-ul">${BRAIN_DOMINANCE_TEXT.leftBullets.map((b) => `<li>${esc(b)}</li>`).join('')}</ul>
          </div>
        </div>
        <div class="d45-card">
          <div class="d45-navy-bar" style="background:#E11D48;">RIGHT DOMINANT BRAIN (${esc(vm.brainDominance[1].pctText)})</div>
          <div style="padding:6px 10px;">
            <ul class="d45-ul">${BRAIN_DOMINANCE_TEXT.rightBullets.map((b) => `<li>${esc(b)}</li>`).join('')}</ul>
          </div>
        </div>
      </div>
      <div class="d45-card" style="flex:1;padding:8px 11px;background:#F8FAFC;">
        <p class="d45-p-sm" style="margin-bottom:5px;">${esc(BRAIN_DOMINANCE_TEXT.wholeBrainIntro)}</p>
        <div style="font-weight:800;font-size:10.5px;color:#1E3A68;margin-bottom:4px;">STRATEGIES TO DEVELOP WHOLE BRAIN</div>
        ${BRAIN_DOMINANCE_TEXT.strategies.map((s) => `<p class="d45-p-sm" style="margin-bottom:3px;font-size:9.8px;">${esc(s)}</p>`).join('')}
      </div>`,
  });

  // ==================== PAGE 15: CENTRAL NERVOUS SYSTEM AND BRAIN LOBES ====================
  const page15 = wrapFrame({
    pageNumber: 15,
    bannerTitle: 'CENTRAL NERVOUS SYSTEM AND BRAIN LOBES',
    clientCode,
    clientName,
    bodyHtml: `
      <p class="d45-p-sm" style="font-size:10.3px;margin-bottom:5px;">${esc(BRAIN_LOBES_TEXT.cnsIntro)}</p>
      <p class="d45-p-sm" style="font-size:10.3px;margin-bottom:6px;">${esc(BRAIN_LOBES_TEXT.cortexIntro)}</p>

      <div style="margin:2px 0 8px;">
        ${buildBrainLobesDiagramSvg(
          vm.lobesBreakdown.map((l) => ({
            shortName: l.shortName,
            leftPct: l.left.pctText,
            rightPct: l.right.pctText,
            totalPct: l.total.pctText,
          }))
        )}
      </div>

      <div class="d45-card" style="flex:1;">
        <div class="d45-navy-bar">FUNCTIONS OF EACH BRAIN LOBE</div>
        <div style="display:grid;grid-template-columns:repeat(5,1fr);height:100%;">
          ${BRAIN_LOBES_TEXT.lobeFunctions
            .map(
              (lf, idx) => `
            <div style="border-right:${idx < 4 ? '1px solid #CBD5E1' : 'none'};padding:6px;">
              <div style="background:${lf.color};color:#FFFFFF;font-weight:800;font-size:9.5px;text-align:center;padding:3px 4px;border-radius:3px;margin-bottom:5px;">${esc(lf.name)}</div>
              <ul class="d45-ul" style="padding-left:12px;font-size:9.1px;line-height:1.3;">
                ${lf.items.map((it) => `<li>${esc(it)}</li>`).join('')}
              </ul>
            </div>`
            )
            .join('')}
        </div>
      </div>`,
  });

  // ==================== PAGE 16: SPLIT LOBES READING ====================
  const renderSplitCard = (
    item: (typeof vm.contralateralSplitLobes.leftBrain)[number]
  ) => {
    const band = getSplitLobeBand(item.numericValue, item.pattern);
    return `
      <div class="d45-card" style="padding:7px 9px;border-left:4px solid ${band.bg};">
        <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:3px;">
          <div>
            <div style="font-size:11px;font-weight:800;color:#1E3A68;">${esc(item.intelligence)}</div>
            <div style="font-size:9.5px;font-weight:700;color:#475569;">${esc(item.lobeTitle)}</div>
          </div>
          <div style="display:flex;align-items:center;gap:5px;">
            <span class="d45-mono" style="background:#F1F5F9;border:1px solid #94A3B8;padding:2px 6px;border-radius:3px;font-size:10px;font-weight:800;">${esc(item.pattern)}</span>
            <span class="d45-mono" style="background:${band.bg};color:${band.fg};padding:2px 7px;border-radius:3px;font-size:10.5px;font-weight:800;">${esc(item.pctText)}</span>
          </div>
        </div>
        <div style="font-size:9.4px;line-height:1.32;color:#334155;">${esc(item.desc)}</div>
      </div>`;
  };

  const page16 = wrapFrame({
    pageNumber: 16,
    bannerTitle: 'SPLIT LOBES READING',
    clientCode,
    clientName,
    bodyHtml: `
      <div style="display:grid;grid-template-columns:1fr 1fr;gap:12px;">
        <div>
          <div class="d45-navy-bar" style="background:#1D4ED8;margin-bottom:6px;text-align:center;">LEFT BRAIN (R1 – R5) · ${esc(vm.brainDominance[0].pctText)}</div>
          <div style="display:flex;flex-direction:column;gap:7px;">
            ${vm.contralateralSplitLobes.leftBrain.map(renderSplitCard).join('')}
          </div>
        </div>
        <div>
          <div class="d45-navy-bar" style="background:#E11D48;margin-bottom:6px;text-align:center;">RIGHT BRAIN (L1 – L5) · ${esc(vm.brainDominance[1].pctText)}</div>
          <div style="display:flex;flex-direction:column;gap:7px;">
            ${vm.contralateralSplitLobes.rightBrain.map(renderSplitCard).join('')}
          </div>
        </div>
      </div>

      <div style="display:flex;justify-content:space-between;gap:8px;margin-top:10px;">
        ${[
          { lbl: 'Strong (>= 13%)', bg: '#16A34A', fg: '#FFF' },
          { lbl: 'Good (10% - 12.99%)', bg: '#F97316', fg: '#FFF' },
          { lbl: 'Average (7% - 9.99%)', bg: '#2563EB', fg: '#FFF' },
          { lbl: 'Weak (< 7%)', bg: '#DC2626', fg: '#FFF' },
          { lbl: 'UL Arch (High Plasticity)', bg: '#84CC16', fg: '#1A2E05' },
        ]
          .map(
            (l) =>
              `<div style="flex:1;background:${l.bg};color:${l.fg};text-align:center;font-size:9px;font-weight:800;padding:4px 5px;border-radius:4px;">${esc(l.lbl)}</div>`
          )
          .join('')}
      </div>

      <div class="d45-card" style="margin-top:9px;padding:8px 11px;background:#F8FAFC;flex:1;">
        ${SPLIT_LOBES_META.notes.map((n) => `<p class="d45-p-sm" style="margin-bottom:4px;font-size:9.8px;">${esc(n)}</p>`).join('')}
      </div>`,
  });

  // ==================== PAGE 17: INBORN POTENTIAL - TRC ====================
  const page17 = wrapFrame({
    pageNumber: 17,
    bannerTitle: 'INBORN POTENTIAL - TRC',
    clientCode,
    clientName,
    bodyHtml: `
      <p class="d45-p" style="font-size:11.2px;margin-bottom:8px;">${esc(TRC_PAGE_TEXT.intro)}</p>
      <div style="margin-bottom:8px;">${buildTrcStepsSvg(vm.learningPotential.value)}</div>
      <div style="background:#1E3A68;color:#FFFFFF;border-radius:5px;padding:7px 14px;display:flex;justify-content:space-between;align-items:center;margin-bottom:10px;">
        <span style="font-size:13px;font-weight:800;">${esc(vm.learningPotential.label)} (TOTAL RIDGE COUNT)</span>
        <span class="d45-mono" style="font-size:20px;font-weight:900;color:#FACC15;">Your TRC: ${vm.learningPotential.value}</span>
      </div>
      <table class="d45-tbl" style="flex:1;">
        <thead>
          <tr>
            <th style="width:120px;">LEVEL</th>
            <th style="width:95px;text-align:center;">TRC RANGE</th>
            <th>INTERPRETATION &amp; LEARNING CAPACITY</th>
            <th style="width:65px;text-align:center;">YOU</th>
          </tr>
        </thead>
        <tbody>
          ${TRC_PAGE_TEXT.bands
            .map((b) => {
              const ticked = vm.isTicked(b.row);
              return `
              <tr style="background:${ticked ? '#ECFDF5' : '#FFFFFF'};">
                <td style="font-weight:800;color:#1E3A68;font-size:11.5px;">${esc(b.title)}</td>
                <td class="d45-mono" style="text-align:center;font-weight:700;font-size:11px;">${esc(b.range)}</td>
                <td style="font-size:10.7px;line-height:1.45;">${esc(b.desc)}</td>
                <td style="text-align:center;vertical-align:middle;font-size:20px;font-weight:900;color:#15803D;">${ticked ? '√' : ''}</td>
              </tr>`;
            })
            .join('')}
        </tbody>
      </table>`,
  });

  // ==================== PAGES 18 & 19: YOUR LEARNING SENSITIVITY - ATD ====================
  const renderAtdBandCard = (b: (typeof ATD_PAGE_TEXT.bands)[number]) => {
    const ticked = vm.isTicked(b.row);
    return `
      <div class="d45-card" style="margin-bottom:10px;border-color:${ticked ? '#1E3A68' : '#CBD5E1'};background:${ticked ? '#F0F9FF' : '#FFFFFF'};">
        <div class="d45-navy-bar" style="display:flex;justify-content:space-between;align-items:center;background:${ticked ? '#1E3A68' : '#475569'};">
          <span>${esc(b.degree)} · ${esc(b.title)}</span>
          <span style="background:#FFFFFF;color:${ticked ? '#15803D' : '#64748B'};padding:1px 10px;border-radius:3px;font-size:14px;font-weight:900;">${ticked ? '√ SELECTED' : '—'}</span>
        </div>
        <div style="padding:8px 11px;">
          <p class="d45-p-sm" style="margin-bottom:6px;">${esc(b.summary)}</p>
          <div style="display:grid;grid-template-columns:1fr 1fr;gap:10px;">
            <div>
              <div style="font-size:9.8px;font-weight:800;color:#1E3A68;margin-bottom:2px;">KEY CHARACTERISTICS</div>
              <ul class="d45-ul">${b.characteristics.map((c) => `<li>${esc(c)}</li>`).join('')}</ul>
            </div>
            <div>
              <div style="font-size:9.8px;font-weight:800;color:#92400E;margin-bottom:2px;">RECOMMENDATIONS</div>
              <ul class="d45-ul">${b.recommendations.map((r) => `<li>${esc(r)}</li>`).join('')}</ul>
            </div>
          </div>
        </div>
      </div>`;
  };

  const page18 = wrapFrame({
    pageNumber: 18,
    bannerTitle: 'YOUR LEARNING SENSITIVITY - ATD',
    clientCode,
    clientName,
    bodyHtml: `
      <div style="display:grid;grid-template-columns:216px 1fr;gap:12px;margin-bottom:8px;">
        <div style="text-align:center;">${buildAtdPalmSvg(vm.atd.yourAtdValue)}</div>
        <div>
          <p class="d45-p-sm" style="font-size:10.3px;">${esc(ATD_PAGE_TEXT.intro)}</p>
          <div style="display:grid;grid-template-columns:repeat(3,1fr);gap:6px;margin:6px 0;">
            <div style="border:1px solid #CBD5E1;border-radius:4px;padding:4px;text-align:center;background:#F8FAFC;">
              <div style="font-size:8.5px;color:#475569;font-weight:700;">${esc(vm.atd.leftLabel)} ATD</div>
              <div class="d45-mono" style="font-size:14px;font-weight:800;">${vm.atd.leftValue}°</div>
            </div>
            <div style="border:1px solid #CBD5E1;border-radius:4px;padding:4px;text-align:center;background:#F8FAFC;">
              <div style="font-size:8.5px;color:#475569;font-weight:700;">${esc(vm.atd.rightLabel)} ATD</div>
              <div class="d45-mono" style="font-size:14px;font-weight:800;">${vm.atd.rightValue}°</div>
            </div>
            <div style="border:1.5px solid #1E3A68;border-radius:4px;padding:4px;text-align:center;background:#1E3A68;color:#FFFFFF;">
              <div style="font-size:8.5px;color:#FACC15;font-weight:700;">${esc(vm.atd.yourAtdLabel)}</div>
              <div class="d45-mono" style="font-size:14px;font-weight:800;">${vm.atd.yourAtdValue}°</div>
            </div>
          </div>
          <p class="d45-p-sm" style="font-size:9.6px;margin-bottom:4px;">${esc(ATD_PAGE_TEXT.slowNote)}</p>
          <p class="d45-p-sm" style="font-size:9.6px;margin:0;color:#1E3A68;"><strong>Note:</strong> ${esc(ATD_PAGE_TEXT.olympicNote)}</p>
        </div>
      </div>
      ${renderAtdBandCard(ATD_PAGE_TEXT.bands[0])}
      ${renderAtdBandCard(ATD_PAGE_TEXT.bands[1])}`,
  });

  const page19 = wrapFrame({
    pageNumber: 19,
    bannerTitle: 'YOUR LEARNING SENSITIVITY - ATD',
    clientCode,
    clientName,
    bodyHtml: `
      ${renderAtdBandCard(ATD_PAGE_TEXT.bands[2])}
      ${renderAtdBandCard(ATD_PAGE_TEXT.bands[3])}`,
  });

  // ==================== PAGES 20 & 21: ACQUIRING METHOD ====================
  const renderAcqCard = (card: (typeof ACQUIRING_CARDS)[number]) => {
    const m = getMetricVal(card.engineRow);
    return `
      <div class="d45-card" style="margin-bottom:10px;">
        <div class="d45-navy-bar" style="display:flex;justify-content:space-between;align-items:center;">
          <span>${esc(card.title)} — ${esc(card.subtitle)} (${esc(m.label)})</span>
          <span class="d45-mono" style="background:#C9A449;color:#1E293B;padding:2px 10px;border-radius:3px;font-size:11.5px;font-weight:900;">${esc(m.pctText)}</span>
        </div>
        <div style="display:grid;grid-template-columns:84px 1fr 1fr;gap:10px;padding:8px 10px;align-items:center;">
          <div style="text-align:center;">${buildFingerprintDiagramSvg(card.patternType)}</div>
          <div>
            <div style="font-size:10px;font-weight:800;color:#1E3A68;margin-bottom:3px;border-bottom:1px solid #CBD5E1;">CHARACTERISTICS</div>
            <ul class="d45-ul" style="font-size:9.8px;">${card.characteristics.map((c) => `<li>${esc(c)}</li>`).join('')}</ul>
          </div>
          <div>
            <div style="font-size:10px;font-weight:800;color:#0F766E;margin-bottom:3px;border-bottom:1px solid #CBD5E1;">PROPOSED GUIDING METHODS</div>
            <ul class="d45-ul" style="font-size:9.8px;">${card.guidingMethods.map((g) => `<li>${esc(g)}</li>`).join('')}</ul>
          </div>
        </div>
      </div>`;
  };

  const page20 = wrapFrame({
    pageNumber: 20,
    bannerTitle: 'LEARNING COMMUNICATION & ACQUIRING METHOD',
    clientCode,
    clientName,
    bodyHtml: `
      <div style="display:flex;flex-direction:column;justify-content:space-between;flex:1;">
        ${ACQUIRING_CARDS.filter((c) => c.pageGroup === 1).map(renderAcqCard).join('')}
      </div>`,
  });

  const page21 = wrapFrame({
    pageNumber: 21,
    bannerTitle: 'LEARNING COMMUNICATION & ACQUIRING METHOD',
    clientCode,
    clientName,
    bodyHtml: `
      ${ACQUIRING_CARDS.filter((c) => c.pageGroup === 2).map(renderAcqCard).join('')}
      <div class="d45-card" style="flex:1;padding:10px 12px;background:#F8FAFC;">
        <div style="font-size:11.5px;font-weight:800;color:#1E3A68;margin-bottom:6px;">ACQUIRING PROFILE SUMMARY (${esc(vm.acquiringMethodTitle)})</div>
        ${buildHorizontalBarChartSvg(vm.acquiringMethod, { width: 690, rowHeight: 34, multiColor: true, decimals: 2, maxDomain: 1 })}
      </div>`,
  });

  // ==================== PAGES 22 & 23: PREFERRED LEARNING STYLE ====================
  const renderVakCard = (mod: (typeof VAK_TEXT.modalities)[number]) => {
    const m = getMetricVal(mod.engineRow);
    return `
      <div class="d45-card" style="margin-bottom:10px;border-top:4px solid ${mod.color};">
        <div style="display:flex;justify-content:space-between;align-items:center;padding:8px 12px;background:#F8FAFC;border-bottom:1px solid #CBD5E1;">
          <div style="display:flex;align-items:center;gap:10px;">
            <div>${buildSmallTopicIconSvg(mod.key, mod.color)}</div>
            <div>
              <div style="font-size:15px;font-weight:900;color:${mod.color};">${esc(mod.title.toUpperCase())} LEARNER (${esc(m.label)})</div>
              <div style="font-size:10px;color:#475569;">Neil Fleming VAK Modality Preference</div>
            </div>
          </div>
          <div class="d45-mono" style="background:${mod.color};color:#FFFFFF;font-size:15px;font-weight:900;padding:5px 12px;border-radius:5px;">${esc(m.pctText)}</div>
        </div>
        <div style="padding:8px 12px;">
          <p class="d45-p-sm" style="margin-bottom:6px;">${esc(mod.description)}</p>
          <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-bottom:6px;">
            <div style="background:#ECFDF5;border:1px solid #6EE7B7;border-radius:4px;padding:5px 8px;">
              <div style="font-size:9.2px;font-weight:800;color:#065F46;">BEST TEST TYPE</div>
              <div style="font-size:9.8px;color:#1E293B;">${esc(mod.bestTest)}</div>
            </div>
            <div style="background:#FEF2F2;border:1px solid #FCA5A5;border-radius:4px;padding:5px 8px;">
              <div style="font-size:9.2px;font-weight:800;color:#991B1B;">WORST TEST TYPE</div>
              <div style="font-size:9.8px;color:#1E293B;">${esc(mod.worstTest)}</div>
            </div>
          </div>
          <div style="font-size:9.8px;font-weight:800;color:#1E3A68;margin-bottom:2px;">RECOMMENDED STUDY TIPS</div>
          <ul class="d45-ul" style="columns:2;column-gap:16px;">${mod.studyTips.map((t) => `<li>${esc(t)}</li>`).join('')}</ul>
        </div>
      </div>`;
  };

  const page22 = wrapFrame({
    pageNumber: 22,
    bannerTitle: 'PREFERRED LEARNING STYLE',
    clientCode,
    clientName,
    bodyHtml: `
      <div class="d45-card" style="padding:10px 12px;margin-bottom:12px;background:#F8FAFC;">
        <p class="d45-p" style="font-size:11px;margin-bottom:6px;">${esc(VAK_TEXT.intro1)}</p>
        <p class="d45-p" style="font-size:11px;margin:0;">${esc(VAK_TEXT.intro2)}</p>
      </div>
      ${renderVakCard(VAK_TEXT.modalities[0])}`,
  });

  const page23 = wrapFrame({
    pageNumber: 23,
    bannerTitle: 'PREFERRED LEARNING STYLE',
    clientCode,
    clientName,
    bodyHtml: `
      ${renderVakCard(VAK_TEXT.modalities[1])}
      ${renderVakCard(VAK_TEXT.modalities[2])}`,
  });

  // ==================== PAGE 24: MULTIPLE QUOTIENTS ====================
  const page24 = wrapFrame({
    pageNumber: 24,
    bannerTitle: 'MULTIPLE QUOTIENTS',
    clientCode,
    clientName,
    bodyHtml: `
      <p class="d45-p" style="font-size:11.2px;margin-bottom:12px;">${esc(QUOTIENTS_PAGE_TEXT.intro)}</p>
      <div style="display:flex;flex-direction:column;gap:12px;flex:1;">
        ${QUOTIENTS_PAGE_TEXT.items
          .map((q) => {
            const m = getMetricVal(q.engineRow);
            return `
            <div class="d45-card" style="border-left:6px solid ${q.color};padding:11px 14px;display:grid;grid-template-columns:56px 1fr;gap:12px;align-items:center;">
              <div>${buildSmallTopicIconSvg(q.key, q.color)}</div>
              <div>
                <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:5px;">
                  <span style="font-size:14px;font-weight:900;color:${q.color};">${esc(q.title)} (${esc(m.label)})</span>
                  <span class="d45-mono" style="background:${q.color};color:#FFFFFF;font-size:13.5px;font-weight:900;padding:3px 12px;border-radius:4px;">${esc(m.pctText)}</span>
                </div>
                <p class="d45-p-sm" style="margin:0;font-size:10.6px;line-height:1.45;">${esc(q.desc)}</p>
              </div>
            </div>`;
          })
          .join('')}
      </div>`,
  });

  // ==================== PAGE 25: MULTIPLE INTELLIGENCE ====================
  const page25 = wrapFrame({
    pageNumber: 25,
    bannerTitle: 'MULTIPLE INTELLIGENCE',
    clientCode,
    clientName,
    bodyHtml: `
      <p class="d45-p-sm" style="font-size:10.6px;margin-bottom:5px;">${esc(MI_OVERVIEW_TEXT.intro1)}</p>
      <p class="d45-p-sm" style="font-size:10.6px;margin-bottom:8px;">${esc(MI_OVERVIEW_TEXT.intro2)}</p>

      <div style="display:grid;grid-template-columns:220px 1fr;gap:12px;align-items:center;margin-bottom:8px;">
        <div style="text-align:center;">${buildMiWheelSvg(vm.multipleIntelligencesChart)}</div>
        <div>
          <table class="d45-tbl" style="margin-bottom:7px;">
            <thead><tr><th>Percentage</th><th>Status</th><th>Color Code</th></tr></thead>
            <tbody>
              ${MI_OVERVIEW_TEXT.statusRows
                .map(
                  (r) => `
                <tr>
                  <td class="d45-mono" style="font-weight:700;">${esc(r.pct)}</td>
                  <td style="font-weight:700;color:${r.color};">${esc(r.status)}</td>
                  <td><span style="display:inline-block;width:44px;height:12px;border-radius:2px;background:${r.color};"></span></td>
                </tr>`
                )
                .join('')}
            </tbody>
          </table>
          <p class="d45-p-sm" style="font-size:9.8px;margin-bottom:4px;"><strong>Note:</strong> ${esc(MI_OVERVIEW_TEXT.archNote)}</p>
          <p class="d45-p-sm" style="font-size:9.8px;margin:0;">${esc(MI_OVERVIEW_TEXT.worldNote)}</p>
        </div>
      </div>

      <div class="d45-card" style="padding:8px 10px;flex:1;">
        <div style="font-size:11px;font-weight:800;color:#1E3A68;margin-bottom:4px;">HOWARD GARDNER'S 8 MULTIPLE INTELLIGENCES COMPARISON</div>
        ${buildVerticalBarChartSvg(
          vm.multipleIntelligencesChart.map((m) => ({
            label: m.label.slice(0, 10),
            numericValue: m.numericValue,
            pctText: m.pctText,
            color: getMiStatusColor(m.numericValue).color,
          })),
          { width: 690, height: 225, decimals: 2 }
        )}
        <p class="d45-p-sm" style="margin:6px 0 0;font-size:9.8px;color:#334155;">${esc(MI_OVERVIEW_TEXT.barNote)}</p>
      </div>`,
  });

  // ==================== PAGES 26–33: 8 INDIVIDUAL MI DETAIL PAGES ====================
  const miDetailPagesHtml = MI_DETAIL_PAGES.map((spec) => {
    const rankNum = Number(vm.getRow(spec.rankRow).value) || 0;
    const mainMetric = getMetricVal(spec.pctRow);
    const statusInfo = getMiStatusColor(mainMetric.numericValue);

    const subChartHtml =
      spec.subBars.length > 0
        ? `
        <div style="display:grid;grid-template-columns:1.15fr 1fr;gap:10px;align-items:center;margin-bottom:8px;">
          <div class="d45-card" style="padding:6px;">
            ${buildVerticalBarChartSvg(
              spec.subBars.map((sb) => {
                const subM = getMetricVal(sb.row);
                return {
                  label: `${sb.num}`,
                  numericValue: subM.numericValue,
                  pctText: subM.pctText,
                  color: spec.color,
                };
              }),
              { width: 340, height: 145, maxDomain: 1, decimals: 2 }
            )}
          </div>
          <div class="d45-card" style="padding:8px 10px;background:#F8FAFC;">
            <div style="font-size:10px;font-weight:800;color:#1E3A68;margin-bottom:5px;border-bottom:1px solid #CBD5E1;padding-bottom:3px;">SUB-INTELLIGENCE FACTORS</div>
            ${spec.subBars
              .map((sb) => {
                const subM = getMetricVal(sb.row);
                return `<div style="display:flex;justify-content:space-between;font-size:10px;padding:3px 0;border-bottom:1px dashed #CBD5E1;">
                  <span style="font-weight:600;">${esc(sb.legend)} (${esc(subM.label)})</span>
                  <span class="d45-mono" style="font-weight:800;color:${spec.color};">${esc(subM.pctText)}</span>
                </div>`;
              })
              .join('')}
          </div>
        </div>`
        : `
        <div class="d45-card" style="padding:10px 12px;margin-bottom:8px;background:#F8FAFC;display:flex;justify-content:space-between;align-items:center;">
          <div>
            <div style="font-size:11px;font-weight:800;color:#1E3A68;">OVERALL ${esc(spec.title)} STANDING</div>
            <div style="font-size:10px;color:#475569;">Status Band: <strong style="color:${statusInfo.color};">${esc(statusInfo.status)}</strong></div>
          </div>
          <div class="d45-mono" style="font-size:18px;font-weight:900;color:${spec.color};">${esc(mainMetric.pctText)} (Rank #${rankNum})</div>
        </div>`;

    return wrapFrame({
      pageNumber: spec.pageNumber,
      bannerTitle: spec.title,
      clientCode,
      clientName,
      bodyHtml: `
        <div style="display:flex;justify-content:space-between;align-items:center;background:#F8FAFC;border:1.4px solid ${spec.color};border-radius:6px;padding:7px 12px;margin-bottom:8px;">
          <div style="display:flex;align-items:center;gap:10px;">
            <div>${buildSmallTopicIconSvg(spec.key, spec.color)}</div>
            <div>
              <div style="font-size:15px;font-weight:900;color:${spec.color};">${esc(spec.title)}</div>
              <div style="font-size:10.5px;font-weight:700;color:#475569;">${esc(spec.subtitle)}</div>
            </div>
          </div>
          <div style="display:flex;gap:8px;">
            <div style="background:#1E3A68;color:#FFFFFF;padding:4px 10px;border-radius:4px;text-align:center;">
              <div style="font-size:8px;color:#FACC15;font-weight:700;">RANK</div>
              <div class="d45-mono" style="font-size:14px;font-weight:900;">#${rankNum}</div>
            </div>
            <div style="background:${spec.color};color:#FFFFFF;padding:4px 10px;border-radius:4px;text-align:center;">
              <div style="font-size:8px;font-weight:700;">${esc(mainMetric.label.toUpperCase())}</div>
              <div class="d45-mono" style="font-size:14px;font-weight:900;">${esc(mainMetric.pctText)}</div>
            </div>
          </div>
        </div>

        <p class="d45-p-sm" style="font-size:10.3px;line-height:1.4;margin-bottom:8px;">${esc(spec.intro)}</p>
        ${subChartHtml}

        <div class="d45-card" style="margin-bottom:7px;">
          <div class="d45-navy-bar" style="background:${spec.color};">CHARACTERISTICS &amp; TRAITS</div>
          <div style="padding:5px 10px;">
            <ul class="d45-ul" style="columns:2;column-gap:16px;font-size:9.8px;">${spec.traits.map((t) => `<li>${esc(t)}</li>`).join('')}</ul>
          </div>
        </div>

        <div style="display:grid;grid-template-columns:1.25fr 1fr;gap:8px;margin-bottom:7px;">
          <div class="d45-card" style="padding:7px 10px;">
            <div style="font-size:10px;font-weight:800;color:#1E3A68;margin-bottom:3px;">POSSIBLE CAREER INTERESTS</div>
            <p class="d45-p-sm" style="margin:0;font-size:9.6px;line-height:1.35;">${esc(spec.careers)}</p>
          </div>
          <div class="d45-card" style="padding:7px 10px;background:#FFFDF7;">
            <div style="font-size:10px;font-weight:800;color:#92400E;margin-bottom:3px;">SUCCESSFUL PERSONALITIES</div>
            <p class="d45-p-sm" style="margin:0;font-size:9.8px;line-height:1.4;font-weight:600;">${esc(spec.personalities)}</p>
          </div>
        </div>

        <div class="d45-card" style="flex:1;background:#F8FAFC;padding:7px 10px;">
          <div style="font-size:10px;font-weight:800;color:#0F766E;margin-bottom:3px;">REMEDIES &amp; DEVELOPMENT ACTIVITIES</div>
          <p class="d45-p-sm" style="margin:0;font-size:9.5px;line-height:1.36;">${esc(spec.remedies)}</p>
        </div>`,
    });
  }).join('');

  // ==================== PAGE 34: MCKENZIE'S THEORY ====================
  const mckColors = ['#1D4ED8', '#0F766E', '#9333EA'];
  const mckDescs = [MCKENZIE_TEXT.analytical, MCKENZIE_TEXT.interactive, MCKENZIE_TEXT.introspective];

  const page34 = wrapFrame({
    pageNumber: 34,
    bannerTitle: "MCKENZIE'S THEORY",
    clientCode,
    clientName,
    bodyHtml: `
      <p class="d45-p" style="font-size:11.4px;margin-bottom:12px;">${esc(MCKENZIE_TEXT.intro)}</p>
      <div style="display:grid;grid-template-columns:230px 1fr;gap:16px;align-items:center;margin-bottom:14px;background:#F8FAFC;border:1px solid #CBD5E1;border-radius:6px;padding:12px;">
        <div style="text-align:center;">
          ${buildPieChartSvg(
            vm.mckenzie.map((m, i) => ({
              label: m.label,
              value: m.numericValue,
              color: mckColors[i],
            })),
            190
          )}
        </div>
        <div style="display:flex;flex-direction:column;gap:8px;">
          ${vm.mckenzie
            .map(
              (m, i) => `
            <div style="display:flex;justify-content:space-between;align-items:center;border-left:5px solid ${mckColors[i]};background:#FFFFFF;padding:8px 12px;border-radius:4px;border-top:1px solid #E2E8F0;border-right:1px solid #E2E8F0;border-bottom:1px solid #E2E8F0;">
              <span style="font-size:13px;font-weight:800;color:#1E293B;">${esc(m.label)}</span>
              <span class="d45-mono" style="font-size:15px;font-weight:900;color:${mckColors[i]};">${esc(m.pctText)}</span>
            </div>`
            )
            .join('')}
        </div>
      </div>

      <div style="display:flex;flex-direction:column;gap:12px;flex:1;">
        ${vm.mckenzie
          .map(
            (m, i) => `
          <div class="d45-card" style="border-left:6px solid ${mckColors[i]};padding:11px 14px;">
            <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:5px;">
              <span style="font-size:14px;font-weight:900;color:${mckColors[i]};">${esc(m.label.toUpperCase())} DOMAIN</span>
              <span class="d45-mono" style="background:${mckColors[i]};color:#FFFFFF;padding:3px 10px;border-radius:4px;font-weight:800;font-size:12px;">${esc(m.pctText)}</span>
            </div>
            <p class="d45-p" style="margin:0;font-size:11.2px;">${esc(mckDescs[i])}</p>
          </div>`
          )
          .join('')}
      </div>`,
  });

  // ==================== PAGE 35: EXTRA CURRICULAR ACTIVITIES ====================
  const page35 = wrapFrame({
    pageNumber: 35,
    bannerTitle: 'EXTRA CURRICULAR ACTIVITIES',
    clientCode,
    clientName,
    bodyHtml: `
      <p class="d45-p-sm" style="font-size:10.5px;margin-bottom:8px;">
        Comparative suitability percentages across 22 co-curricular hobbies, creative pursuits, mind games, and outdoor sports derived directly from your innate Multiple Intelligence distribution.
      </p>
      <div class="d45-card" style="padding:10px 12px;flex:1;">
        <div class="d45-navy-bar" style="margin-bottom:8px;">HOBBIES &amp; SPORTS AFFINITY SPECTRUM</div>
        ${buildHorizontalBarChartSvg(vm.hobbiesSports, {
          width: 695,
          rowHeight: 34,
          multiColor: true,
          decimals: 2,
          labelWidth: 190,
        })}
      </div>`,
  });

  // ==================== PAGE 36: STREAM SELECTION ====================
  const sortedStreams = [...vm.streamSelection].sort(
    (a, b) => b.numericValue - a.numericValue
  );
  const streamColors: Record<string, string> = {
    science: '#1D4ED8',
    art: '#9333EA',
    commerce: '#15803D',
  };
  const streamDetails: Record<string, string> = {
    science: 'Physics, Chemistry, Mathematics, Biology, Engineering, Medicine, Data & Research tracks.',
    commerce: 'Accountancy, Economics, Business Studies, Finance, CA, Management & Entrepreneurship.',
    art: 'Humanities, Literature, Psychology, Design, Media, Law, Social Sciences & Civil Services.',
  };

  const page36 = wrapFrame({
    pageNumber: 36,
    bannerTitle: 'STREAM SELECTION',
    clientCode,
    clientName,
    bodyHtml: `
      <p class="d45-p" style="font-size:11.5px;margin-bottom:14px;">
        Academic stream aptitude balances your analytical, communicative, spatial, and introspective strengths to indicate where learning effort yields highest confidence and academic resonance.
      </p>
      <div style="display:grid;grid-template-columns:240px 1fr;gap:16px;align-items:center;background:#F8FAFC;border:1px solid #CBD5E1;border-radius:6px;padding:16px;margin-bottom:16px;">
        <div style="text-align:center;">
          ${buildPieChartSvg(
            vm.streamSelection.map((s) => ({
              label: s.label,
              value: s.numericValue,
              color: streamColors[s.label.toLowerCase()] || '#1E3A68',
            })),
            205
          )}
        </div>
        <div style="display:flex;flex-direction:column;gap:10px;">
          ${vm.streamSelection
            .map((s) => {
              const col = streamColors[s.label.toLowerCase()] || '#1E3A68';
              const isTop = sortedStreams[0]?.row === s.row;
              return `
              <div style="border:1.5px solid ${col};border-radius:6px;padding:10px 14px;background:#FFFFFF;display:flex;justify-content:space-between;align-items:center;">
                <div>
                  <div style="font-size:15px;font-weight:900;color:${col};">${esc(s.label)} ${isTop ? '★ PRIMARY MATCH' : ''}</div>
                  <div style="font-size:10px;color:#475569;">${esc(streamDetails[s.label.toLowerCase()] || '')}</div>
                </div>
                <div class="d45-mono" style="font-size:18px;font-weight:900;color:${col};margin-left:10px;">${esc(s.pctText)}</div>
              </div>`;
            })
            .join('')}
        </div>
      </div>

      <table class="d45-tbl" style="margin-bottom:14px;">
        <thead>
          <tr>
            ${vm.streamSelection
              .map((s) => `<th style="text-align:center;font-size:12px;">${esc(s.label.toUpperCase())}</th>`)
              .join('')}
          </tr>
        </thead>
        <tbody>
          <tr>
            ${vm.streamSelection
              .map(
                (s) =>
                  `<td class="d45-mono" style="text-align:center;font-size:18px;font-weight:900;padding:14px;color:#1E3A68;">${esc(s.pctText)}</td>`
              )
              .join('')}
          </tr>
        </tbody>
      </table>

      <div class="d45-card" style="padding:12px;background:#FFFBEB;border-color:#C9A449;flex:1;">
        <div style="font-size:11.5px;font-weight:800;color:#92400E;margin-bottom:4px;">SUBJECTS COMFORT SPECTRUM (${vm.subjects.length} SUBJECTS)</div>
        <div style="display:grid;grid-template-columns:repeat(3,1fr);gap:4px 12px;font-size:9.8px;">
          ${vm.subjects
            .map(
              (sub) =>
                `<div style="display:flex;justify-content:space-between;border-bottom:1px solid #FDE68A;padding:2px 0;">
                  <span style="font-weight:600;">${esc(sub.label)}</span>
                  <span class="d45-mono" style="font-weight:800;color:#92400E;">${esc(sub.pctText)}</span>
                </div>`
            )
            .join('')}
        </div>
      </div>`,
  });

  // ==================== PAGE 37: CAREER DOMAIN BY MULTIPLE INTELLIGENCE ====================
  const page37 = wrapFrame({
    pageNumber: 37,
    bannerTitle: 'CAREER DOMAIN BY MULTIPLE INTELLIGENCE',
    clientCode,
    clientName,
    bodyHtml: `
      <p class="d45-p-sm" style="font-size:10.5px;margin-bottom:8px;">
        Cross-domain compatibility percentages showing how strongly your Multiple Intelligence fingerprint aligns with major career and industry clusters.
      </p>
      <div class="d45-card" style="padding:10px 12px;flex:1;">
        <div class="d45-navy-bar" style="margin-bottom:8px;">${esc(vm.careerDomainsTitle.toUpperCase())} ALIGNMENT</div>
        ${buildHorizontalBarChartSvg(vm.careerDomains, {
          width: 695,
          rowHeight: 35,
          multiColor: true,
          decimals: 2,
          labelWidth: 210,
        })}
      </div>`,
  });

  // ==================== PAGES 38 & 39: CAREER GUIDE (AS PER MULTIPLE INTELLIGENCE) ====================
  const renderCareerGuideTable = (domains: typeof CAREER_GUIDE_PAGE38_DOMAINS) => `
    <table class="d45-tbl" style="flex:1;">
      <thead>
        <tr>
          <th style="width:155px;">CAREER DOMAIN</th>
          <th style="width:165px;">RELEVANT INTELLIGENCES</th>
          <th>CAREER OPTIONS (A)</th>
          <th>CAREER OPTIONS (B)</th>
        </tr>
      </thead>
      <tbody>
        ${domains
          .map((dom) => {
            const intHtml = dom.intelligenceRows
              .map((ir) => {
                const m = getMetricVal(ir.pctRow);
                return `<div style="display:flex;justify-content:space-between;font-size:9px;line-height:1.25;">
                  <span>${esc(ir.label)}</span>
                  <span class="d45-mono" style="font-weight:700;">${esc(m.pctText)}</span>
                </div>`;
              })
              .join('');

            const renderStarCol = (rows: number[]) =>
              rows
                .map((rNum) => {
                  const rowObj = vm.getRow(rNum);
                  return `<div style="display:flex;justify-content:space-between;align-items:center;gap:4px;font-size:9.1px;line-height:1.28;border-bottom:1px dotted #E2E8F0;padding:1px 0;">
                    <span style="font-weight:600;color:#1E293B;">${esc(rowObj.label)}</span>
                    ${getStarHtml(String(rowObj.value))}
                  </div>`;
                })
                .join('');

            return `
              <tr>
                <td style="font-weight:800;font-size:9.5px;color:#1E3A68;background:#F8FAFC;">${esc(dom.domain)}</td>
                <td>${intHtml}</td>
                <td>${renderStarCol(dom.leftCareerRows)}</td>
                <td>${renderStarCol(dom.rightCareerRows)}</td>
              </tr>`;
          })
          .join('')}
      </tbody>
    </table>`;

  const page38 = wrapFrame({
    pageNumber: 38,
    bannerTitle: 'CAREER GUIDE (AS PER MULTIPLE INTELLIGENCE)',
    clientCode,
    clientName,
    bodyHtml: renderCareerGuideTable(CAREER_GUIDE_PAGE38_DOMAINS),
  });

  const page39 = wrapFrame({
    pageNumber: 39,
    bannerTitle: 'CAREER GUIDE (AS PER MULTIPLE INTELLIGENCE)',
    clientCode,
    clientName,
    bodyHtml: renderCareerGuideTable(CAREER_GUIDE_PAGE39_DOMAINS),
  });

  // ==================== PAGE 40: LEADERSHIP STYLE ====================
  const objLead = getMetricVal(54);
  const conLead = getMetricVal(55);
  const tskLead = getMetricVal(56);
  const relLead = getMetricVal(57);

  const page40 = wrapFrame({
    pageNumber: 40,
    bannerTitle: 'LEADERSHIP STYLE',
    clientCode,
    clientName,
    bodyHtml: `
      <div style="display:grid;grid-template-columns:1fr 1fr;gap:12px;flex:1;">
        <div class="d45-card" style="display:flex;flex-direction:column;">
          <div class="d45-navy-bar" style="background:#1D4ED8;display:flex;justify-content:space-between;align-items:center;">
            <span>${esc(LEADERSHIP_PAGE_TEXT.objectDriven.title)} · ${esc(LEADERSHIP_PAGE_TEXT.objectDriven.sub)}</span>
            <span class="d45-mono" style="background:#FFF;color:#1D4ED8;padding:1px 8px;border-radius:3px;">${esc(objLead.pctText)}</span>
          </div>
          <div style="padding:9px 11px;flex:1;">
            <ul class="d45-ul" style="font-size:10.4px;line-height:1.42;">${LEADERSHIP_PAGE_TEXT.objectDriven.bullets.map((b) => `<li>${esc(b)}</li>`).join('')}</ul>
            <div style="background:#EFF6FF;border-left:3px solid #1D4ED8;padding:6px 8px;margin-top:8px;">
              <div style="font-size:9.5px;font-weight:800;color:#1D4ED8;">GUIDING TIPS</div>
              <ul class="d45-ul" style="font-size:9.8px;">${LEADERSHIP_PAGE_TEXT.objectDriven.tips.map((t) => `<li>${esc(t)}</li>`).join('')}</ul>
            </div>
          </div>
        </div>

        <div class="d45-card" style="display:flex;flex-direction:column;">
          <div class="d45-navy-bar" style="background:#7C3AED;display:flex;justify-content:space-between;align-items:center;">
            <span>${esc(LEADERSHIP_PAGE_TEXT.conceptDriven.title)} · ${esc(LEADERSHIP_PAGE_TEXT.conceptDriven.sub)}</span>
            <span class="d45-mono" style="background:#FFF;color:#7C3AED;padding:1px 8px;border-radius:3px;">${esc(conLead.pctText)}</span>
          </div>
          <div style="padding:9px 11px;flex:1;">
            <ul class="d45-ul" style="font-size:10.4px;line-height:1.42;">${LEADERSHIP_PAGE_TEXT.conceptDriven.bullets.map((b) => `<li>${esc(b)}</li>`).join('')}</ul>
            <div style="background:#F5F3FF;border-left:3px solid #7C3AED;padding:6px 8px;margin-top:8px;">
              <div style="font-size:9.5px;font-weight:800;color:#7C3AED;">GUIDING TIPS</div>
              <ul class="d45-ul" style="font-size:9.8px;">${LEADERSHIP_PAGE_TEXT.conceptDriven.tips.map((t) => `<li>${esc(t)}</li>`).join('')}</ul>
            </div>
          </div>
        </div>

        <div class="d45-card">
          <div class="d45-navy-bar" style="background:#B45309;display:flex;justify-content:space-between;align-items:center;">
            <span>${esc(LEADERSHIP_PAGE_TEXT.taskOriented.title)} (${esc(tskLead.label)})</span>
            <span class="d45-mono" style="background:#FFF;color:#B45309;padding:1px 8px;border-radius:3px;">${esc(tskLead.pctText)}</span>
          </div>
          <div style="padding:10px 12px;">
            <ul class="d45-ul" style="font-size:10.7px;line-height:1.5;">${LEADERSHIP_PAGE_TEXT.taskOriented.bullets.map((b) => `<li>${esc(b)}</li>`).join('')}</ul>
          </div>
        </div>

        <div class="d45-card">
          <div class="d45-navy-bar" style="background:#0F766E;display:flex;justify-content:space-between;align-items:center;">
            <span>${esc(LEADERSHIP_PAGE_TEXT.relationshipOriented.title)} (${esc(relLead.label)})</span>
            <span class="d45-mono" style="background:#FFF;color:#0F766E;padding:1px 8px;border-radius:3px;">${esc(relLead.pctText)}</span>
          </div>
          <div style="padding:10px 12px;">
            <ul class="d45-ul" style="font-size:10.7px;line-height:1.5;">${LEADERSHIP_PAGE_TEXT.relationshipOriented.bullets.map((b) => `<li>${esc(b)}</li>`).join('')}</ul>
          </div>
        </div>
      </div>`,
  });

  // ==================== PAGE 41: THOUGHT PROCESS ====================
  const page41 = wrapFrame({
    pageNumber: 41,
    bannerTitle: 'THOUGHT PROCESS',
    clientCode,
    clientName,
    bodyHtml: `
      <div style="display:flex;align-items:center;gap:16px;background:#FFFBEB;border:1.5px solid #C9A449;border-radius:6px;padding:10px 14px;margin-bottom:12px;">
        <div>${buildThoughtLightbulbSvg()}</div>
        <div>
          <div style="font-size:16px;font-weight:900;color:#1E3A68;margin-bottom:4px;">COGNITIVE THOUGHT FLOW &amp; EXECUTION PATTERN</div>
          <p class="d45-p-sm" style="margin:0;font-size:11px;">
            Your brain allocates neural capacity across Action, Thinking, Tactile, Auditory, and Visual channels while converting stimuli into real-world decisions and behavior.
          </p>
        </div>
      </div>

      <div style="display:flex;flex-direction:column;gap:11px;flex:1;">
        ${THOUGHT_PROCESS_ITEMS.map((tp) => {
          const m = getMetricVal(tp.engineRow);
          return `
          <div class="d45-card" style="border-left:6px solid ${tp.color};padding:11px 14px;display:grid;grid-template-columns:1fr 110px;gap:12px;align-items:center;">
            <div>
              <div style="font-size:13.5px;font-weight:900;color:${tp.color};margin-bottom:3px;">${esc(tp.title)} (${esc(m.label)})</div>
              <p class="d45-p-sm" style="margin:0;font-size:10.8px;">${esc(tp.desc)}</p>
              <div style="margin-top:6px;height:8px;background:#F1F5F9;border-radius:4px;overflow:hidden;">
                <div style="height:100%;width:${Math.min(100, m.numericValue * 280).toFixed(1)}%;background:${tp.color};"></div>
              </div>
            </div>
            <div class="d45-mono" style="text-align:center;background:${tp.color};color:#FFFFFF;font-size:17px;font-weight:900;padding:10px 6px;border-radius:5px;">
              ${esc(m.pctText)}
            </div>
          </div>`;
        }).join('')}
      </div>`,
  });

  // ==================== PAGE 42: MAKING SENSE ====================
  const page42 = wrapFrame({
    pageNumber: 42,
    bannerTitle: 'MAKING SENSE',
    clientCode,
    clientName,
    bodyHtml: `
      <p class="d45-p" style="font-size:11.4px;margin-bottom:14px;">${esc(MAKING_SENSE_TEXT.intro)}</p>
      <div style="display:grid;grid-template-columns:1.25fr 240px;gap:14px;align-items:center;margin-bottom:14px;">
        <div style="display:flex;flex-direction:column;gap:10px;">
          ${MAKING_SENSE_TEXT.items
            .map((s) => {
              const m = getMetricVal(s.engineRow);
              return `
              <div class="d45-card" style="border-left:5px solid ${s.color};padding:10px 12px;">
                <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:4px;">
                  <span style="font-size:13.5px;font-weight:900;color:${s.color};">${esc(s.title)} (${esc(m.label)})</span>
                  <span class="d45-mono" style="background:${s.color};color:#FFFFFF;padding:3px 10px;border-radius:4px;font-weight:800;font-size:12.5px;">${esc(m.pctText)}</span>
                </div>
                <div style="font-size:10.5px;color:#334155;margin-bottom:5px;">${esc(s.desc)}</div>
                <div style="height:7px;background:#F1F5F9;border-radius:3px;overflow:hidden;">
                  <div style="height:100%;width:${Math.min(100, m.numericValue * 300).toFixed(1)}%;background:${s.color};"></div>
                </div>
              </div>`;
            })
            .join('')}
        </div>

        <div class="d45-card" style="padding:14px;text-align:center;background:#F0FDF4;border-color:#15803D;">
          <div style="font-size:11.5px;font-weight:800;color:#14532D;margin-bottom:10px;">5 SENSES PROPORTION</div>
          ${buildPieChartSvg(
            MAKING_SENSE_TEXT.items.map((s) => ({
              label: s.title,
              value: getMetricVal(s.engineRow).numericValue,
              color: s.color,
            })),
            195
          )}
          <div style="margin-top:10px;font-size:10px;color:#166534;font-weight:600;">
            Sensory gateway distribution derived from cortical ridge density.
          </div>
        </div>
      </div>`,
  });

  // ==================== PAGE 43: REPORT SUMMARY ====================
  const page43 = wrapFrame({
    pageNumber: 43,
    bannerTitle: 'REPORT SUMMARY',
    clientCode,
    clientName,
    bodyHtml: `
      <table class="d45-tbl" style="margin-bottom:10px;">
        <thead>
          <tr>
            <th style="width:210px;">HIGHLIGHTS</th>
            <th>REMARK</th>
          </tr>
        </thead>
        <tbody>
          ${vm.summaryHighlights
            .map(
              (h) => `
            <tr>
              <td style="font-weight:800;color:#1E3A68;background:#F8FAFC;font-size:10.6px;padding:5px 8px;">${esc(h.highlight)}</td>
              <td style="font-weight:600;font-size:10.6px;padding:5px 8px;">${esc(h.remark)}</td>
            </tr>`
            )
            .join('')}
        </tbody>
      </table>

      <div class="d45-card" style="margin-bottom:10px;padding:8px 11px;">
        <div style="font-size:11px;font-weight:800;color:#1E3A68;margin-bottom:4px;">COUNSELLOR'S REMARKS &amp; PRACTICAL ACTION PLAN</div>
        ${
          counsellorNotes
            ? `<p class="d45-p-sm" style="margin-bottom:4px;">${esc(counsellorNotes)}</p>`
            : `<div style="border-bottom:1px dashed #94A3B8;height:20px;margin-bottom:4px;"></div>
               <div style="border-bottom:1px dashed #94A3B8;height:20px;margin-bottom:4px;"></div>`
        }
        ${parentNote ? `<p class="d45-p-sm" style="margin-bottom:4px;"><strong>Parent Note:</strong> ${esc(parentNote)}</p>` : ''}
        ${
          remedialPlan && remedialPlan.length > 0
            ? `<ul class="d45-ul" style="font-size:9.8px;margin-top:3px;">${remedialPlan.slice(0, 4).map((s) => `<li>${esc(s)}</li>`).join('')}</ul>`
            : ''
        }
        <p style="font-family:Georgia,serif;font-style:italic;font-size:11px;font-weight:700;color:#9D174D;margin:6px 0 0;">
          ${esc(REPORT_SUMMARY_TEXT.closingPrompt)}
        </p>
      </div>

      <div style="display:grid;grid-template-columns:1fr 1fr 1fr;gap:10px;margin-bottom:10px;font-size:10.5px;font-weight:700;color:#1E293B;">
        <div style="border-bottom:1px solid #334155;padding:6px 4px;">Date: <span class="d45-mono">${esc(reportDateText)}</span></div>
        <div style="border-bottom:1px solid #334155;padding:6px 4px;">Counsellor: ${esc(counsellorName)}</div>
        <div style="border-bottom:1px solid #334155;padding:6px 4px;">Signature:</div>
      </div>

      <div class="d45-card" style="padding:10px 12px;background:#FFFBEB;border-color:#C9A449;flex:1;">
        <p class="d45-p-sm" style="margin:0;font-size:10.6px;line-height:1.45;font-weight:600;color:#1E293B;">
          ${esc(REPORT_SUMMARY_TEXT.thankYou)}
        </p>
      </div>`,
  });

  // Concatenate all 45 pages in exact sequence: Cover (1) + Index (1) + Pages 1..43 (43) = 45 pages
  return [
    page0Cover,
    pageIndex,
    page1,
    page2,
    page3,
    page4,
    page5,
    page6,
    page7,
    page8,
    page9,
    page10,
    page11,
    page12,
    page13,
    page14,
    page15,
    page16,
    page17,
    page18,
    page19,
    page20,
    page21,
    page22,
    page23,
    page24,
    page25,
    miDetailPagesHtml,
    page34,
    page35,
    page36,
    page37,
    page38,
    page39,
    page40,
    page41,
    page42,
    page43,
  ].join('');
}
