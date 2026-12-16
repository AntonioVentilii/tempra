<script lang="ts">
	interface Props {
		/** The Tempra index of each block, oldest first: the last is the latest, in volt. */
		values: number[];
		label: string;
		/** The bars stand at their height; until then they lie flat, so they can rise in. */
		risen: boolean;
		/** When the first bar starts to rise, in ms; each next one a step later. */
		delayMs?: number;
	}

	let { values, label, risen, delayMs = 0 }: Props = $props();

	const tallest = $derived(Math.max(1, ...values));
</script>

<!-- The last laps of the athlete, as slanted bars by their index, each number under its bar. -->
<figure class="flex flex-col gap-1.5">
	<figcaption class="label">{label}</figcaption>
	<ol class="flex items-end gap-1.5">
		{#each values as value, i (i)}
			<li class="flex max-w-9 flex-1 flex-col items-center gap-1">
				<span class="flex h-16 w-full items-end" aria-hidden="true">
					<i
						class={[
							'lap h-full w-full origin-bottom',
							i === values.length - 1 ? 'bg-accent' : 'bg-bg-3'
						]}
						style:transform="scaleY({risen ? value / tallest : 0})"
						style:transition-delay="{delayMs + i * 50}ms"
					></i>
				</span>
				<span class="heading tnum text-fg-2 text-sm">{value}</span>
			</li>
		{/each}
	</ol>
</figure>

<style>
	.lap {
		clip-path: polygon(30% 0, 100% 0, 70% 100%, 0 100%);
		transition: transform 0.5s cubic-bezier(0.2, 1.3, 0.4, 1);
	}
</style>
