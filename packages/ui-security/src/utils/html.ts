import DOMPurify from 'dompurify';

const formatting = ['p', 'br', 'strong', 'em', 'u', 'a', 'ul', 'ol', 'li', 'b', 'i'];

// Both HTML APIs use the same ceiling. Callers can restrict it further.
export function sanitizeMarkup(html: string, allowedTags = formatting): string {
  if (!html || typeof html !== 'string' || typeof window === 'undefined' ||
      typeof document === 'undefined' || !DOMPurify.isSupported) return '';

  const tags = formatting.filter(tag => allowedTags.includes(tag));
  return DOMPurify.sanitize(html, {
    ALLOWED_TAGS: tags,
    ALLOWED_ATTR: tags.includes('a') ? ['href', 'title'] : [],
    ALLOW_DATA_ATTR: false,
    ALLOW_ARIA_ATTR: false,
  });
}
