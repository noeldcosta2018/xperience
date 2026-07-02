import ExcelJS from "exceljs";
import Papa from "papaparse";

export type ParsedSheet = {
  headers: string[];
  rows: Record<string, string>[];
};

// Parse an uploaded spreadsheet buffer into headers + row objects (keyed by
// header). CSV via papaparse, XLSX via exceljs. First row is the header row.
export async function parseSpreadsheet(
  buffer: Buffer,
  fileName: string,
): Promise<ParsedSheet> {
  if (fileName.toLowerCase().endsWith(".csv")) return parseCsv(buffer);
  return parseXlsx(buffer);
}

function normalizeRow(row: Record<string, unknown>, headers: string[]): Record<string, string> {
  const out: Record<string, string> = {};
  for (const h of headers) out[h] = String(row[h] ?? "").trim();
  return out;
}

function parseCsv(buffer: Buffer): ParsedSheet {
  const result = Papa.parse<Record<string, unknown>>(buffer.toString("utf8"), {
    header: true,
    skipEmptyLines: true,
  });
  const headers = (result.meta.fields ?? []).map((h) => h.trim()).filter(Boolean);
  const rows = result.data
    .map((r) => normalizeRow(r, headers))
    .filter((r) => Object.values(r).some((v) => v !== ""));
  return { headers, rows };
}

// ExcelJS cell values are a union (rich text, hyperlink, formula, date, ...).
function cellToString(value: ExcelJS.CellValue): string {
  if (value == null) return "";
  if (value instanceof Date) return value.toISOString().slice(0, 10);
  if (typeof value === "object") {
    if ("text" in value && typeof value.text === "string") return value.text; // hyperlink
    if ("richText" in value && Array.isArray(value.richText)) {
      return value.richText.map((rt) => rt.text).join("");
    }
    if ("result" in value) return String(value.result ?? ""); // formula
    return "";
  }
  return String(value);
}

async function parseXlsx(buffer: Buffer): Promise<ParsedSheet> {
  const wb = new ExcelJS.Workbook();
  // exceljs accepts a Node Buffer for xlsx.load
  await wb.xlsx.load(buffer as unknown as ExcelJS.Buffer);
  const ws = wb.worksheets[0];
  if (!ws) return { headers: [], rows: [] };

  const headers: string[] = [];
  ws.getRow(1).eachCell((cell, col) => {
    headers[col - 1] = cellToString(cell.value).trim();
  });
  const cleanHeaders = headers.filter(Boolean);

  const rows: Record<string, string>[] = [];
  for (let i = 2; i <= ws.rowCount; i++) {
    const row = ws.getRow(i);
    const obj: Record<string, string> = {};
    let hasValue = false;
    headers.forEach((h, idx) => {
      if (!h) return;
      const s = cellToString(row.getCell(idx + 1).value).trim();
      if (s) hasValue = true;
      obj[h] = s;
    });
    if (hasValue) rows.push(obj);
  }
  return { headers: cleanHeaders, rows };
}
