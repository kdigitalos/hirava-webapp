function detectDelimiter(sample: string): string {
  const firstLine = sample.split(/\r?\n/)[0] ?? "";
  const commas = (firstLine.match(/,/g) ?? []).length;
  const semis = (firstLine.match(/;/g) ?? []).length;
  const tabs = (firstLine.match(/\t/g) ?? []).length;
  if (semis > commas && semis >= tabs) return ";";
  if (tabs > commas && tabs > semis) return "\t";
  return ",";
}

/** Minimal RFC-style parser (quoted fields; delimiter: comma, semicolon, or tab). */
export function parseCsvGrid(text: string, delimiter: string = ","): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let field = "";
  let i = 0;
  let inQuotes = false;
  const s = text.replace(/^\uFEFF/, "");
  const delim = delimiter;
  while (i < s.length) {
    const c = s[i]!;
    if (inQuotes) {
      if (c === '"') {
        if (s[i + 1] === '"') {
          field += '"';
          i += 2;
          continue;
        }
        inQuotes = false;
        i++;
        continue;
      }
      field += c;
      i++;
      continue;
    }
    if (c === '"') {
      inQuotes = true;
      i++;
      continue;
    }
    if (c === delim) {
      row.push(field);
      field = "";
      i++;
      continue;
    }
    if (c === "\r") {
      i++;
      continue;
    }
    if (c === "\n") {
      row.push(field);
      rows.push(row);
      row = [];
      field = "";
      i++;
      continue;
    }
    field += c;
    i++;
  }
  row.push(field);
  if (row.length > 1 || row[0] !== "") {
    rows.push(row);
  }
  return rows;
}

function normCell(v: string): string {
  return v.replace(/^\uFEFF/, "").trim();
}

const NAME_KEYS = new Set([
  "candidate name",
  "name",
  "full name",
  "employee name",
]);
const EMAIL_KEYS = new Set([
  "email",
  "e-mail",
  "mail",
  "work email",
  "email address",
  "e mail",
  "candidate email",
]);
const ROLE_KEYS = new Set([
  "role",
  "job title",
  "title",
  "position",
  "job role",
]);

export type ParsedImportRow = {
  name: string;
  email: string;
  role: string;
};

function headerIndex(
  headerRow: string[],
  keySet: Set<string>,
): number | undefined {
  const idx = headerRow.findIndex((h) =>
    keySet.has(normCell(h).toLowerCase()),
  );
  return idx >= 0 ? idx : undefined;
}

/**
 * Reads CSV/TSV (header row recommended). Supports Name+Email only (no Role column).
 * Falls back to first three columns as name, email, role when headers are unknown.
 */
export function parseCandidateRowsFromCsv(text: string): ParsedImportRow[] {
  const trimmed = text.trim();
  if (!trimmed) return [];

  const delim = detectDelimiter(trimmed);
  const grid = parseCsvGrid(trimmed, delim);
  if (grid.length === 0) return [];

  const headerCells = grid[0]!.map(normCell);
  const nameI = headerIndex(headerCells, NAME_KEYS);
  const emailI = headerIndex(headerCells, EMAIL_KEYS);
  const roleI = headerIndex(headerCells, ROLE_KEYS);

  let startRow: number;
  let ni: number;
  let ei: number;
  let ri: number;

  if (nameI !== undefined && emailI !== undefined) {
    ni = nameI;
    ei = emailI;
    ri = roleI ?? -1;
    startRow = 1;
  } else {
    ni = 0;
    ei = 1;
    ri = 2;
    startRow = 0;
  }

  const out: ParsedImportRow[] = [];
  for (let r = startRow; r < grid.length; r++) {
    const row = grid[r]!;
    const name = normCell(row[ni] ?? "");
    const email = normCell(row[ei] ?? "");
    const role = ri >= 0 ? normCell(row[ri] ?? "") : "";
    if (!name && !email && !role) continue;
    out.push({ name, email, role });
  }
  return out;
}
