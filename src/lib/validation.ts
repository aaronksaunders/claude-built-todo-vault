export const MAX_IMAGE_BYTES = 5 * 1024 * 1024;
export const ALLOWED_MIME = ['image/jpeg', 'image/png', 'image/webp'] as const;

/** Remove control characters and trim. No HTML stripping: text is only ever rendered as text, and the
 *  regex approach is bypassable while mangling legitimate input such as "x<5 and y>3". */
export function sanitizeText(input: string): string {
  return input
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, '')
    .trim();
}

export function validateTodoInput(title: string, description?: string): string | null {
  const t = sanitizeText(title);
  if (!t) return 'Title is required';
  if (t.length > 200) return 'Title must be 200 characters or fewer';
  if (description && sanitizeText(description).length > 5000) return 'Description is too long';
  return null;
}

export function validateImage(mime: string | undefined | null, size: number | undefined | null): string | null {
  if (!mime || !(ALLOWED_MIME as readonly string[]).includes(mime)) return 'Only JPG, PNG or WebP images are allowed';
  if (size != null && size > MAX_IMAGE_BYTES) return 'Image must be 5 MB or smaller';
  return null;
}

export function validateEmailPassword(email: string, password: string): string | null {
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) return 'Enter a valid email address';
  if (password.length < 8) return 'Password must be at least 8 characters';
  return null;
}

export function extForMime(mime: string): string {
  return mime === 'image/png' ? 'png' : mime === 'image/webp' ? 'webp' : 'jpg';
}
