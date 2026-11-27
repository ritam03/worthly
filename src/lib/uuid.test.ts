import { budgetId, newId, uuidV5 } from './uuid';

const DNS_NAMESPACE = '6ba7b810-9dad-11d1-80b4-00c04fd430c8';
const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;

describe('uuidV5', () => {
  it('matches known reference values', () => {
    // Same results as Python's uuid.uuid5(uuid.NAMESPACE_DNS, name)
    expect(uuidV5('www.example.com', DNS_NAMESPACE)).toBe('2ed6657d-e927-568b-95e1-2665a8aea6a2');
    expect(uuidV5('python.org', DNS_NAMESPACE)).toBe('886313e1-3b8a-5372-9b90-0c9aee199e5d');
  });

  it('handles non-ASCII names and long input', () => {
    expect(uuidV5('₹ budget', DNS_NAMESPACE)).toMatch(UUID_PATTERN);
    expect(uuidV5('x'.repeat(1000), DNS_NAMESPACE)).toMatch(UUID_PATTERN);
  });
});

describe('budgetId', () => {
  const user = '0f8fad5b-d9cb-469f-a165-70867728950e';
  const food = '7c9e6679-7425-40de-944b-e07fc1f90ae7';

  it('is the same on every call (every device)', () => {
    expect(budgetId(user, food)).toBe(budgetId(user, food));
    expect(budgetId(user, null)).toBe(budgetId(user, null));
  });

  it('differs per category, per user and for the overall budget', () => {
    expect(budgetId(user, food)).not.toBe(budgetId(user, null));
    expect(budgetId(user, food)).not.toBe(budgetId(food, user));
  });

  it('is a version 5 UUID', () => {
    expect(budgetId(user, food)).toMatch(UUID_PATTERN);
    expect(budgetId(user, food)[14]).toBe('5');
  });
});

describe('newId', () => {
  it('returns unique v4 UUIDs', () => {
    const a = newId();
    expect(a).toMatch(UUID_PATTERN);
    expect(a[14]).toBe('4');
    expect(newId()).not.toBe(a);
  });
});
