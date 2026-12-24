/** Whole seconds in a span of milliseconds, as events report them. */
export const toSeconds = (ms: number): number => Math.round(ms / 1000);

/** A day on the device's calendar as `YYYY-MM-DD`: what a streak counts, and how the server stores it. */
export const localDayOf = (date: Date): string =>
	[date.getFullYear(), date.getMonth() + 1, date.getDate()]
		.map((part) => String(part).padStart(2, '0'))
		.join('-');

export const formatClock = (seconds: number): string => {
	const s = Math.max(0, Math.floor(seconds));

	return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
};

export const formatDuration = (seconds: number): string =>
	seconds >= 120 && seconds % 60 === 0 ? `${seconds / 60} min` : `${seconds} s`;

export const formatWhen = (iso: string, locale: string): string => {
	const d = new Date(iso);

	return `${d.toLocaleDateString(locale, { day: '2-digit', month: '2-digit' })} ${d.toLocaleTimeString(locale, { hour: '2-digit', minute: '2-digit' })}`;
};

/** A day in the locale's short form, for "since" lines. */
export const formatDay = (iso: string, locale: string): string =>
	new Date(iso).toLocaleDateString(locale, { day: 'numeric', month: 'short', year: 'numeric' });

/** Whole milliseconds since a `performance.now()` reading: how every reaction time is measured. */
export const elapsedMs = (since: number): number => Math.round(performance.now() - since);

export const sleep = (ms: number): Promise<void> =>
	new Promise((resolve) => setTimeout(resolve, ms));
