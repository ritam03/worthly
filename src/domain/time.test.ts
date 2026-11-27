import {
  dayProgress,
  minutesToFields,
  overDayMessage,
  savedTimeMessage,
  stepDuration,
  sumMinutes,
  timeErrors,
} from './time';

describe('timeErrors', () => {
  const today = '2026-11-28';
  const valid = { hours: '1', minutes: '30', categoryId: 'learning', entryDate: today };

  it('accepts a valid entry, including a past day and minutes only', () => {
    expect(timeErrors(valid, today)).toEqual({});
    expect(
      timeErrors({ ...valid, hours: '', minutes: '45', entryDate: '2026-01-01' }, today),
    ).toEqual({});
  });
  it('requires a duration from 1 minute to 24 hours', () => {
    expect(timeErrors({ ...valid, hours: '', minutes: '' }, today).duration).toBe(
      'Enter how long it took',
    );
    expect(timeErrors({ ...valid, hours: '24', minutes: '1' }, today).duration).toMatch(/24 hours/);
    expect(timeErrors({ ...valid, hours: '24', minutes: '' }, today)).toEqual({});
    expect(timeErrors({ ...valid, minutes: '75' }, today).duration).toMatch(/0 to 59/);
  });
  it('requires a category and refuses future days', () => {
    expect(timeErrors({ ...valid, categoryId: null }, today).category).toBe('Pick a category');
    expect(timeErrors({ ...valid, entryDate: '2026-11-29' }, today).date).toBeDefined();
  });
});

describe('minutesToFields and stepDuration', () => {
  it('splits minutes into fields', () => {
    expect(minutesToFields(150)).toEqual({ hours: '2', minutes: '30' });
    expect(minutesToFields(45)).toEqual({ hours: '', minutes: '45' });
    expect(minutesToFields(120)).toEqual({ hours: '2', minutes: '0' });
    expect(minutesToFields(0)).toEqual({ hours: '', minutes: '' });
  });
  it('steps and clamps between 0 and 24 hours', () => {
    expect(stepDuration('1', '50', 15)).toEqual({ hours: '2', minutes: '5' });
    expect(stepDuration('', '10', -15)).toEqual({ hours: '', minutes: '' });
    expect(stepDuration('23', '30', 60)).toEqual({ hours: '24', minutes: '0' });
    expect(stepDuration('x', '', 30)).toEqual({ hours: '', minutes: '30' });
  });
});

describe('dayProgress (24h check)', () => {
  it('fills the ring and says what is left', () => {
    expect(dayProgress(720)).toEqual({ fraction: 0.5, over: false, leftMinutes: 720 });
  });
  it('flags a day over 24 hours and clamps the ring', () => {
    expect(dayProgress(1500)).toEqual({ fraction: 1, over: true, leftMinutes: 0 });
    expect(dayProgress(1440).over).toBe(false);
  });
});

describe('messages and totals', () => {
  it('writes calm, specific copy', () => {
    expect(savedTimeMessage(45, 'Eating')).toBe('Saved 45m · Eating');
    expect(overDayMessage(true)).toBe("That's more than 24 hours today. Check your entries.");
    expect(overDayMessage(false)).toMatch(/this day/);
  });
  it('adds minutes', () => {
    expect(sumMinutes([{ durationMinutes: 30 }, { durationMinutes: 90 }])).toBe(120);
  });
});
