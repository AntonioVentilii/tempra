import { encode } from 'uqr';

// A phone's camera wants four modules of quiet light around the code.
const QUIET_MODULES = 4;

/**
 * A QR code of `text` as one SVG path of unit squares, with its side in modules, quiet zone
 * included: drawn in the current colour, on a light ground.
 */
export const qrPath = (text: string): { size: number; path: string } => {
	const { size, data } = encode(text, { border: QUIET_MODULES, ecc: 'M' });

	return {
		size,
		path: data
			.flatMap((row, y) => row.flatMap((dark, x) => (dark ? [`M${x} ${y}h1v1h-1z`] : [])))
			.join('')
	};
};
