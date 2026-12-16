export const CANONICAL_SITE_ORIGIN = 'https://www.designlila.com';
export const ORGANIZATION_SCHEMA_ID = `${CANONICAL_SITE_ORIGIN}/#organization`;

export function canonicalSiteUrl(path: string): string {
  const normalizedPath = path.startsWith('/') ? path : `/${path}`;
  const canonicalPath =
    normalizedPath === '/' ? '/' : `${normalizedPath.replace(/\/+$/, '')}/`;
  return new URL(canonicalPath, `${CANONICAL_SITE_ORIGIN}/`).href;
}

export function absoluteSeoUrl(value: string | null | undefined): string | null {
  if (!value?.trim()) return null;

  try {
    const url = new URL(value, `${CANONICAL_SITE_ORIGIN}/`);
    return url.protocol === 'https:' ? url.href : null;
  } catch {
    return null;
  }
}

export function schemaDateTime(value: string | null | undefined): string | null {
  const date = value?.trim();
  if (!date) return null;

  const localDateTime = date.match(/^(\d{4}-\d{2}-\d{2})[ T](\d{2}:\d{2})(?::(\d{2}))?$/);
  if (localDateTime) {
    return `${localDateTime[1]}T${localDateTime[2]}:${localDateTime[3] ?? '00'}-05:00`;
  }

  const parsed = new Date(date);
  return Number.isNaN(parsed.getTime()) ? null : parsed.toISOString();
}
