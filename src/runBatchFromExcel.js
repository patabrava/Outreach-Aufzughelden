import path from 'path';
import { fileURLToPath } from 'url';
import fs from 'fs/promises';
import dotenv from 'dotenv';
import XLSX from 'xlsx';
import { DEFAULT_CANONICAL_ROLES } from '../config/roles.js';
import buildMicroworldsPayload from './requestBuilder.js';
import runExternalActor from './apifyClient.js';
import filterLeads from './leadFilter.js';
import { info, warn, error } from './logger.js';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const DEFAULT_EXCEL_PATH = path.resolve(
  __dirname,
  '../Spannende Firmen Berlin (1).xlsx'
);

const getWorkbook = (filePath) => {
  try {
    return XLSX.readFile(filePath);
  } catch (err) {
    throw new Error(`Failed to read Excel file at ${filePath}: ${err.message}`);
  }
};

const extractCompanyNames = (workbook) => {
  const [firstSheetName] = workbook.SheetNames;
  if (!firstSheetName) {
    throw new Error('Excel workbook contains no sheets.');
  }

  const sheet = workbook.Sheets[firstSheetName];
  const rows = XLSX.utils.sheet_to_json(sheet, { header: 1, defval: '' });
  if (!rows.length) {
    throw new Error('Excel sheet appears to be empty.');
  }

  const headerRowRaw = rows[0].map((cell) => cell.toString().trim());
  const headerRow = headerRowRaw.map((cell) => cell.toLowerCase());
  let companyColumnIndex = headerRow.findIndex((value) =>
    value.includes('company') || value.includes('name des unternehmens')
  );
  if (companyColumnIndex === -1) {
    // Fallback to first column if no known header matches
    companyColumnIndex = 0;
  }

  const companyNames = rows
    .slice(1)
    .map((row) => row[companyColumnIndex]?.toString().trim())
    .filter((name) => Boolean(name));

  if (!companyNames.length) {
    warn('No company names found in the spreadsheet after header row.');
  }

  return companyNames;
};

const buildInputForCompany = (companyName) => ({
  companyName,
  targetRoles: DEFAULT_CANONICAL_ROLES,
  roleExpansion: true,
  emailStatus: ['verified'],
  includeDomains: [],
  locations: [],
  includeUnknownFoundedYear: true,
  excludeCatchAllDomains: false,
  maxLeads: 500,
});

const processCompany = async (companyName) => {
  const input = buildInputForCompany(companyName);
  const payload = buildMicroworldsPayload(input);
  const { items, runId } = await runExternalActor(payload);
  const leads = filterLeads(items, input);
  info('Processed company', {
    companyName,
    externalRunId: runId,
    leadCount: leads.length,
  });
  return { companyName, leads, runId };
};

const writeOutputFile = async (results) => {
  const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
  const outputPath = path.resolve(__dirname, `../batch-output-${timestamp}.json`);
  const payload = {
    generatedAt: new Date().toISOString(),
    totalCompanies: results.length,
    totalLeads: results.reduce((sum, record) => sum + record.leads.length, 0),
    results,
  };
  await fs.writeFile(outputPath, JSON.stringify(payload, null, 2), 'utf8');
  info('Batch results written', { outputPath });
  return outputPath;
};

const run = async () => {
  const filePath = process.argv[2]
    ? path.resolve(process.cwd(), process.argv[2])
    : DEFAULT_EXCEL_PATH;

  info('Starting batch run from Excel file', { filePath });

  const workbook = getWorkbook(filePath);
  const companyNames = extractCompanyNames(workbook);

  if (!companyNames.length) {
    warn('No company names discovered. Exiting.');
    return;
  }

  const results = [];
  for (const companyName of companyNames) {
    try {
      const result = await processCompany(companyName);
      results.push(result);
    } catch (err) {
      error('Failed to process company', { companyName, message: err.message });
    }
  }

  if (!results.length) {
    warn('No company runs succeeded.');
    return;
  }

  const outputPath = await writeOutputFile(results);
  info('Batch processing complete', { outputPath });
};

run().catch((err) => {
  error('Batch runner terminated with error', { message: err.message });
  process.exitCode = 1;
});
