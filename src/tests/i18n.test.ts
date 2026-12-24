import { en } from '#lib/constants/messages/en.js';
import { it as itCatalog } from '#lib/constants/messages/it.js';
import { ptBR } from '#lib/constants/messages/pt-BR.js';
import { matchLocale, t } from '#lib/utils/i18n.utils.js';
import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

describe('t', () => {
	it('translates and fills placeholders', () => {
		assert.equal(t({ locale: 'it', key: 'session.points', values: { n: 30 } }), '30 punti');
		assert.equal(t({ locale: 'en', key: 'session.points', values: { n: 30 } }), '30 points');
		assert.equal(t({ locale: 'pt-BR', key: 'session.points', values: { n: 30 } }), '30 pontos');
	});

	it("names the app's own limits, from where they are set", () => {
		assert.equal(t({ locale: 'it', key: 'athlete.realtime.off' }), 'Ogni 20 s');
		assert.equal(t({ locale: 'en', key: 'coach.realtime.off' }), 'Every 10 s');
		assert.equal(t({ locale: 'pt-BR', key: 'coach.penalty.hint' }), 'Um erro tira 5 pontos.');
		assert.match(t({ locale: 'it', key: 'coach.adapt.hint' }), /il 90% .* il 60% /);
		assert.match(t({ locale: 'en', key: 'account.handle.hint' }), /^3 to 20 /);
	});

	it('leaves an unknown placeholder untouched', () => {
		assert.equal(t({ locale: 'en', key: 'session.points' }), '{n} points');
	});

	it('keeps every catalog aligned', () => {
		for (const catalog of [en, ptBR]) {
			assert.deepEqual(Object.keys(catalog).sort(), Object.keys(itCatalog).sort());
		}
	});

	it('has no empty strings', () => {
		for (const catalog of [en, ptBR]) {
			for (const [key, value] of Object.entries(catalog)) {
				assert.ok(value.length > 0, key);
			}
		}
	});

	it('keeps the Stroop button labels distinct in every catalog', () => {
		for (const catalog of [itCatalog, en, ptBR]) {
			const labels = [
				catalog['color.red.short'],
				catalog['color.green.short'],
				catalog['color.blue.short'],
				catalog['color.yellow.short']
			];
			assert.equal(new Set(labels).size, labels.length, labels.join(','));
		}
	});
});

describe('matchLocale', () => {
	it('maps any Portuguese to the Brazilian catalog', () => {
		assert.equal(matchLocale(['pt-BR']), 'pt-BR');
		assert.equal(matchLocale(['pt-PT']), 'pt-BR');
		assert.equal(matchLocale(['pt']), 'pt-BR');
	});

	it('follows the order of preference and skips unsupported languages', () => {
		assert.equal(matchLocale(['de-DE', 'en-US', 'it-IT']), 'en');
		assert.equal(matchLocale(['IT-it']), 'it');
	});

	it('returns undefined when nothing matches', () => {
		assert.equal(matchLocale(['fr-FR', 'de']), undefined);
		assert.equal(matchLocale([]), undefined);
	});
});
