<script lang="ts">
	/**
	 * `volt` marks the coach's voice; `live` someone in a block (it pulses); `ok`, `warn`, `bad` a
	 * status or an answer; `ink` someone present; `faint` someone away.
	 */
	type Tone = 'volt' | 'live' | 'ok' | 'warn' | 'bad' | 'ink' | 'faint';

	interface Props {
		tone: Tone;
	}

	let { tone }: Props = $props();

	const TONE_CLASS: Record<Tone, string> = {
		volt: 'bg-mark',
		live: 'bg-mark',
		ok: 'bg-ok',
		warn: 'bg-warn',
		bad: 'bg-bad',
		ink: 'bg-fg',
		faint: 'bg-fg/15'
	};
</script>

<span
	aria-hidden="true"
	class="inline-block size-2.5 shrink-0 rounded-full {TONE_CLASS[tone]}"
	class:pulse={tone === 'live'}
></span>

<style>
	/* Stopped under reduced motion by the global rule in app.css. */
	.pulse {
		animation: pulse 1.4s ease-in-out infinite;
	}

	@keyframes pulse {
		50% {
			box-shadow: 0 0 0 6px color-mix(in srgb, var(--mark) 25%, transparent);
		}
	}
</style>
