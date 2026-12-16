import { encode } from 'uqr';

/**
 * A QR code of `text` as one SVG path of unit squares, with its side in modules: drawn in the
 * current colour, it takes the look's ink. The quiet zone around it is the drawing's to give.
 */
export const qrPath = (text: string): { size: number; path: string } => {
	const { size, data } = encode(text, { border: 0, ecc: 'M' });

	return {
		size,
		path: data
			.flatMap((row, y) => row.flatMap((dark, x) => (dark ? [`M${x} ${y}h1v1h-1z`] : [])))
			.join('')
	};
};
