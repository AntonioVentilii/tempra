import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { describe, it } from 'node:test';
import { ATHLETE_TONES } from '#lib/components/ui/athletes.js';
import { LOOKS } from '#lib/types/look.js';

// Every colour a view uses as text must read at 4.5:1 or more on its look's ground (WCAG AA).
// The tokens live in CSS, so this reads them from app.css; `--mark` only decorates and is left out.
const css = readFileSync(new URL('../app.css', import.meta.url), 'utf8');

const TEXT_TOKENS = [
	'--fg',
	'--fg-2',
	'--accent',
	'--accent-2',
	'--cool',
	'--ok',
	'--bad',
	'--warn'
];
const MIN_CONTRAST = 4.5;

const tokensOf = (look: string): Map<string, string> => {
	const block = new RegExp(`\\[data-look='${look}'\\]\\s*\\{([^}]*)\\}`).exec(css)?.[1] ?? '';

	return new Map(
		[...block.matchAll(/(--[\w-]+):\s*(#[0-9a-f]{6})\s*;/gi)].map(([, k, v]) => [k, v])
	);
};

const luminance = (hex: string): number => {
	const [r, g, b] = [1, 3, 5]
		.map((i) => parseInt(hex.slice(i, i + 2), 16) / 255)
		.map((c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));

	return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};

const contrast = (a: string, b: string): number => {
	const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);

	return (hi + 0.05) / (lo + 0.05);
};

describe('look tokens', () => {
	for (const look of LOOKS) {
		const tokens = tokensOf(look);
		const tone = (name: string) => tokens.get(name) ?? assert.fail(`${look} sets no ${name}`);

		it(`${look}: every text colour reads on the ground`, () => {
			for (const name of TEXT_TOKENS) {
				const ratio = contrast(tone(name), tone('--bg'));
				assert.ok(ratio >= MIN_CONTRAST, `${look} ${name} is ${ratio.toFixed(2)}:1 on --bg`);
			}
		});

		it(`${look}: the ink on the action reads`, () => {
			assert.ok(contrast(tone('--on-accent'), tone('--accent')) >= MIN_CONTRAST);
		});
	}
});

it('sprint: white reads on the running track', () => {
	assert.ok(contrast('#ffffff', tokensOf('sprint').get('--tartan') ?? '') >= MIN_CONTRAST);
});

// The looks that paint their athletes in a colour each (`ui/athletes.ts`).
for (const look of LOOKS.filter((id) =>
	ATHLETE_TONES.some((athlete) => tokensOf(id).has(athlete))
)) {
	describe(`${look}: the athlete colours`, () => {
		const tokens = tokensOf(look);
		const tone = (name: string) => tokens.get(name) ?? assert.fail(`${look} sets no ${name}`);

		// An athlete's colour sits on a card, or under their initials; held to text contrast both ways.
		it('read on the ground and on a card, and carry the ink of the action', () => {
			for (const athlete of ATHLETE_TONES) {
				for (const ground of ['--bg', '--bg-2']) {
					const ratio = contrast(tone(athlete), tone(ground));
					assert.ok(ratio >= MIN_CONTRAST, `${athlete} is ${ratio.toFixed(2)}:1 on ${ground}`);
				}
				assert.ok(contrast(tone('--on-accent'), tone(athlete)) >= MIN_CONTRAST);
			}
		});

		it("are none of the look's own colours, which keep their meaning", () => {
			const own = new Set(TEXT_TOKENS.map(tone));
			assert.ok(ATHLETE_TONES.every((athlete) => !own.has(tone(athlete))));
		});
	});
}
