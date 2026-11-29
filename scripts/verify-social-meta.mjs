/**
 * Local verification of social meta generation against stories.json.
 * Run: node scripts/verify-social-meta.mjs
 */
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { loadLocalEnv } from './load-env.mjs';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
loadLocalEnv(root);

const stories = JSON.parse(
  readFileSync(join(root, 'src/data/stories.json'), 'utf8'),
);

const ORIGIN = 'https://story-hook.vercel.app';
const SAMPLE = '2b7121c4-ee9f-4350-89a0-38135affdb0d';
const APP_NAME = 'Story Hook';
const OG_DESCRIPTION_MAX = 200;
const DEFAULT_OG_IMAGE_PATH = '/og-default.png';

function truncateForOg(text, maxLength = OG_DESCRIPTION_MAX) {
  const cleaned = text.replace(/\s+/g, ' ').trim();
  if (cleaned.length <= maxLength) return cleaned;
  return `${cleaned.slice(0, maxLength).trim()}…`;
}

function isAbsoluteHttpUrl(url) {
  try {
    const parsed = new URL(url);
    return parsed.protocol === 'http:' || parsed.protocol === 'https:';
  } catch {
    return false;
  }
}

function getCloudinaryBaseUrl() {
  return String(process.env.VITE_CLOUDINARY_BASE_URL || '')
    .trim()
    .replace(/\/+$/, '');
}

function getImageUrl(filename) {
  const trimmed = filename?.trim() ?? '';
  if (!trimmed) return undefined;
  if (isAbsoluteHttpUrl(trimmed) || trimmed.startsWith('/')) return trimmed;
  const baseUrl = getCloudinaryBaseUrl();
  if (!baseUrl) return undefined;
  return `${baseUrl}/${trimmed.replace(/^\/+/, '')}`;
}

function resolveShareImage(coverPhoto, origin = ORIGIN) {
  const trimmed = coverPhoto?.trim() ?? '';
  if (!trimmed) return `${origin}${DEFAULT_OG_IMAGE_PATH}`;
  const resolved = getImageUrl(trimmed);
  if (resolved && isAbsoluteHttpUrl(resolved)) return resolved;
  if (resolved?.startsWith('/')) return `${origin}${resolved}`;
  if (trimmed.startsWith('/')) return `${origin}${trimmed}`;
  return `${origin}${DEFAULT_OG_IMAGE_PATH}`;
}

function buildMeta(story) {
  const dramaTitle = story.title.trim();
  const mmTitle = story.mmTitle?.trim();
  const synopsis = (story.story || '').replace(/\s+/g, ' ').trim();
  const descriptionSource =
    mmTitle && mmTitle !== dramaTitle
      ? synopsis
        ? `${mmTitle} - ${dramaTitle}. ${synopsis}`
        : `${mmTitle} - ${dramaTitle} drama synopsis, cast, country, rating and episode information.`
      : synopsis;

  return {
    title: `${dramaTitle} | ${APP_NAME}`,
    description: truncateForOg(descriptionSource),
    image: resolveShareImage(story.coverPhoto),
    url: `${ORIGIN}/detail/${story.uuid}`,
    type: 'article',
    siteName: APP_NAME,
    canonical: `${ORIGIN}/detail/${story.uuid}`,
  };
}

const story = stories.find((s) => s.uuid === SAMPLE);
if (!story) {
  console.error('FAIL: sample UUID missing from stories.json');
  process.exit(1);
}

const meta = buildMeta(story);
const checks = [
  meta.title.endsWith(`| ${APP_NAME}`),
  meta.description.length > 0 && meta.description.length <= 201,
  /^https?:\/\//i.test(meta.image),
  meta.url === `${ORIGIN}/detail/${SAMPLE}`,
  meta.canonical === meta.url,
  meta.type === 'article',
  meta.siteName === APP_NAME,
  meta.description.includes('စာချုပ်ဝင် မင်းသမီး') ||
    meta.description.includes('Perfect Crown'),
];

console.log(JSON.stringify(meta, null, 2));
if (checks.every(Boolean)) {
  console.log('PASS: sample drama social meta looks valid');
} else {
  console.error('FAIL: meta validation checks failed', checks);
  process.exit(1);
}

console.log(
  'og-default present:',
  readFileSync(join(root, 'public/og-default.png')).length > 0,
);
