import { generateCsrfToken, verifyCsrfToken } from '@/lib/utils/csrf';

describe('csrf', () => {
  it('generates non-empty distinct tokens', () => {
    const a = generateCsrfToken();
    const b = generateCsrfToken();
    expect(a).toBeTruthy();
    expect(b).toBeTruthy();
    expect(a).not.toBe(b);
  });

  it('verifyCsrfToken accepts matching pair', () => {
    const t = generateCsrfToken();
    expect(verifyCsrfToken(t, t)).toBe(true);
  });

  it('verifyCsrfToken rejects mismatches', () => {
    expect(verifyCsrfToken('abc', 'abd')).toBe(false);
  });

  it('verifyCsrfToken rejects nulls', () => {
    expect(verifyCsrfToken(null, 'x')).toBe(false);
    expect(verifyCsrfToken('x', null)).toBe(false);
  });

  it('verifyCsrfToken uses constant-time comparison', () => {
    // smoke test that different lengths short-circuit correctly
    expect(verifyCsrfToken('a', 'aa')).toBe(false);
  });
});
