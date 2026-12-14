<script lang="ts" module>
	/** How Tempo moves. idle: on the toes; run: steady stride; happy: sprint (a right answer);
	 *  oops: stumble (a wrong one); party: jump (the end of a block); sleep: at rest (offline). */
	export type Mood = 'idle' | 'run' | 'happy' | 'oops' | 'party' | 'sleep';
</script>

<script lang="ts">
	import '#lib/components/looks/gioco/ui/tempo.css';

	// Tempo, Gioco's mascot: a pictogram runner, side view facing right, with the zigzag of the
	// Tempra mark as a tuft. One colour (an athlete's, or the look's volt); the far limbs are the
	// same colour sunk into the ground. Pure CSS motion, so the global reduced-motion rule in
	// app.css stills it; tempo.css holds the poses, still ones included for reduced motion.
	interface Props {
		/** Any CSS colour; the look's accent when left out. */
		color?: string;
		mood?: Mood;
		/** Width and height in px. */
		size?: number;
	}

	type Side = 'back' | 'front';

	let { color = 'var(--accent)', mood = 'idle', size = 96 }: Props = $props();

	// Run and sprint share one stride; the sprint is only faster and leans in more.
	const stride = $derived(mood === 'run' || mood === 'happy');
</script>

<!-- The far limbs (back) are drawn first and darker, the near ones (front) over the body. -->
{#snippet leg(side: Side)}
	<g class="leg {side}">
		<g class="thigh">
			<path d="M56 80V102" />
			<g class="shin"><path d="M56 102V124" /><path d="M54 124.5H65.6" class="shoe" /></g>
		</g>
	</g>
{/snippet}

{#snippet arm(side: Side)}
	<g class="arm {side}">
		<g class="up"><path d="M60 52V66" /><g class="fore"><path d="M60 66V79" /></g></g>
	</g>
{/snippet}

<svg
	viewBox="-6 -12 140 140"
	width={size}
	height={size}
	aria-hidden="true"
	class={['tempo', `m-${mood}`, { stride }, 'block overflow-visible']}
	style="--c: {color}"
>
	<ellipse cx="58" cy="127" rx="24" ry="3.6" class="shadow" />
	{#if stride}
		<g class="lines"><path d="M12 48H30" /><path d="M4 66H24" /><path d="M14 86H32" /></g>
	{/if}
	<g class="fig">
		{@render leg('back')}
		<g class="lean">
			{@render arm('back')}
			<path d="M56 80L61 52" class="torso" />
			<circle cx="64" cy="32" r="11" class="head" />
			<g class="bolt"><polyline points="63,21 57,9 69,12 64,-1" /></g>
			{#if mood === 'oops'}
				<g class="puff"><path d="M78 12l5-5" /><path d="M82 20l7-1" /><path d="M71 8l1-7" /></g>
			{/if}
			{@render arm('front')}
		</g>
		{@render leg('front')}
	</g>
	{#if mood === 'party'}
		<g class="spark">
			<path d="M34 -8l-5-6" /><path d="M92 -8l5-6" /><path d="M28 8h-7" /><path d="M98 8h7" />
		</g>
	{/if}
</svg>
