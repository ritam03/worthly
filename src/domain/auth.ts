/**
 * Pure auth rules shared by the sign-up, sign-in and reset screens. The server enforces the same
 * password policy (supabase/config.jsonc: minimum 8 characters, letters and digits).
 */

export const MIN_PASSWORD_LENGTH = 8;
export const CODE_LENGTH = 6;
export const RESEND_COOLDOWN_SECONDS = 30;

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

/** Trims and lower-cases, so " Ritam@Mail.com " and "ritam@mail.com" are the same account. */
export function normalizeEmail(input: string): string {
  return input.trim().toLowerCase();
}

export function isValidEmail(input: string): boolean {
  return EMAIL_PATTERN.test(normalizeEmail(input));
}

export type PasswordStrength = {
  /** 0 (empty) to 4 (strong). */
  score: 0 | 1 | 2 | 3 | 4;
  label: 'Too short' | 'Weak' | 'Fair' | 'Good' | 'Strong' | '';
  /** Meets the server policy: 8+ characters with at least one letter and one digit. */
  acceptable: boolean;
  /** What to add next, or null when nothing is missing. */
  hint: string | null;
};

export function passwordStrength(password: string): PasswordStrength {
  if (password.length === 0) return { score: 0, label: '', acceptable: false, hint: null };
  const hasLetter = /[A-Za-z]/.test(password);
  const hasDigit = /\d/.test(password);
  const hasMixedCase = /[a-z]/.test(password) && /[A-Z]/.test(password);
  const hasSymbol = /[^A-Za-z0-9]/.test(password);

  if (password.length < MIN_PASSWORD_LENGTH) {
    return {
      score: 1,
      label: 'Too short',
      acceptable: false,
      hint: `Use at least ${MIN_PASSWORD_LENGTH} characters`,
    };
  }
  if (!hasLetter || !hasDigit) {
    return {
      score: 1,
      label: 'Weak',
      acceptable: false,
      hint: hasLetter ? 'Add a number' : 'Add a letter',
    };
  }
  const extras = [hasMixedCase, hasSymbol, password.length >= 12].filter(Boolean).length;
  if (extras >= 2) return { score: 4, label: 'Strong', acceptable: true, hint: null };
  if (extras === 1)
    return {
      score: 3,
      label: 'Good',
      acceptable: true,
      hint: hasSymbol ? 'Longer is even better' : 'Add a symbol for extra strength',
    };
  return { score: 2, label: 'Fair', acceptable: true, hint: 'Add a capital letter or a symbol' };
}

/** Keeps only digits, at most CODE_LENGTH of them (handles pasted "123 456"). */
export function sanitizeCode(input: string): string {
  return input.replace(/\D/g, '').slice(0, CODE_LENGTH);
}

/**
 * Friendly, specific where safe and generic where needed (UX_FLOWS 4.9). Never reveals whether an
 * email has an account. `code` is Supabase's AuthError code; `status` its HTTP status.
 */
export function authErrorMessage(error: {
  code?: string;
  status?: number;
  message?: string;
}): string {
  switch (error.code) {
    case 'invalid_credentials':
      return 'Email or password is incorrect.';
    case 'email_not_confirmed':
      return 'Please confirm your email first. We can send you a new code.';
    case 'weak_password':
      return 'Choose a stronger password: at least 8 characters with letters and numbers.';
    case 'same_password':
      return 'Your new password must be different from the old one.';
    case 'otp_expired':
      return 'That code has expired or is incorrect. Request a new one and try again.';
    case 'over_email_send_rate_limit':
    case 'over_request_rate_limit':
      return 'Too many attempts. Please wait a minute and try again.';
    case 'email_address_invalid':
      return 'Please enter a valid email address.';
    case 'signup_disabled':
      return 'New sign-ups are paused right now. Please try again later.';
    case 'user_banned':
      return 'This account is not available. Please contact support.';
  }
  if (error.status === 0 || /network|fetch/i.test(error.message ?? '')) {
    return "You're offline. Connect to the internet and try again.";
  }
  if (error.status === 429) return 'Too many attempts. Please wait a minute and try again.';
  return 'Something went wrong. Please try again.';
}
