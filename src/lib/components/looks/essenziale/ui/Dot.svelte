<script module lang="ts">
	/**
	 * `volt` marks the coach's voice, `live` something happening now (a volt that breathes);
	 * `ok` and `warn` a status; `ink` and `faint` present and absent.
	 */
	export type DotTone = 'volt' | 'live' | 'ok' | 'warn' | 'ink' | 'faint';
</script>

<script lang="ts">
	interface Props {
		tone: DotTone;
	}

	let { tone }: Props = $props();

	const TONE_CLASS: Record<DotTone, string> = {
		volt: 'bg-accent-2',
		live: 'bg-accent-2',
		ok: 'bg-ok',
		warn: 'bg-warn',
		ink: 'bg-fg',
		faint: 'bg-line'
	};
</script>

<span
	aria-hidden="true"
	class="inline-block size-2.5 shrink-0 rounded-full {TONE_CLASS[tone]}"
	class:live={tone === 'live'}
></span>

<style>
	/* The reduced-motion rule in app.css stops it. */
	.live {
		animation: live 1.4s ease-in-out infinite;
	}

	@keyframes live {
		50% {
			box-shadow: 0 0 0 6px color-mix(in srgb, var(--accent-2) 25%, transparent);
		}
	}
</style>
