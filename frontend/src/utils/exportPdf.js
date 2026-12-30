import { jsPDF } from 'jspdf';

export function exportEstimatePDF(estimate, user) {
  const doc = new jsPDF({ unit: 'pt', format: 'a4' });
  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const margin = 42;
  const contentWidth = pageWidth - margin * 2;
  let y = 0;

  // Colors
  const darkGreen = [28, 67, 49];
  const textDark = [35, 35, 35];
  const textMuted = [115, 115, 115];
  const lineGray = [225, 225, 225];
  const barBg = [242, 240, 234];

  // Helpers
  const fmtRs = (n) => `Rs. ${Number(n).toLocaleString('en-IN')}`;
  const fmtLakh = (n) => `Rs. ${(Number(n) / 100000).toFixed(1)} lakh`;

  const price = Number(estimate.estimatedPrice || 0);
  const low = price * 0.925;
  const high = price * 1.075;
  const area = Number(estimate.area) || 1;
  const perSqft = Math.round(price / area);
  const modelLabel =
    estimate.model === 'Gradient'
      ? 'Gradient Boosting'
      : estimate.model || 'Gradient Boosting';

  const dateStr = new Date(estimate.createdAt || Date.now()).toLocaleDateString(
    'en-GB',
    {
      day: 'numeric',
      month: 'long',
      year: 'numeric',
    }
  );

  // ==========================================
  // 1. TOP DARK GREEN BANNER
  // ==========================================
  const bannerH = 74;
  doc.setFillColor(...darkGreen);
  doc.rect(0, 0, pageWidth, bannerH, 'F');

  doc.setFont('times', 'bold');
  doc.setFontSize(20);
  doc.setTextColor(255, 255, 255);
  doc.text('NivasValue', margin, 32);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9);
  doc.setTextColor(210, 225, 218);
  doc.text('Property price estimate', margin, 48);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9);
  doc.setTextColor(210, 225, 218);
  doc.text(dateStr, pageWidth - margin, 46, { align: 'right' });

  // ==========================================
  // 2. SUMMARY & PRICE
  // ==========================================
  y = bannerH + 28;

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9.5);
  doc.setTextColor(...textMuted);
  doc.text(
    `${estimate.bedrooms} BHK ${estimate.propertyType} in ${estimate.locality}, ${estimate.city}`,
    margin,
    y
  );

  y += 28;
  doc.setFont('times', 'bold');
  doc.setFontSize(30);
  doc.setTextColor(...darkGreen);
  doc.text(fmtLakh(price), margin, y);

  y += 18;
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9);
  doc.setTextColor(...textDark);
  doc.text(
    `Likely range Rs. ${(low / 100000).toFixed(1)} - Rs. ${(high / 100000).toFixed(1)} lakh   |   Rs. ${perSqft.toLocaleString('en-IN')} per sq ft   |   ${modelLabel}`,
    margin,
    y
  );

  y += 13;
  doc.setFontSize(8.5);
  doc.setTextColor(...textMuted);
  doc.text(`Prepared for ${(user?.name || 'user').toLowerCase()}`, margin, y);

  // ==========================================
  // 3. PROPERTY DETAILS (2-column grid)
  // ==========================================
  y += 26;
  doc.setFont('times', 'bold');
  doc.setFontSize(13);
  doc.setTextColor(...textDark);
  doc.text('Property details', margin, y);

  y += 10;
  const amenities =
    Array.isArray(estimate.amenities) && estimate.amenities.length > 0
      ? estimate.amenities.join(', ')
      : 'None';

  const rows = [
    ['CITY', estimate.city || '-', 'LOCALITY', estimate.locality || '-'],
    ['PIN CODE', estimate.pinCode || '-', 'PROPERTY TYPE', estimate.propertyType || '-'],
    ['AREA', `${area} sq ft`, 'BEDROOMS / BATHROOMS', `${estimate.bedrooms} / ${estimate.bathrooms}`],
    ['FLOORS', String(estimate.floors || 1), 'AGE OF BUILDING', `${estimate.age || 0} years`],
    ['FURNISHING', estimate.furnishing || '-', 'PARKING', estimate.parking || '-'],
    ['AMENITIES', amenities, '', ''],
  ];

  const col2X = margin + contentWidth / 2 + 10;
  const rowH = 28;

  rows.forEach(([lLabel, lVal, rLabel, rVal]) => {
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7.5);
    doc.setTextColor(...textMuted);
    doc.text(lLabel, margin, y + 10);

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(9);
    doc.setTextColor(...textDark);
    doc.text(String(lVal || '-'), margin, y + 22);

    if (rLabel) {
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(7.5);
      doc.setTextColor(...textMuted);
      doc.text(rLabel, col2X, y + 10);

      doc.setFont('helvetica', 'bold');
      doc.setFontSize(9);
      doc.setTextColor(...textDark);
      doc.text(String(rVal || '-'), col2X, y + 22);
    }

    y += rowH;
  });

  // ==========================================
  // 4. PRICE FACTORS (derived from entered data only)
  // ==========================================
  y += 14;
  doc.setFont('times', 'bold');
  doc.setFontSize(13);
  doc.setTextColor(...textDark);
  doc.text('Price factors', margin, y);

  y += 16;

  const factors = [
    `City: ${estimate.city || '-'}`,
    `Locality: ${estimate.locality || '-'}`,
    `Area: ${Number(area).toLocaleString('en-IN')} sq ft`,
    `Bedrooms / Bathrooms: ${estimate.bedrooms} / ${estimate.bathrooms}`,
    `Floors: ${estimate.floors || 1}`,
    `Age of building: ${estimate.age || 0} years`,
    `Furnishing: ${estimate.furnishing || '-'}`,
    `Parking: ${estimate.parking || '-'}`,
    `Amenities: ${amenities}`,
    `Model used: ${modelLabel}`,
  ];

  factors.forEach((line) => {
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(9);
    doc.setTextColor(...textDark);
    doc.text(line, margin, y + 8);
    doc.setDrawColor(...lineGray);
    doc.line(margin, y + 15, pageWidth - margin, y + 15);
    y += 20;
  });

  // Final estimate row
  y += 10;
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9.5);
  doc.setTextColor(...textDark);
  doc.text('Final estimate', margin, y);

  doc.setFont('times', 'bold');
  doc.setFontSize(13.5);
  doc.setTextColor(...darkGreen);
  doc.text(fmtLakh(price), pageWidth - margin, y, { align: 'right' });

  // ==========================================
  // 5. FOOTER DISCLAIMER
  // ==========================================
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7.5);
  doc.setTextColor(...textMuted);
  doc.text(
    'This estimate is generated from the property details entered by the user. It is a guide for negotiation, not a formal valuation.',
    pageWidth / 2,
    pageHeight - 30,
    { align: 'center', maxWidth: contentWidth }
  );

  // Save
  const slug = `${estimate.bedrooms}bhk-${estimate.locality || 'home'}`
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-');
  doc.save(`nivasvalue-estimate-${slug}.pdf`);
}