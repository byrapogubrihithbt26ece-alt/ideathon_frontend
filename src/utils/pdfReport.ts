import { jsPDF } from 'jspdf';
import {
  buildReportDataModel,
  FieldSummaryReportInput,
  safePdfText,
} from './pdfReportModel';

export type { FieldSummaryReportInput } from './pdfReportModel';

const PALETTE = {
  charcoal: [17, 24, 19] as [number, number, number],
  forest: [27, 67, 50] as [number, number, number],
  amber: [224, 165, 38] as [number, number, number],
  paper: [244, 240, 230] as [number, number, number],
  card: [250, 247, 240] as [number, number, number],
  border: [214, 210, 199] as [number, number, number],
  muted: [71, 82, 73] as [number, number, number],
  body: [42, 51, 44] as [number, number, number],
  white: [255, 255, 255] as [number, number, number],
  redBg: [255, 218, 214] as [number, number, number],
  redText: [140, 29, 24] as [number, number, number],
  amberBg: [255, 237, 227] as [number, number, number],
  amberText: [122, 63, 0] as [number, number, number],
  blueBg: [219, 234, 254] as [number, number, number],
  blueText: [30, 58, 138] as [number, number, number],
  greenBg: [216, 243, 220] as [number, number, number],
  greenText: [27, 67, 50] as [number, number, number],
};

function setFill(doc: jsPDF, rgb: [number, number, number]) {
  doc.setFillColor(rgb[0], rgb[1], rgb[2]);
}

function setStroke(doc: jsPDF, rgb: [number, number, number]) {
  doc.setDrawColor(rgb[0], rgb[1], rgb[2]);
}

function setText(doc: jsPDF, rgb: [number, number, number]) {
  doc.setTextColor(rgb[0], rgb[1], rgb[2]);
}

/**
 * Generates an editorial, multi-section A4 PDF summarizing the current crop
 * pest diagnosis, residue routing fate, 5-day weather/spore forecast, and
 * automated irrigation + humidity management plan.
 */
export function createFieldReportPdf(input: FieldSummaryReportInput): {
  doc: jsPDF;
  filename: string;
} {
  const model = buildReportDataModel(input);
  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });

  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const margin = 14;
  const contentWidth = pageWidth - margin * 2;
  const footerReserved = 16;

  let y = 0;

  const ensureSpace = (neededMm: number) => {
    if (y + neededMm > pageHeight - footerReserved) {
      doc.addPage();
      y = margin + 4;
    }
  };

  const drawSectionHeading = (kicker: string, title: string) => {
    ensureSpace(16);
    setFill(doc, PALETTE.amber);
    doc.rect(margin, y + 1.4, 8, 0.7, 'F');
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(7.5);
    setText(doc, PALETTE.muted);
    doc.text(safePdfText(kicker).toUpperCase(), margin + 10, y + 2.6);

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(13.5);
    setText(doc, PALETTE.charcoal);
    doc.text(safePdfText(title), margin, y + 8.5);
    y += 12;
  };

  const drawKpiStrip = (items: Array<{ label: string; value: string; accent?: [number, number, number] }>) => {
    ensureSpace(18);
    const colW = contentWidth / items.length;
    setFill(doc, PALETTE.paper);
    setStroke(doc, PALETTE.border);
    doc.roundedRect(margin, y, contentWidth, 16, 1.5, 1.5, 'FD');

    items.forEach((item, idx) => {
      const x = margin + idx * colW;
      if (idx > 0) {
        setStroke(doc, PALETTE.border);
        doc.line(x, y + 3, x, y + 13);
      }
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(7.2);
      setText(doc, PALETTE.muted);
      doc.text(safePdfText(item.label), x + 3.5, y + 6);

      doc.setFont('helvetica', 'bold');
      doc.setFontSize(9.5);
      setText(doc, item.accent ?? PALETTE.charcoal);
      const valLines = doc.splitTextToSize(safePdfText(item.value), colW - 6);
      doc.text(valLines[0] ?? '-', x + 3.5, y + 11.8);
    });

    y += 20;
  };

  /* ------------------------------------------------------------------
   * Header Banner (Deep Forest Charcoal + Harvest Amber Rule)
   * ------------------------------------------------------------------ */
  setFill(doc, PALETTE.charcoal);
  doc.rect(0, 0, pageWidth, 34, 'F');
  setFill(doc, PALETTE.amber);
  doc.rect(0, 34, pageWidth, 1.4, 'F');

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9);
  setText(doc, PALETTE.amber);
  doc.text('CROPCYCLE AI  |  FIELD ADVISORY SUMMARY', margin, 11);

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(17.5);
  setText(doc, PALETTE.paper);
  doc.text('Crop Pest Diagnosis & Irrigation Plan', margin, 20.5);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.5);
  setText(doc, [215, 212, 202]);
  doc.text(
    `Report ${model.reportId}  |  Generated: ${model.generatedAtFormatted}  |  Location: ${model.locationLabel}`,
    margin,
    28.5,
  );

  y = 42;

  /* Optional Active Officer Broadcast Callout */
  if (model.broadcastAlert) {
    const alertLines = doc.splitTextToSize(model.broadcastAlert, contentWidth - 10);
    const boxH = 12 + alertLines.length * 4.2;
    setFill(doc, PALETTE.amberBg);
    setStroke(doc, PALETTE.amber);
    doc.roundedRect(margin, y, contentWidth, boxH, 1.5, 1.5, 'FD');
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8);
    setText(doc, PALETTE.amberText);
    doc.text('ACTIVE DISTRICT OFFICER BROADCAST', margin + 4, y + 5.5);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8.5);
    setText(doc, PALETTE.charcoal);
    doc.text(alertLines, margin + 4, y + 10.5);
    y += boxH + 6;
  }

  /* ------------------------------------------------------------------
   * Section 01: Crop Pest Diagnosis & Residue Safety
   * ------------------------------------------------------------------ */
  drawSectionHeading('Section 01', 'Crop Pest Diagnosis & Residue Routing');

  const isContaminated = model.diagnosis.residueStatus === 'contaminated';
  const badgeBg =
    model.diagnosis.severity === 'high'
      ? PALETTE.redBg
      : model.diagnosis.severity === 'medium'
        ? PALETTE.amberBg
        : PALETTE.greenBg;
  const badgeText =
    model.diagnosis.severity === 'high'
      ? PALETTE.redText
      : model.diagnosis.severity === 'medium'
        ? PALETTE.amberText
        : PALETTE.greenText;

  const reasonLines = doc.splitTextToSize(model.diagnosis.residueReason, contentWidth - 8);
  const diagCardH = 31 + reasonLines.length * 4.1;
  ensureSpace(diagCardH + 6);

  setFill(doc, PALETTE.card);
  setStroke(doc, PALETTE.border);
  doc.roundedRect(margin, y, contentWidth, diagCardH, 1.5, 1.5, 'FD');

  // Severity Pill
  setFill(doc, badgeBg);
  doc.roundedRect(margin + 4, y + 4, 28, 6, 1, 1, 'F');
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(7.2);
  setText(doc, badgeText);
  doc.text(model.diagnosis.severityLabel.toUpperCase(), margin + 6.2, y + 8.1);

  // Match % on right
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9.5);
  setText(doc, PALETTE.charcoal);
  doc.text(`${model.diagnosis.confidence}% AI match`, pageWidth - margin - 4, y + 8.2, {
    align: 'right',
  });

  // Pest & Crop Heading
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(13);
  setText(doc, PALETTE.charcoal);
  doc.text(`${model.diagnosis.cropName} - ${model.diagnosis.pestName}`, margin + 4, y + 16);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8);
  setText(doc, PALETTE.muted);
  doc.text(
    `Plot: ${model.diagnosis.plotLabel}  |  Recorded: ${model.diagnosis.timestamp}`,
    margin + 4,
    y + 20.8,
  );

  // Residue Fate line
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8.2);
  setText(doc, isContaminated ? PALETTE.amberText : PALETTE.greenText);
  doc.text(`Residue Fate: ${model.diagnosis.residueFateLabel}`, margin + 4, y + 26.2);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.2);
  setText(doc, PALETTE.body);
  doc.text(reasonLines, margin + 4, y + 31);

  y += diagCardH + 3;

  // Recommended Buyer bar
  ensureSpace(10);
  setFill(doc, PALETTE.paper);
  setStroke(doc, PALETTE.border);
  doc.roundedRect(margin, y, contentWidth, 8.5, 1, 1, 'FD');
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(7.8);
  setText(doc, PALETTE.muted);
  doc.text('RECOMMENDED BUYER:', margin + 4, y + 5.6);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8.5);
  setText(doc, PALETTE.charcoal);
  doc.text(model.diagnosis.recommendedBuyer, margin + 40, y + 5.6);
  y += 12;

  // Step-by-Step Treatment Rows
  if (model.diagnosis.steps.length > 0) {
    ensureSpace(10);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8.5);
    setText(doc, PALETTE.charcoal);
    doc.text('Recommended Treatment Steps', margin, y + 2);
    y += 5;

    model.diagnosis.steps.forEach((step) => {
      const descLines = doc.splitTextToSize(step.description, contentWidth - 14);
      const rowH = 8 + descLines.length * 3.8;
      ensureSpace(rowH + 2);

      setFill(doc, PALETTE.white);
      setStroke(doc, PALETTE.border);
      doc.roundedRect(margin, y, contentWidth, rowH, 1, 1, 'FD');

      setFill(doc, PALETTE.charcoal);
      doc.circle(margin + 5.5, y + 5.2, 2.8, 'F');
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(7.8);
      setText(doc, PALETTE.amber);
      doc.text(String(step.index), margin + 5.5, y + 6.2, { align: 'center' });

      doc.setFont('helvetica', 'bold');
      doc.setFontSize(8.6);
      setText(doc, PALETTE.charcoal);
      doc.text(step.title, margin + 11, y + 5.6);

      doc.setFont('helvetica', 'normal');
      doc.setFontSize(8);
      setText(doc, PALETTE.body);
      doc.text(descLines, margin + 11, y + 9.8);

      y += rowH + 2.2;
    });
  }

  y += 2;
  ensureSpace(12);
  setFill(doc, PALETTE.amberBg);
  setStroke(doc, PALETTE.amber);
  doc.roundedRect(margin, y, contentWidth, 9.5, 1, 1, 'FD');
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(7.6);
  setText(doc, PALETTE.amberText);
  doc.text(
    'Disclaimer: AI-generated advice. Confirm with your local agriculture officer or KVK before applying any pesticide.',
    margin + 3.5,
    y + 5.9,
  );
  y += 13;

  /* ------------------------------------------------------------------
   * Section 02: 5-Day Weather & Fungal Spore Forecast
   * ------------------------------------------------------------------ */
  drawSectionHeading(
    'Section 02',
    `5-Day Humidity & Fungal Spore Forecast (${model.locationLabel})`,
  );

  if (!model.weather.hasData) {
    ensureSpace(14);
    setFill(doc, PALETTE.paper);
    setStroke(doc, PALETTE.border);
    doc.roundedRect(margin, y, contentWidth, 12, 1.5, 1.5, 'FD');
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8.5);
    setText(doc, PALETTE.muted);
    doc.text(
      'No 5-day forecast data was cached or loaded when this report was generated. Refresh the weather panel online and export again.',
      margin + 4,
      y + 7.2,
    );
    y += 18;
  } else {
    drawKpiStrip([
      { label: 'Peak Humidity', value: `${model.weather.peakHumidityPct}%` },
      { label: '5-Day Rain Total', value: `${model.weather.totalRainMm} mm` },
      {
        label: 'High-Risk Days',
        value: `${model.weather.highRiskCount} / ${model.weather.totalDays}`,
        accent: model.weather.highRiskCount > 0 ? PALETTE.redText : PALETTE.greenText,
      },
      { label: 'Forecast Source', value: model.weather.sourceLabel },
    ]);

    // Compact Weather Table
    const wCols = [
      { label: 'Day', width: 31 },
      { label: 'Condition', width: 26 },
      { label: 'Temp (H/L)', width: 21 },
      { label: 'Humidity', width: 17 },
      { label: 'Rain (%)', width: 25 },
      { label: 'Wind/Gust', width: 22 },
      { label: 'Spore Risk', width: contentWidth - 142 },
    ];

    ensureSpace(10 + model.weather.rows.length * 7.5);
    setFill(doc, PALETTE.charcoal);
    doc.rect(margin, y, contentWidth, 7, 'F');
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(7.4);
    setText(doc, PALETTE.paper);
    let cx = margin + 2;
    wCols.forEach((col) => {
      doc.text(col.label, cx, y + 4.7);
      cx += col.width;
    });
    y += 7;

    model.weather.rows.forEach((row, idx) => {
      ensureSpace(7.5);
      setFill(doc, idx % 2 === 0 ? PALETTE.white : PALETTE.card);
      setStroke(doc, PALETTE.border);
      doc.rect(margin, y, contentWidth, 7.2, 'FD');

      doc.setFont('helvetica', 'bold');
      doc.setFontSize(7.4);
      setText(doc, PALETTE.charcoal);
      cx = margin + 2;
      doc.text(row.dayLabel, cx, y + 4.8);
      cx += wCols[0].width;

      doc.setFont('helvetica', 'normal');
      setText(doc, PALETTE.body);
      doc.text(row.conditionLabel, cx, y + 4.8);
      cx += wCols[1].width;

      doc.text(row.tempLabel, cx, y + 4.8);
      cx += wCols[2].width;

      doc.text(row.humidityLabel, cx, y + 4.8);
      cx += wCols[3].width;

      doc.text(row.rainLabel, cx, y + 4.8);
      cx += wCols[4].width;

      doc.text(row.windLabel, cx, y + 4.8);
      cx += wCols[5].width;

      const rColor =
        row.riskLevel === 'high'
          ? PALETTE.redText
          : row.riskLevel === 'moderate'
            ? PALETTE.amberText
            : PALETTE.greenText;
      doc.setFont('helvetica', 'bold');
      setText(doc, rColor);
      doc.text(row.riskLabel, cx, y + 4.8);

      y += 7.2;
    });

    y += 7;
  }

  /* ------------------------------------------------------------------
   * Section 03: Automated Irrigation Schedule & Humidity Management
   * ------------------------------------------------------------------ */
  drawSectionHeading('Section 03', 'Automated Irrigation & Humidity Advisory');

  ensureSpace(10);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.2);
  setText(doc, PALETTE.muted);
  doc.text(
    `Crop: ${model.irrigation.cropLabel}  |  Soil: ${model.irrigation.soilLabel}  |  Mode: ${model.irrigation.modeLabel}`,
    margin,
    y + 2,
  );
  y += 6;

  drawKpiStrip([
    { label: 'Next Irrigation', value: model.irrigation.nextIrrigationLabel },
    { label: 'Rain Skips', value: `${model.irrigation.rainSkipDays} days` },
    { label: 'Humidity Holds', value: `${model.irrigation.humidityHoldDays} days` },
    {
      label: 'Water Saved',
      value: model.irrigation.totalSavedLabel,
      accent: PALETTE.greenText,
    },
  ]);

  if (model.irrigation.rows.length > 0) {
    const iCols = [
      { label: 'Day / Forecast', width: 34 },
      { label: 'Action', width: 28 },
      { label: 'Volume / Acre', width: 30 },
      { label: 'Pump Window', width: 26 },
      { label: 'Advisory Reason', width: contentWidth - 118 },
    ];

    ensureSpace(18);
    setFill(doc, PALETTE.charcoal);
    doc.rect(margin, y, contentWidth, 7, 'F');
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(7.4);
    setText(doc, PALETTE.paper);
    let cx = margin + 2;
    iCols.forEach((col) => {
      doc.text(col.label, cx, y + 4.7);
      cx += col.width;
    });
    y += 7;

    model.irrigation.rows.forEach((row, idx) => {
      const reasonLines = doc.splitTextToSize(row.reason, iCols[4].width - 3);
      const rowH = Math.max(10.5, 4.5 + reasonLines.length * 3.5);
      ensureSpace(rowH + 1);

      setFill(doc, idx % 2 === 0 ? PALETTE.white : PALETTE.card);
      setStroke(doc, PALETTE.border);
      doc.rect(margin, y, contentWidth, rowH, 'FD');

      cx = margin + 2;
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(7.4);
      setText(doc, PALETTE.charcoal);
      doc.text(row.dayLabel, cx, y + 4.4);
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(6.6);
      setText(doc, PALETTE.muted);
      doc.text(row.weatherMeta, cx, y + 8.1);
      cx += iCols[0].width;

      const actionColors =
        row.action === 'skip_rain'
          ? { bg: PALETTE.blueBg, fg: PALETTE.blueText }
          : row.action === 'hold_humidity'
            ? { bg: PALETTE.amberBg, fg: PALETTE.amberText }
            : row.action === 'light_drip'
              ? { bg: PALETTE.greenBg, fg: PALETTE.greenText }
              : { bg: PALETTE.charcoal, fg: PALETTE.amber };

      setFill(doc, actionColors.bg);
      doc.roundedRect(cx, y + 2.2, iCols[1].width - 4, 5.4, 1, 1, 'F');
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(6.9);
      setText(doc, actionColors.fg);
      doc.text(row.actionLabel, cx + 2, y + 5.8);
      cx += iCols[1].width;

      doc.setFont('helvetica', 'bold');
      doc.setFontSize(7.3);
      setText(doc, PALETTE.charcoal);
      doc.text(row.volumeLabel, cx, y + 5.8);
      cx += iCols[2].width;

      doc.setFont('helvetica', 'normal');
      doc.setFontSize(7.2);
      setText(doc, PALETTE.body);
      doc.text(row.windowLabel, cx, y + 5.8);
      cx += iCols[3].width;

      doc.setFont('helvetica', 'normal');
      doc.setFontSize(7.1);
      setText(doc, PALETTE.body);
      doc.text(reasonLines, cx, y + 4.4);

      y += rowH;
    });

    y += 5;
  }

  // Humidity & Airflow Management Advice Box
  const humSummaryLines = doc.splitTextToSize(
    model.irrigation.humidityAdviceSummary,
    contentWidth - 8,
  );
  const tipsHeight = model.irrigation.humidityTips.reduce((acc, tip) => {
    const lines = doc.splitTextToSize(`- ${tip}`, contentWidth - 10);
    return acc + lines.length * 3.9 + 1;
  }, 0);
  const humBoxH = 14 + humSummaryLines.length * 4 + tipsHeight;
  ensureSpace(humBoxH + 4);

  setFill(doc, PALETTE.paper);
  setStroke(doc, PALETTE.border);
  doc.roundedRect(margin, y, contentWidth, humBoxH, 1.5, 1.5, 'FD');

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9.5);
  setText(doc, PALETTE.charcoal);
  doc.text(`Humidity & Airflow Guidance: ${model.irrigation.humidityAdviceTitle}`, margin + 4, y + 6);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8);
  setText(doc, PALETTE.body);
  doc.text(humSummaryLines, margin + 4, y + 11);

  let tipY = y + 12.5 + humSummaryLines.length * 4;
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8);
  setText(doc, PALETTE.forest);
  model.irrigation.humidityTips.forEach((tip) => {
    const lines = doc.splitTextToSize(`- ${tip}`, contentWidth - 10);
    doc.text(lines, margin + 5, tipY);
    tipY += lines.length * 3.9 + 1;
  });

  /* ------------------------------------------------------------------
   * Consistent Footer Across Every Page
   * ------------------------------------------------------------------ */
  const totalPages = doc.getNumberOfPages();
  for (let p = 1; p <= totalPages; p += 1) {
    doc.setPage(p);
    setStroke(doc, PALETTE.border);
    doc.line(margin, pageHeight - 11.5, pageWidth - margin, pageHeight - 11.5);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7.2);
    setText(doc, PALETTE.muted);
    doc.text(
      'AI-generated advice. Confirm with your local agriculture officer or KVK before applying any pesticide.',
      margin,
      pageHeight - 7,
    );
    doc.text(`Page ${p} of ${totalPages}`, pageWidth - margin, pageHeight - 7, {
      align: 'right',
    });
  }

  return { doc, filename: model.filename };
}

export function downloadFieldReportPdf(input: FieldSummaryReportInput): string {
  const { doc, filename } = createFieldReportPdf(input);
  doc.save(filename);
  return filename;
}
