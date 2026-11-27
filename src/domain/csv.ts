/**
 * CSV export (PRD 5.8): every expense and time entry in one file that opens in Sheets or Excel.
 * Pure functions; money stays integer until it is written as text ("120.50"), never a float.
 */

/** Rupees as plain text for spreadsheets: 12050 → "120.50" (no ₹, no grouping, no float). */
export function paiseToCsvAmount(paise: number): string {
  const sign = paise < 0 ? '-' : '';
  const abs = Math.abs(paise);
  return `${sign}${Math.floor(abs / 100)}.${String(abs % 100).padStart(2, '0')}`;
}

/**
 * One CSV field (RFC 4180): quoted when it holds a comma, quote or line break, quotes doubled.
 * A text cell starting with = + - @ (or a tab or carriage return) gets a leading apostrophe,
 * so a note like "=HYPERLINK(...)" cannot run as a formula when the file is opened (CSV
 * injection). Numbers are passed as numbers and left alone.
 */
export function csvField(value: string | number | null | undefined): string {
  if (value === null || value === undefined) return '';
  if (typeof value === 'number') return String(value);
  const safe = /^[=+\-@\t\r]/.test(value) ? `'${value}` : value;
  return /[",\r\n]/.test(safe) ? `"${safe.replace(/"/g, '""')}"` : safe;
}

export function csvLine(fields: (string | number | null | undefined)[]): string {
  return fields.map(csvField).join(',');
}

export type ExportExpense = {
  entryDate: string;
  categoryName: string;
  amountPaise: number;
  note: string | null;
};
export type ExportTimeEntry = {
  entryDate: string;
  categoryName: string;
  durationMinutes: number;
  activity: string | null;
};

export const CSV_HEADER = ['type', 'date', 'category', 'amount_inr', 'duration_minutes', 'note'];

/**
 * The whole export: a header, then expenses and time entries together, oldest day first.
 * CRLF line ends (what Excel expects) and a BOM so ₹ and other non-ASCII text open correctly.
 */
export function buildExportCsv(expenses: ExportExpense[], time: ExportTimeEntry[]): string {
  const rows = [
    ...expenses.map((e) => ({
      date: e.entryDate,
      line: csvLine([
        'expense',
        e.entryDate,
        e.categoryName,
        paiseToCsvAmount(e.amountPaise),
        null,
        e.note,
      ]),
    })),
    ...time.map((t) => ({
      date: t.entryDate,
      line: csvLine(['time', t.entryDate, t.categoryName, null, t.durationMinutes, t.activity]),
    })),
  ].sort((a, b) => a.date.localeCompare(b.date));
  return `﻿${[csvLine(CSV_HEADER), ...rows.map((r) => r.line)].join('\r\n')}\r\n`;
}

/** "worthly-export-2026-11-28.csv". */
export function exportFileName(today: string): string {
  return `worthly-export-${today}.csv`;
}
