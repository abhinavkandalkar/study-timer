import {
  DEFAULT_SUBJECTS,
  MIN_SESSION_DURATION_MS,
  STORAGE_KEYS,
  normalizeSubject,
  normalizeSubjectKey,
} from './models';

describe('core models & constants', () => {
  it('defines a 1-minute minimum session duration in milliseconds', () => {
    expect(MIN_SESSION_DURATION_MS).toBe(60_000);
  });

  it('defines default starter subjects including Math and Physics', () => {
    expect(DEFAULT_SUBJECTS).toEqual(['Math', 'Physics']);
  });

  it('defines versioned localStorage keys', () => {
    expect(STORAGE_KEYS).toEqual({
      SESSIONS: 'study-timer:v1:sessions',
      ACTIVE_SESSION: 'study-timer:v1:active-session',
      SUBJECTS: 'study-timer:v1:subjects',
    });
  });

  describe('normalizeSubject', () => {
    it('trims leading and trailing whitespace while preserving casing', () => {
      expect(normalizeSubject('  Math  ')).toBe('Math');
      expect(normalizeSubject('\tOrganic Chemistry\n')).toBe('Organic Chemistry');
    });

    it('returns an empty string for blank or whitespace-only inputs', () => {
      expect(normalizeSubject('')).toBe('');
      expect(normalizeSubject('   \t  ')).toBe('');
    });
  });

  describe('normalizeSubjectKey', () => {
    it('trims whitespace and lowercases for case-insensitive grouping', () => {
      expect(normalizeSubjectKey('  Math  ')).toBe('math');
      expect(normalizeSubjectKey('PHYSICS')).toBe('physics');
      expect(normalizeSubjectKey('math')).toBe('math');
    });

    it('returns an empty string for blank or whitespace-only inputs', () => {
      expect(normalizeSubjectKey('')).toBe('');
      expect(normalizeSubjectKey('   ')).toBe('');
    });
  });
});
