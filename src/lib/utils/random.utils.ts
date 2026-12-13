export const randomInt = (n: number): number => Math.floor(Math.random() * n);

export const pick = <T>(items: readonly T[]): T => items[randomInt(items.length)];

export const shuffle = <T>(items: readonly T[]): T[] => {
	const out = items.slice();

	for (let i = out.length - 1; i > 0; i--) {
		const j = randomInt(i + 1);
		[out[i], out[j]] = [out[j], out[i]];
	}

	return out;
};

/**
 * A version 4 UUID. `crypto.randomUUID` needs a secure context, which a native shell's
 * custom scheme may not be; `getRandomValues` works everywhere.
 */
export const randomUuid = (): string => {
	const bytes = crypto.getRandomValues(new Uint8Array(16));
	bytes[6] = (bytes[6] & 0x0f) | 0x40;
	bytes[8] = (bytes[8] & 0x3f) | 0x80;
	const hex = Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');

	return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20)}`;
};

export const sleep = (ms: number): Promise<void> =>
	new Promise((resolve) => setTimeout(resolve, ms));
