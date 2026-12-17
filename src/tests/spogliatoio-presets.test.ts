import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { PRESETS, presetIndexOf } from '#lib/components/looks/spogliatoio/ui/presets.js';
import { BLOCK_DURATIONS_S, DEFAULT_SQUAD_CONFIG } from '#lib/constants/config.constants.js';

describe("Spogliatoio's presets", () => {
	it('set only values the coach can pick by hand', () => {
		for (const { values } of PRESETS) {
			assert.ok(values.difficulty >= 1 && values.difficulty <= 5);
			assert.ok(BLOCK_DURATIONS_S.some((seconds) => seconds === values.block_duration_s));
		}
	});

	it('are each found back from the parameters they set', () => {
		PRESETS.forEach(({ values }, i) =>
			assert.equal(presetIndexOf({ ...DEFAULT_SQUAD_CONFIG, ...values }), i)
		);
	});

	it('match none once a value is set by hand', () => {
		assert.equal(
			presetIndexOf({ ...DEFAULT_SQUAD_CONFIG, ...PRESETS[0].values, difficulty: 4 }),
			-1
		);
	});
});
