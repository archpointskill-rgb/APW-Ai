import html2canvas from 'html2canvas-pro';
import { jsPDF } from 'jspdf';

const A4_WIDTH_MM = 210;
const A4_HEIGHT_MM = 297;
const CAPTURE_WIDTH_PX = 794; // ~96dpi A4 width

function sanitizePdfFilename(name: string): string {
  const cleaned = String(name || 'EKASA_Report')
    .replace(/[^a-zA-Z0-9._ -]/g, '_')
    .replace(/\s+/g, '_')
    .replace(/_+/g, '_')
    .replace(/^_+|_+$/g, '');
  const base = cleaned || 'EKASA_Report';
  return base.toLowerCase().endsWith('.pdf') ? base : `${base}.pdf`;
}

async function addCanvasToPdfPages(
  pdf: jsPDF,
  canvas: HTMLCanvasElement,
  isFirstPdfPage: boolean
): Promise<boolean> {
  if (canvas.width === 0 || canvas.height === 0) return isFirstPdfPage;

  const imgWidthMm = A4_WIDTH_MM;
  const totalHeightMm = (canvas.height * imgWidthMm) / canvas.width;

  // Fits on a single A4 page cleanly (tolerant of subpixel/border rounding on fixed 794x1123 pages)
  if (totalHeightMm <= A4_HEIGHT_MM + 4) {
    if (!isFirstPdfPage) pdf.addPage();
    const clampedHeightMm = Math.min(totalHeightMm, A4_HEIGHT_MM);
    const dataUrl = canvas.toDataURL('image/jpeg', 0.9);
    pdf.addImage(dataUrl, 'JPEG', 0, 0, imgWidthMm, clampedHeightMm, undefined, 'FAST');
    return false;
  }

  // Tall element: slice cleanly into A4 page chunks
  const pageHeightPx = Math.floor((canvas.width * A4_HEIGHT_MM) / A4_WIDTH_MM);
  let offsetY = 0;
  let firstFlag = isFirstPdfPage;

  while (offsetY < canvas.height - 4) {
    const sliceHeightPx = Math.min(pageHeightPx, canvas.height - offsetY);
    const sliceCanvas = document.createElement('canvas');
    sliceCanvas.width = canvas.width;
    sliceCanvas.height = sliceHeightPx;
    const ctx = sliceCanvas.getContext('2d');
    if (ctx) {
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(0, 0, sliceCanvas.width, sliceCanvas.height);
      ctx.drawImage(
        canvas,
        0,
        offsetY,
        canvas.width,
        sliceHeightPx,
        0,
        0,
        canvas.width,
        sliceHeightPx
      );
      if (!firstFlag) pdf.addPage();
      const sliceHeightMm = (sliceHeightPx * imgWidthMm) / canvas.width;
      const sliceDataUrl = sliceCanvas.toDataURL('image/jpeg', 0.9);
      pdf.addImage(sliceDataUrl, 'JPEG', 0, 0, imgWidthMm, sliceHeightMm, undefined, 'FAST');
      firstFlag = false;
    }
    offsetY += sliceHeightPx;
  }

  return firstFlag;
}

export async function downloadHtmlAsPdf(html: string, filename: string): Promise<string> {
  const safeName = sanitizePdfFilename(filename);

  const iframe = document.createElement('iframe');
  iframe.setAttribute('aria-hidden', 'true');
  iframe.style.position = 'fixed';
  iframe.style.left = '-12000px';
  iframe.style.top = '0';
  iframe.style.width = `${CAPTURE_WIDTH_PX}px`;
  iframe.style.height = '1400px';
  iframe.style.border = '0';
  iframe.style.opacity = '0';
  iframe.style.pointerEvents = 'none';
  document.body.appendChild(iframe);

  try {
    await new Promise<void>((resolve) => {
      let settled = false;
      const done = () => {
        if (!settled) {
          settled = true;
          resolve();
        }
      };
      iframe.onload = () => setTimeout(done, 150);
      iframe.srcdoc = html;
      setTimeout(done, 800);
    });

    const doc = iframe.contentDocument;
    if (!doc || !doc.body) {
      throw new Error('Could not initialize PDF layout renderer.');
    }

    if (doc.fonts?.ready) {
      try {
        await doc.fonts.ready;
      } catch {
        // Proceed even if webfont promise rejects
      }
    }

    // Collect distinct page blocks when present, otherwise capture top-level body sections or body
    const explicitPages = Array.from(
      doc.querySelectorAll<HTMLElement>(
        'section.page, div.ekasa-cover, div.ekasa-page, div.ekasa-back'
      )
    );
    const seedSections =
      explicitPages.length === 0
        ? Array.from(doc.querySelectorAll<HTMLElement>('.sheet > .section, .sheet > .header'))
        : [];

    let targets: HTMLElement[];
    if (explicitPages.length > 0) {
      targets = explicitPages;
    } else if (seedSections.length > 0) {
      targets = [doc.querySelector<HTMLElement>('.sheet') || doc.body];
    } else {
      targets = [doc.body];
    }

    const pdf = new jsPDF({
      orientation: 'portrait',
      unit: 'mm',
      format: 'a4',
      compress: true,
    });

    const captureScale = targets.length > 10 ? 1.4 : 1.6;
    let isFirst = true;
    for (let i = 0; i < targets.length; i += 1) {
      const el = targets[i];
      const canvas = await html2canvas(el, {
        scale: captureScale,
        useCORS: true,
        allowTaint: true,
        backgroundColor: '#FFFFFF',
        width: el.offsetWidth || el.scrollWidth || CAPTURE_WIDTH_PX,
        windowWidth: CAPTURE_WIDTH_PX,
        logging: false,
      });
      isFirst = await addCanvasToPdfPages(pdf, canvas, isFirst);
      if (i % 5 === 4) {
        await new Promise((r) => setTimeout(r, 0));
      }
    }

    const blob = pdf.output('blob');
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = safeName;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    setTimeout(() => URL.revokeObjectURL(url), 5000);

    return safeName;
  } finally {
    if (iframe.parentNode) {
      iframe.parentNode.removeChild(iframe);
    }
  }
}
