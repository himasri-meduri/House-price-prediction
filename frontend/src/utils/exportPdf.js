// Import jsPDF to generate PDF documents.
import { jsPDF } from 'jspdf';

// Function to create and download the property estimate as a PDF.
export function exportEstimatePDF(estimate, user) {

  // Create a new PDF document using A4 page size and points as the measurement unit.
  const doc = new jsPDF({ unit: 'pt', format: 'a4' });

  // Get the width and height of the PDF page.
  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();

  // Set the page margins and calculate the available content width.
  const margin = 42;
  const contentWidth = pageWidth - margin * 2;

  // Variable used to control the vertical position of PDF content.
  let y = 0;

  // Define colors used throughout the PDF.
  const darkGreen = [28, 67, 49];
  const textDark = [35, 35, 35];
  const textMuted = [115, 115, 115];
  const lineGray = [225, 225, 225];
  const barBg = [242, 240, 234];

  // Helper function to format a number as Indian Rupees.
  const fmtRs = (n) => `Rs. ${Number(n).toLocaleString('en-IN')}`;

  // Helper function to convert a price into lakhs.
  const fmtLakh = (n) => `Rs. ${(Number(n) / 100000).toFixed(1)} lakh`;

  // Get the predicted property price.
  const price = Number(estimate.estimatedPrice || 0);

  // Calculate the lower and upper price limits using a 7.5% difference.
  const low = price * 0.925;
  const high = price * 1.075;

  // Get the property area and use 1 if the area is missing.
  const area = Number(estimate.area) || 1;

  // Calculate the estimated price per square foot.
  const perSqft = Math.round(price / area);

  // Get the readable name of the prediction model.
  const modelLabel =
    estimate.model === 'Gradient'
      ? 'Gradient Boosting'
      : estimate.model || 'Gradient Boosting';

  // Format the estimate creation date for displaying in the PDF.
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

  // Set the height of the top banner.
  const bannerH = 74;

  // Draw a dark green rectangle across the top of the PDF.
  doc.setFillColor(...darkGreen);
  doc.rect(0, 0, pageWidth, bannerH, 'F');

  // Display the NivasValue application name in the banner.
  doc.setFont('times', 'bold');
  doc.setFontSize(20);
  doc.setTextColor(255, 255, 255);
  doc.text('NivasValue', margin, 32);

  // Display the PDF document description below the application name.
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9);
  doc.setTextColor(210, 225, 218);
  doc.text('Property price estimate', margin, 48);

  // Display the estimate creation date on the right side of the banner.
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9);
  doc.setTextColor(210, 225, 218);
  doc.text(dateStr, pageWidth - margin, 46, { align: 'right' });

  // ==========================================
  // 2. SUMMARY & PRICE
  // ==========================================

  // Set the starting position below the top banner.
  y = bannerH + 28;

  // Display the basic property information.
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9.5);
  doc.setTextColor(...textMuted);
  doc.text(
    `${estimate.bedrooms} BHK ${estimate.propertyType} in ${estimate.locality}, ${estimate.city}`,
    margin,
    y
  );

  // Move down and display the estimated property price.
  y += 28;
  doc.setFont('times', 'bold');
  doc.setFontSize(30);
  doc.setTextColor(...darkGreen);
  doc.text(fmtLakh(price), margin, y);

  // Display the likely price range, price per square foot and model name.
  y += 18;
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9);
  doc.setTextColor(...textDark);
  doc.text(
    `Likely range Rs. ${(low / 100000).toFixed(1)} - Rs. ${(high / 100000).toFixed(1)} lakh   |   Rs. ${perSqft.toLocaleString('en-IN')} per sq ft   |   ${modelLabel}`,
    margin,
    y
  );

  // Display the name of the user for whom the estimate was prepared.
  y += 13;
  doc.setFontSize(8.5);
  doc.setTextColor(...textMuted);
  doc.text(`Prepared for ${(user?.name || 'user').toLowerCase()}`, margin, y);

  // ==========================================
  // 3. PROPERTY DETAILS (2-column grid)
  // ==========================================

  // Add the heading for the property details section.
  y += 26;
  doc.setFont('times', 'bold');
  doc.setFontSize(13);
  doc.setTextColor(...textDark);
  doc.text('Property details', margin, y);

  // Move down before adding the property information.
  y += 10;

  // Collect the selected amenities into a comma-separated string.
  // Display None if the user has not selected any amenities.
  const amenities =
    Array.isArray(estimate.amenities) && estimate.amenities.length > 0
      ? estimate.amenities.join(', ')
      : 'None';

  // Store property information in rows for the two-column PDF layout.
  const rows = [
    ['CITY', estimate.city || '-', 'LOCALITY', estimate.locality || '-'],
    ['PIN CODE', estimate.pinCode || '-', 'PROPERTY TYPE', estimate.propertyType || '-'],
    ['AREA', `${area} sq ft`, 'BEDROOMS / BATHROOMS', `${estimate.bedrooms} / ${estimate.bathrooms}`],
    ['FLOORS', String(estimate.floors || 1), 'AGE OF BUILDING', `${estimate.age || 0} years`],
    ['FURNISHING', estimate.furnishing || '-', 'PARKING', estimate.parking || '-'],
    ['AMENITIES', amenities, '', ''],
  ];

  // Calculate the starting position of the second column.
  const col2X = margin + contentWidth / 2 + 10;

  // Set the vertical spacing between each property details row.
  const rowH = 28;

  // Loop through each row and display its property information.
  rows.forEach(([lLabel, lVal, rLabel, rVal]) => {

    // Display the left column label.
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7.5);
    doc.setTextColor(...textMuted);
    doc.text(lLabel, margin, y + 10);

    // Display the left column value in bold.
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(9);
    doc.setTextColor(...textDark);
    doc.text(String(lVal || '-'), margin, y + 22);

    // Display the right column only when a label is available.
    if (rLabel) {
      // Display the right column label.
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(7.5);
      doc.setTextColor(...textMuted);
      doc.text(rLabel, col2X, y + 10);

      // Display the right column value in bold.
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(9);
      doc.setTextColor(...textDark);
      doc.text(String(rVal || '-'), col2X, y + 22);
    }

    // Move down to the next property details row.
    y += rowH;
  });

  // ==========================================
  // 4. PRICE FACTORS (derived from entered data only)
  // ==========================================

  // Add the heading for the price factors section.
  y += 14;
  doc.setFont('times', 'bold');
  doc.setFontSize(13);
  doc.setTextColor(...textDark);
  doc.text('Price factors', margin, y);

  // Move down before displaying the property factors.
  y += 16;

  // Collect the property details used to describe the estimate.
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

  // Display each property factor on a separate line.
  factors.forEach((line) => {

    // Set the text style and display the current factor.
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(9);
    doc.setTextColor(...textDark);
    doc.text(line, margin, y + 8);

    // Draw a light horizontal line below each factor.
    doc.setDrawColor(...lineGray);
    doc.line(margin, y + 15, pageWidth - margin, y + 15);

    // Move down before displaying the next factor.
    y += 20;
  });

  // Display the final estimated price at the end of the details section.
  y += 10;
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9.5);
  doc.setTextColor(...textDark);
  doc.text('Final estimate', margin, y);

  // Display the final price on the right side in bold green text.
  doc.setFont('times', 'bold');
  doc.setFontSize(13.5);
  doc.setTextColor(...darkGreen);
  doc.text(fmtLakh(price), pageWidth - margin, y, { align: 'right' });

  // ==========================================
  // 5. FOOTER DISCLAIMER
  // ==========================================

  // Display a disclaimer at the bottom of the PDF.
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7.5);
  doc.setTextColor(...textMuted);
  doc.text(
    'This estimate is generated from the property details entered by the user. It is a guide for negotiation, not a formal valuation.',
    pageWidth / 2,
    pageHeight - 30,
    { align: 'center', maxWidth: contentWidth }
  );

  // ==========================================
  // 6. SAVE PDF
  // ==========================================

  // Create a simple filename using the bedroom count and locality.
  const slug = `${estimate.bedrooms}bhk-${estimate.locality || 'home'}`
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-');

  // Generate and download the PDF using the created filename.
  doc.save(`nivasvalue-estimate-${slug}.pdf`);
}