import { escapeHtml, stripTags, sanitizeUserContent } from '@/lib/utils/sanitize';

describe('sanitize', () => {
  it('escapes HTML special chars', () => {
    expect(escapeHtml('<b>hi</b>')).toBe('&lt;b&gt;hi&lt;/b&gt;');
    expect(escapeHtml(`"a"&'b'`)).toBe('&quot;a&quot;&amp;&#39;b&#39;');
  });

  it('strips tags', () => {
    expect(stripTags('<script>alert(1)</script>hello')).toBe('alert(1)hello');
  });

  it('sanitizeUserContent neutralises script payloads', () => {
    const out = sanitizeUserContent('<img src=x onerror=alert(1)>');
    expect(out).not.toContain('<');
    expect(out).not.toContain('onerror');
  });

  it('sanitizeUserContent truncates oversized input', () => {
    const huge = 'x'.repeat(20_000);
    expect(sanitizeUserContent(huge, 100)).toHaveLength(100);
  });
});
