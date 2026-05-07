/**
 * Server-safe HTML sanitizer for user-supplied rich text.
 *
 * Strips tags entirely rather than allow-listing; the trade-off is that
 * collaborators can't post HTML, but we don't have to maintain a tag/attr
 * allowlist as XSS techniques evolve. Use this on any user content that gets
 * rendered with `dangerouslySetInnerHTML` or piped into an iframe srcdoc.
 *
 * For real rich-text rendering, swap in DOMPurify on the client.
 */

const HTML_ESCAPE: Record<string, string> = {
  '&': '&amp;',
  '<': '&lt;',
  '>': '&gt;',
  '"': '&quot;',
  "'": '&#39;',
};

export function escapeHtml(input: string): string {
  return input.replace(/[&<>"']/g, (c) => HTML_ESCAPE[c]);
}

export function stripTags(input: string): string {
  return input.replace(/<[^>]*>/g, '');
}

export function sanitizeUserContent(input: string, maxLen = 10_000): string {
  const truncated = input.slice(0, maxLen);
  return escapeHtml(stripTags(truncated));
}
