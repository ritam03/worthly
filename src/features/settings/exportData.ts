/**
 * "Export all data as CSV" (PRD 5.8): every expense and time entry on this phone, written to a
 * file in the cache folder and handed to Android's share sheet (Drive, Gmail, WhatsApp…).
 * Works offline: the data is local.
 */
import { File, Paths } from 'expo-file-system';
import * as Sharing from 'expo-sharing';

import { db } from '@/db/client';
import { listCategories } from '@/db/repositories/categories';
import { listExpenses } from '@/db/repositories/expenses';
import { listTimeEntries } from '@/db/repositories/timeEntries';
import { buildExportCsv, exportFileName } from '@/domain/csv';
import { toDateString } from '@/domain/dates';

/** The CSV text for everything on this phone (deleted entries are left out). */
export function exportCsv(): { csv: string; rows: number } {
  const names = new Map(
    [
      ...listCategories(db, 'money', { includeArchived: true }),
      ...listCategories(db, 'time', { includeArchived: true }),
    ].map((c) => [c.id, c.name]),
  );
  const name = (id: string) => names.get(id) ?? 'Uncategorized';
  const expenses = listExpenses(db, null);
  const time = listTimeEntries(db, null);
  const csv = buildExportCsv(
    expenses.map((e) => ({
      entryDate: e.entryDate,
      categoryName: name(e.categoryId),
      amountPaise: e.amountPaise,
      note: e.note,
    })),
    time.map((t) => ({
      entryDate: t.entryDate,
      categoryName: name(t.categoryId),
      durationMinutes: t.durationMinutes,
      activity: t.activity,
    })),
  );
  return { csv, rows: expenses.length + time.length };
}

export type ExportResult = { ok: true; rows: number } | { ok: false; message: string };

/** Writes the file and opens the share sheet. Never throws: returns a calm message instead. */
export async function shareExport(): Promise<ExportResult> {
  try {
    const { csv, rows } = exportCsv();
    if (rows === 0) return { ok: false, message: 'Nothing to export yet. Add an entry first.' };
    if (!(await Sharing.isAvailableAsync())) {
      return { ok: false, message: 'Sharing is not available on this phone.' };
    }
    const file = new File(Paths.cache, exportFileName(toDateString(new Date())));
    file.create({ overwrite: true });
    await file.write(csv);
    await Sharing.shareAsync(file.uri, {
      mimeType: 'text/csv',
      dialogTitle: 'Export Worthly data',
    });
    return { ok: true, rows };
  } catch {
    return { ok: false, message: "We couldn't create the export. Please try again." };
  }
}
