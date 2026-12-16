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

const toHex = (bytes: Uint8Array): string =>
	Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');

/**
 * A version 4 UUID. `crypto.randomUUID` needs a secure context, which a native shell's
 * custom scheme may not be; `getRandomValues` works everywhere.
 */
export const randomUuid = (): string => {
	const bytes = crypto.getRandomValues(new Uint8Array(16));
	bytes[6] = (bytes[6] & 0x0f) | 0x40;
	bytes[8] = (bytes[8] & 0x3f) | 0x80;
	const hex = toHex(bytes);

	return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20)}`;
};

/**
 * A one-time value that ties an ID token to the sign-in that asked for it: the provider puts
 * `hashed` (SHA-256, hex) in the token, and the server, given `raw`, checks that it hashes to it.
 */
export const createNonce = async (): Promise<{ raw: string; hashed: string }> => {
	const raw = toHex(crypto.getRandomValues(new Uint8Array(32)));
	const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(raw));

	return { raw, hashed: toHex(new Uint8Array(digest)) };
};

export const sleep = (ms: number): Promise<void> =>
	new Promise((resolve) => setTimeout(resolve, ms));
