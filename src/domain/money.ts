/**
 * Money helpers. Money is always an integer number of paise (₹1 = 100 paise),
 * never floating-point rupees (ADR-6).
 */

/** Largest amount a single entry may hold: ₹99,99,999.99 (matches the DB CHECK). */
export const MAX_AMOUNT_PAISE = 999_999_999;

function assertInteger(value: number, name: string): void {
  if (!Number.isSafeInteger(value)) {
    throw new RangeError(`${name} must be a safe integer, got ${value}`);
  }
}

/**
 * Groups a string of digits the Indian way: last 3 digits, then groups of 2.
 * "12345600" → "1,23,45,600". Written by hand on purpose (we do not rely on Intl).
 */
function groupIndian(digits: string): string {
  if (digits.length <= 3) return digits;
  const lastThree = digits.slice(-3);
  let rest = digits.slice(0, -3);
  const groups: string[] = [];
  while (rest.length > 2) {
    groups.unshift(rest.slice(-2));
    rest = rest.slice(0, -2);
  }
  if (rest.length > 0) groups.unshift(rest);
  return `${groups.join(',')},${lastThree}`;
}

/**
 * Formats paise as Indian rupees.
 * 0 → "₹0", 18000 → "₹180", 18050 → "₹180.50", 12345600 → "₹1,23,456", -18000 → "-₹180".
 * Decimals are shown only when the paise part is not zero.
 */
export function formatInr(paise: number): string {
  assertInteger(paise, 'paise');
  const sign = paise < 0 ? '-' : '';
  const abs = Math.abs(paise);
  const rupees = Math.floor(abs / 100);
  const remainder = abs % 100;
  const decimals = remainder === 0 ? '' : `.${String(remainder).padStart(2, '0')}`;
  return `${sign}₹${groupIndian(String(rupees))}${decimals}`;
}

const AMOUNT_PATTERN = /^(\d*)(?:\.(\d{1,2}))?$/;

/**
 * Parses what a user typed into paise.
 * Accepts "180", "180.5", "1,234.50", "₹ 99", ".5".
 * Returns null for empty input, negatives, zero, letters, more than 2 decimals,
 * or more than MAX_AMOUNT_PAISE.
 */
export function parseRupeesToPaise(input: string): number | null {
  const cleaned = input.trim().replace(/^₹/, '').replace(/[\s,]/g, '');
  const match = AMOUNT_PATTERN.exec(cleaned);
  if (!match) return null;

  const intPart = (match[1] ?? '').replace(/^0+(?=\d)/, '');
  const fracPart = match[2] ?? '';
  if (intPart === '' && fracPart === '') return null;
  // More than 7 rupee digits is always over the limit; checking length first keeps
  // the arithmetic below inside safe-integer range.
  if (intPart.length > 7) return null;

  const paise = Number(intPart || '0') * 100 + Number(fracPart.padEnd(2, '0'));
  if (paise <= 0 || paise > MAX_AMOUNT_PAISE) return null;
  return paise;
}

/** Formats minutes as a duration: 150 → "2h 30m", 45 → "45m", 120 → "2h", 0 → "0m". */
export function formatDuration(minutes: number): string {
  assertInteger(minutes, 'minutes');
  if (minutes < 0) throw new RangeError(`minutes must not be negative, got ${minutes}`);
  const hours = Math.floor(minutes / 60);
  const mins = minutes % 60;
  if (hours === 0) return `${mins}m`;
  if (mins === 0) return `${hours}h`;
  return `${hours}h ${mins}m`;
}
