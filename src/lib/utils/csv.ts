/**
 * CSV serialization utilities hardened against CSV Formula Injection (DDE / Excel).
 */

const FORMULA_PREFIX_REGEX = /^[=+\-@\t\r]/;

export function escapeCsvCell(value: unknown): string {
  if (value === null || value === undefined) {
    return '""';
  }

  let str = String(value);

  // Neutralize spreadsheet formula triggers
  if (FORMULA_PREFIX_REGEX.test(str)) {
    str = `'${str}`;
  }

  // RFC 4180 double-quote escaping
  const escaped = str.replace(/"/g, '""');
  return `"${escaped}"`;
}

export function buildCsvContent(
  headers: string[],
  rows: Array<Array<unknown>>,
  delimiter = ','
): string {
  const headerLine = headers.map((h) => escapeCsvCell(h)).join(delimiter);
  const bodyLines = rows.map((row) =>
    row.map((cell) => escapeCsvCell(cell)).join(delimiter)
  );
  return [headerLine, ...bodyLines].join('\r\n');
}

export function downloadCsv(
  filename: string,
  headers: string[],
  rows: Array<Array<unknown>>,
  delimiter = ','
): void {
  if (typeof window === 'undefined' || typeof document === 'undefined') {
    return;
  }

  const csv = buildCsvContent(headers, rows, delimiter);
  const blob = new Blob(['\uFEFF' + csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);

  const link = document.createElement('a');
  link.setAttribute('href', url);
  link.setAttribute('download', filename.endsWith('.csv') ? filename : `${filename}.csv`);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
