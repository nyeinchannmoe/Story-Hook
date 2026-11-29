const CLOUDINARY_BASE_URL_ENV = 'VITE_CLOUDINARY_BASE_URL';

let missingBaseUrlWarned = false;

type ViteEnvMeta = ImportMeta & {
  readonly env: {
    readonly VITE_CLOUDINARY_BASE_URL?: string;
  };
};

function readProcessEnv(name: string): string | undefined {
  // Avoid a bare `process` reference so the browser app tsconfig
  // does not need Node types; Edge/Node runtimes still expose it.
  const runtimeProcess = (
    globalThis as typeof globalThis & {
      process?: { env?: Record<string, string | undefined> };
    }
  ).process;
  const value = runtimeProcess?.env?.[name];
  return typeof value === 'string' ? value : undefined;
}

function readEnvValue(): string {
  // Keep the static `.VITE_CLOUDINARY_BASE_URL` access so Vite inlines it.
  const fromImportMeta = (import.meta as ViteEnvMeta).env
    .VITE_CLOUDINARY_BASE_URL;
  const fromProcess = readProcessEnv(CLOUDINARY_BASE_URL_ENV);

  return (fromImportMeta ?? fromProcess ?? '').trim();
}

/** Trimmed Cloudinary upload base URL without a trailing slash. */
export function getCloudinaryBaseUrl(): string {
  return readEnvValue().replace(/\/+$/, '');
}

function isAbsoluteHttpUrl(value: string): boolean {
  try {
    const parsed = new URL(value);
    return parsed.protocol === 'http:' || parsed.protocol === 'https:';
  } catch {
    return false;
  }
}

/**
 * Builds a full Cloudinary image URL from a filename stored in data files.
 * Absolute http(s) URLs and site-relative paths (`/...`) pass through unchanged.
 * Returns `undefined` for empty values or when the base URL env var is missing
 * for a filename-only reference.
 */
export function getImageUrl(
  filename: string | null | undefined,
): string | undefined {
  const trimmed = filename?.trim() ?? '';
  if (!trimmed) return undefined;

  if (isAbsoluteHttpUrl(trimmed) || trimmed.startsWith('/')) {
    return trimmed;
  }

  const baseUrl = getCloudinaryBaseUrl();
  if (!baseUrl) {
    if (!missingBaseUrlWarned) {
      missingBaseUrlWarned = true;
      console.warn(
        `[images] ${CLOUDINARY_BASE_URL_ENV} is not set; cannot resolve image filenames.`,
      );
    }
    return undefined;
  }

  const path = trimmed.replace(/^\/+/, '');
  return `${baseUrl}/${path}`;
}
