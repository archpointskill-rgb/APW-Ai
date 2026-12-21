import type {
  DmitEngineInputPayload,
  DmitEngineOutputPayload,
  Member,
} from '../types/ekasa.ts';
import {
  buildExactDmit45PagesHtml,
  DMIT_45_PAGE_CSS,
} from './dmitExactReportHtml.ts';
import { extractDmitReportViewModel } from './dmitReportData.ts';

function escHtml(input: unknown): string {
  return String(input ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

export function buildDmitSavedPrintHtml(params: {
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
  const vm = extractDmitReportViewModel(
    params.dmitReport,
    params.dmitInput,
    params.member,
    params.reportNo
  );
  const clientName =
    vm.coverProfile.find((f) => f.row === 4)?.value ||
    params.member?.name ||
    'Client';

  const pagesHtml = buildExactDmit45PagesHtml(params);

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <title>Arch Point Wellness DMIT Report — ${escHtml(clientName)} (${escHtml(params.reportNo)})</title>
  <style>
    @page { size: A4 portrait; margin: 0; }
    html, body {
      margin: 0;
      padding: 0;
      background: #FFFFFF;
    }
    ${DMIT_45_PAGE_CSS}
  </style>
</head>
<body class="dmit45-root">
  ${pagesHtml}
</body>
</html>`;
}
