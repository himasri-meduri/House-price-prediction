
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import Dataset from '../models/Dataset.js';

// Get the current folder path of this file.
const __dirname = path.dirname(fileURLToPath(import.meta.url));

// Define the main ML folder and dataset file locations.
export const ML_DIR = path.resolve(__dirname, '../../ml');
export const DATASETS_DIR = path.join(ML_DIR, 'datasets');
export const ACTIVE_CSV = path.join(ML_DIR, 'housing.csv');

// List of columns that every uploaded dataset must contain.
export const REQUIRED_COLUMNS = [
  'city',
  'locality',
  'property_type',
  'area',
  'bedrooms',
  'bathrooms',
  'floors',
  'age',
  'furnishing',
  'parking',
  'amenities_count',
  'price',
];

// Create the datasets folder if it does not already exist.
export function ensureDatasetDirs() {
  if (!fs.existsSync(DATASETS_DIR)) {
    fs.mkdirSync(DATASETS_DIR, { recursive: true });
  }
}

// Read a CSV file and separate its column names and data rows.
export function readCsvRows(filePath) {
  const raw = fs.readFileSync(filePath, 'utf-8').replace(/^\uFEFF/, '');

  // Split the file into lines and remove empty lines.
  const lines = raw.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);

  // Return empty data if the file has no records.
  if (lines.length < 2) return { header: [], rows: [] };

  // Read the first line as column names.
  const header = lines[0].split(',').map((h) => h.trim().toLowerCase());

  // Read the remaining lines as dataset records.
  const rows = lines.slice(1).map((line) => line.split(',').map((c) => c.trim()));

  return { header, rows };
}

// Check whether an uploaded CSV file has the required columns and valid data.
export function validateCsvContent(filePath) {
  const errors = [];

  try {
    // Read the CSV file.
    const { header, rows } = readCsvRows(filePath);

    // Check whether the CSV file is empty.
    if (header.length === 0) {
      return { valid: false, errors: ['CSV file is empty'], header: [], records: 0 };
    }

    // Find required columns that are missing from the CSV file.
    const missing = REQUIRED_COLUMNS.filter((c) => !header.includes(c));
    if (missing.length > 0) {
      errors.push(`Missing required columns: ${missing.join(', ')}`);
    }

    // Check whether the CSV contains any data rows.
    if (rows.length === 0) {
      errors.push('CSV contains no data rows');
    }

    // Validate individual records only when all required columns are available.
    if (errors.length === 0) {
      const idx = {};

      // Store the position of each column for easy access.
      header.forEach((h, i) => (idx[h] = i));

      // Check each row in the dataset.
      for (let r = 0; r < rows.length; r++) {
        const row = rows[r];

        // Check whether the row has the correct number of columns.
        if (row.length < header.length) {
          errors.push(`Row ${r + 2}: column count mismatch`);
          if (errors.length > 5) break;
          continue;
        }

        // Read important property details from the current row.
        const city = row[idx.city];
        const locality = row[idx.locality];
        const area = Number(row[idx.area]);
        const bedrooms = Number(row[idx.bedrooms]);
        const bathrooms = Number(row[idx.bathrooms]);
        const price = Number(row[idx.price]);

        // Validate the city and locality values.
        if (!city) errors.push(`Row ${r + 2}: missing city`);
        if (!locality) errors.push(`Row ${r + 2}: missing locality`);

        // Validate numeric property details.
        if (!Number.isFinite(area) || area <= 0) errors.push(`Row ${r + 2}: invalid area`);
        if (!Number.isFinite(bedrooms) || bedrooms < 0) errors.push(`Row ${r + 2}: invalid bedrooms`);
        if (!Number.isFinite(bathrooms) || bathrooms < 0) errors.push(`Row ${r + 2}: invalid bathrooms`);
        if (!Number.isFinite(price) || price <= 0) errors.push(`Row ${r + 2}: invalid price`);

        // Stop checking after collecting more than five errors.
        if (errors.length > 5) break;
      }
    }

    // Return the validation result, errors, columns, and record count.
    return {
      valid: errors.length === 0,
      errors,
      header,
      records: rows.length,
    };
  } catch (err) {
    // Return the error if the CSV file cannot be read.
    return { valid: false, errors: [err.message], header: [], records: 0 };
  }
}

// Add the default housing dataset to MongoDB if no dataset is registered.
export async function ensureDefaultDataset() {
  ensureDatasetDirs();

  // Check whether any dataset already exists in the database.
  const count = await Dataset.countDocuments();
  if (count > 0) return;

  // Check whether the default housing CSV file exists.
  if (fs.existsSync(ACTIVE_CSV)) {
    const { header, rows } = readCsvRows(ACTIVE_CSV);
    const stat = fs.statSync(ACTIVE_CSV);

    // Keep a copy of the default dataset in the datasets folder.
    const copyPath = path.join(DATASETS_DIR, 'housing.csv');
    if (!fs.existsSync(copyPath)) {
      fs.copyFileSync(ACTIVE_CSV, copyPath);
    }

    // Save the default dataset details in MongoDB.
    await Dataset.create({
      name: 'housing.csv',
      storedName: 'housing.csv',
      records: rows.length,
      columns: header,
      uploadedAt: stat.mtime,
      active: true,
    });
  }
}

// Copy the selected dataset file to the main CSV file used by the ML model.
export async function copyToActiveCsv(storedName) {
  const source = path.join(DATASETS_DIR, storedName);

  // Check whether the selected dataset file exists.
  if (!fs.existsSync(source)) {
    throw new Error(`Dataset file not found: ${storedName}`);
  }

  // Replace the active housing CSV with the selected dataset.
  fs.copyFileSync(source, ACTIVE_CSV);
}
