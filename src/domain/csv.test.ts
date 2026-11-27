import { buildExportCsv, csvField, exportFileName, paiseToCsvAmount } from './csv';

describe('paiseToCsvAmount', () => {
  it.each([
    [0, '0.00'],
    [5, '0.05'],
    [12050, '120.50'],
    [12345600, '123456.00'],
    [-150, '-1.50'],
  ])('%i → %s', (paise, text) => expect(paiseToCsvAmount(paise)).toBe(text));
});

describe('csvField', () => {
  it('quotes commas, quotes and line breaks', () => {
    expect(csvField('Chai')).toBe('Chai');
    expect(csvField('Lunch, with team')).toBe('"Lunch, with team"');
    expect(csvField('The "good" one')).toBe('"The ""good"" one"');
    expect(csvField('two\nlines')).toBe('"two\nlines"');
    expect(csvField(null)).toBe('');
    expect(csvField(45)).toBe('45');
  });

  it('neutralises spreadsheet formulas in text (CSV injection)', () => {
    expect(csvField('=HYPERLINK("http://x")')).toBe(`"'=HYPERLINK(""http://x"")"`);
    expect(csvField('+91 call')).toBe("'+91 call");
    expect(csvField('-5 refund')).toBe("'-5 refund");
    expect(csvField('@home')).toBe("'@home");
  });
});

describe('buildExportCsv', () => {
  it('writes one sorted file with a BOM and CRLF line ends', () => {
    const csv = buildExportCsv(
      [{ entryDate: '2026-11-28', categoryName: 'Food', amountPaise: 12050, note: 'Lunch, team' }],
      [{ entryDate: '2026-11-27', categoryName: 'Sleep', durationMinutes: 450, activity: null }],
    );
    expect(csv.startsWith('﻿')).toBe(true);
    expect(csv.slice(1).split('\r\n')).toEqual([
      'type,date,category,amount_inr,duration_minutes,note',
      'time,2026-11-27,Sleep,,450,',
      'expense,2026-11-28,Food,120.50,,"Lunch, team"',
      '',
    ]);
  });

  it('names the file with the day', () => {
    expect(exportFileName('2026-11-28')).toBe('worthly-export-2026-11-28.csv');
  });
});
