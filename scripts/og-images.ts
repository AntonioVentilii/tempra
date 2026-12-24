// Renders the link preview images, one per language, into static/og/<slug>.png:
// the mark, the name, the tagline from the catalog and the site address.
// Run with `npm run og:images` after changing the tagline, the mark or the colours.
import { mkdirSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { chromium } from '@playwright/test';
import { SUPPORTED_LOCALES } from '#lib/constants/locale.constants.js';
import { SITE_ORIGIN } from '#lib/constants/site.constants.js';
import { t } from '#lib/utils/i18n.utils.js';
import { SHARE_IMAGE_SIZE, shareImagePath } from '#lib/utils/share.utils.js';

const STATIC = resolve('static');
const font = (file: string) =>
	`data:font/woff2;base64,${readFileSync(resolve(STATIC, 'fonts', file)).toString('base64')}`;
const logo = readFileSync(resolve(STATIC, 'logo.svg'), 'utf8');

const html = ({ name, tagline }: { name: string; tagline: string }) => `<!doctype html>
<html><head><meta charset="utf-8" /><style>
@font-face { font-family: Display; src: url(${font('saira-extra-condensed-800.woff2')}); }
@font-face { font-family: Body; src: url(${font('saira.woff2')}); }
body { margin: 0; }
.card { width: ${SHARE_IMAGE_SIZE.width}px; height: ${SHARE_IMAGE_SIZE.height}px; box-sizing: border-box; padding: 0 96px; display: flex;
	align-items: center; gap: 56px; background: #0b0c0f; position: relative; overflow: hidden; }
/* The top rule of a .card, at preview scale: no radius, no gradient, no shadow. */
.card::before { content: ''; position: absolute; left: 0; top: 0; width: 100%; height: 12px; background: #ccff00; }
.logo svg { width: 260px; height: 260px; display: block; }
.name { font-family: Display; font-size: 168px; line-height: 0.9; color: #f4f5f0; letter-spacing: 2px; text-transform: uppercase; }
.tagline { font-family: Body; font-size: 46px; color: #ccff00; margin-top: 18px; }
.host { font-family: Body; font-size: 30px; color: #8a8f98; margin-top: 28px; }
</style></head><body><div class="card">
<div class="logo">${logo}</div>
<div><div class="name">${name}</div><div class="tagline">${tagline}</div><div class="host">${new URL(SITE_ORIGIN).host}</div></div>
</div></body></html>`;

const browser = await chromium.launch();
const page = await browser.newPage({ viewport: SHARE_IMAGE_SIZE });

for (const locale of SUPPORTED_LOCALES) {
	const path = resolve(STATIC, `.${shareImagePath(locale)}`);
	mkdirSync(resolve(path, '..'), { recursive: true });
	await page.setContent(
		html({ name: t({ locale, key: 'app.name' }), tagline: t({ locale, key: 'app.tagline' }) })
	);
	await page.evaluate(() => document.fonts.ready);
	await page.screenshot({ path });
	console.log(path);
}

await browser.close();
