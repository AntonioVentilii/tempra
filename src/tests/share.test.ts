import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
	shareImagePath,
	shareLocale,
	shareMeta,
	sharePage,
	shareSlug
} from '#lib/utils/share.utils.js';

describe('share addresses', () => {
	it('gives each language a lowercase segment and reads it back', () => {
		assert.equal(shareSlug('pt-BR'), 'pt-br');
		assert.equal(shareLocale('pt-br'), 'pt-BR');
		assert.equal(shareLocale('en'), 'en');
		assert.equal(shareLocale('coach'), undefined);
		assert.equal(shareImagePath('pt-BR'), '/og/pt-br.png');
	});
});

describe('share tags', () => {
	it('are written in the language of the page, with absolute URLs', () => {
		const meta = shareMeta({ locale: 'en', path: '/en' });

		assert.match(meta, /property="og:title" content="Tempra · Clear head under fatigue"/);
		assert.match(meta, /property="og:url" content="https:\/\/tempra\.training\/en"/);
		assert.match(meta, /property="og:image" content="https:\/\/tempra\.training\/og\/en\.png"/);
		assert.match(meta, /property="og:locale" content="en_GB"/);
	});

	it('default to the Italian copy at the site root', () => {
		const meta = shareMeta({ locale: 'it' });

		assert.match(meta, /property="og:title" content="Tempra · Testa lucida sotto fatica"/);
		assert.match(meta, /property="og:url" content="https:\/\/tempra\.training\/"/);
	});

	it('stay one well-formed tag per line in every language', () => {
		for (const locale of ['it', 'en', 'pt-BR'] as const) {
			for (const line of shareMeta({ locale }).split('\n')) {
				assert.match(line.trim(), /^<meta (name|property)="[^"]+" content="[^"<>]*" \/>$/);
			}
		}
	});
});

describe('share page', () => {
	it('saves the language the app reads and opens the home', () => {
		const page = sharePage({ locale: 'pt-BR' });

		assert.match(page, /<html lang="pt-BR">/);
		assert.match(page, /localStorage\.setItem\("tempra\.locale", "\\"pt-BR\\""\)/);
		assert.match(page, /localStorage\.setItem\("tempra\.analytics\.entry", "\\"share\\""\)/);
		assert.match(page, /location\.replace\('\/'\)/);
	});
});
