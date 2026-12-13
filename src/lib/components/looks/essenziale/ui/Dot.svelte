<script lang="ts">
	/** `volt` marks the coach's voice; `ok` and `warn` a status. */
	type Tone = 'volt' | 'ok' | 'warn';

	interface Props {
		tone: Tone;
	}

	let { tone }: Props = $props();

	const TONE_CLASS: Record<Tone, string> = {
		volt: 'bg-accent-2',
		ok: 'bg-ok',
		warn: 'bg-warn'
	};
</script>

<span aria-hidden="true" class="inline-block size-2.5 shrink-0 rounded-full {TONE_CLASS[tone]}"
></span>
