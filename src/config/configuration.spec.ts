import { withDatabasePoolSettings } from './configuration';

describe('withDatabasePoolSettings', () => {
  it('adds connection_limit and statement/lock timeouts', () => {
    const url = withDatabasePoolSettings(
      'postgresql://u:p@localhost:5432/db?schema=public',
      {
        connectionLimit: 8,
        statementTimeoutMs: 10_000,
        lockTimeoutMs: 3_000,
      },
    );
    const parsed = new URL(url);
    expect(parsed.searchParams.get('connection_limit')).toBe('8');
    expect(parsed.searchParams.get('pool_timeout')).toBe('10');
    expect(parsed.searchParams.get('options')).toContain('statement_timeout=10000');
    expect(parsed.searchParams.get('options')).toContain('lock_timeout=3000');
  });

  it('does not override existing options', () => {
    const url = withDatabasePoolSettings(
      'postgresql://u:p@localhost:5432/db?connection_limit=3&options=-c%20statement_timeout%3D1',
      {
        connectionLimit: 8,
        statementTimeoutMs: 10_000,
        lockTimeoutMs: 3_000,
      },
    );
    const parsed = new URL(url);
    expect(parsed.searchParams.get('connection_limit')).toBe('3');
    expect(parsed.searchParams.get('options')).toBe('-c statement_timeout=1');
  });
});
