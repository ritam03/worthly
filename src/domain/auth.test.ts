import {
  authErrorMessage,
  isValidEmail,
  normalizeEmail,
  passwordStrength,
  sanitizeCode,
} from './auth';

describe('email', () => {
  it('normalizes case and spaces', () => {
    expect(normalizeEmail('  Ritam@Mail.COM ')).toBe('ritam@mail.com');
  });

  it.each([
    ['a@b.co', true],
    [' name.surname+tag@gmail.com ', true],
    ['a@b', false],
    ['a b@c.com', false],
    ['@c.com', false],
    ['', false],
  ])('%p valid = %p', (email, valid) => {
    expect(isValidEmail(email)).toBe(valid);
  });
});

describe('passwordStrength', () => {
  it.each([
    ['', 0, '', false],
    ['abc1', 1, 'Too short', false],
    ['abcdefgh', 1, 'Weak', false],
    ['12345678', 1, 'Weak', false],
    ['abcdefg1', 2, 'Fair', true],
    ['Abcdefg1', 3, 'Good', true],
    ['abcdefg1!', 3, 'Good', true],
    ['Abcdefg1!', 4, 'Strong', true],
    ['correcthorse9battery', 3, 'Good', true],
  ] as const)('%p → %i %s', (password, score, label, acceptable) => {
    expect(passwordStrength(password)).toMatchObject({ score, label, acceptable });
  });

  it('says what is missing', () => {
    expect(passwordStrength('abcdefgh').hint).toBe('Add a number');
    expect(passwordStrength('12345678').hint).toBe('Add a letter');
    expect(passwordStrength('Abcdefg1!').hint).toBeNull();
  });
});

describe('sanitizeCode', () => {
  it('keeps the first 6 digits of whatever was typed or pasted', () => {
    expect(sanitizeCode('123 456')).toBe('123456');
    expect(sanitizeCode('12-34-56-78')).toBe('123456');
    expect(sanitizeCode('ab1')).toBe('1');
  });
});

describe('authErrorMessage', () => {
  it('is specific where safe and generic where needed', () => {
    expect(authErrorMessage({ code: 'invalid_credentials' })).toBe(
      'Email or password is incorrect.',
    );
    expect(authErrorMessage({ code: 'otp_expired' })).toMatch(/expired or is incorrect/);
    expect(authErrorMessage({ code: 'over_email_send_rate_limit' })).toMatch(/wait a minute/);
    expect(authErrorMessage({ status: 429 })).toMatch(/wait a minute/);
    expect(authErrorMessage({ message: 'TypeError: Network request failed' })).toMatch(/offline/);
    expect(authErrorMessage({ code: 'something_new', status: 500 })).toBe(
      'Something went wrong. Please try again.',
    );
  });
});
