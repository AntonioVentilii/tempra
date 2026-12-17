<script lang="ts">
	import Avatar from '#lib/components/looks/spogliatoio/ui/Avatar.svelte';
	import Message from '#lib/components/looks/spogliatoio/ui/Message.svelte';
	import AthleteStats from '#lib/components/ui/AthleteStats.svelte';
	import Sparkline from '#lib/components/ui/Sparkline.svelte';
	import { SPARKLINE_BLOCKS } from '#lib/constants/config.constants.js';
	import { localeStore } from '#lib/stores/locale.store.js';
	import type { RosterProps } from '#lib/types/look.js';
	import { MISSING_VALUE } from '#lib/utils/format.utils.js';
	import { t } from '#lib/utils/i18n.utils.js';
	import { inBlockCount, statusTextOf } from '#lib/utils/roster.utils.js';

	let { roster, selected, onSelect }: RosterProps = $props();

	const open = $derived(roster.find((athlete) => athlete.name === selected));
</script>

<!-- Who is in the room: a strip of avatars, each ringed by where the athlete is (a volt ring that
     turns while they play, a light one online, dim when away), with their status and blocks. -->
<section class="flex flex-col gap-3 pt-4" data-tid="roster">
	<header class="flex items-baseline justify-between gap-3">
		<h2 class="text-2xl">{t({ locale: $localeStore, key: 'coach.roster' })}</h2>
		{#if roster.length > 0}
			<p class="text-fg-2 text-sm">
				<b class="heading text-accent tnum text-2xl">{inBlockCount(roster)}</b>
				{t({ locale: $localeStore, key: 'coach.status.block.now' })}
			</p>
		{/if}
	</header>

	{#if roster.length === 0}
		<Message from="app">
			<p>{t({ locale: $localeStore, key: 'coach.roster.empty' })}</p>
		</Message>
	{:else}
		<ul class="-mx-4 flex [scrollbar-width:none] gap-3.5 overflow-x-auto px-4 pb-1">
			{#each roster as athlete (athlete.name)}
				{@const away = athlete.status === 'offline'}
				<li class="w-[72px] shrink-0">
					<button
						class="flex w-full cursor-pointer flex-col items-center gap-1 text-center"
						aria-pressed={selected === athlete.name}
						onclick={() => onSelect(athlete.name)}
					>
						<span
							class={[
								'halo relative grid size-[60px] place-items-center rounded-full',
								`halo-${athlete.status}`,
								{ 'outline-accent outline-2 outline-offset-2': selected === athlete.name }
							]}
						>
							<span class={{ 'opacity-45': away }}><Avatar name={athlete.name} size="lg" /></span>
						</span>
						<span class={['w-full truncate text-sm font-semibold', { 'text-fg-2': away }]}>
							{athlete.name}
						</span>
						<span class="text-fg-2 w-full truncate text-[.7rem] leading-tight">
							{statusTextOf({ athlete, locale: $localeStore })}
						</span>
						<span class="text-fg-2 tnum text-[.7rem] leading-tight">
							{t({
								locale: $localeStore,
								key: 'coach.roster.blocks',
								values: { n: athlete.blocks }
							})}
						</span>
					</button>
				</li>
			{/each}
		</ul>
		{#if open && open.blocks > 0}
			<Message athlete={open.name}>
				<div class="flex items-end gap-3">
					<span class="heading text-accent tnum text-4xl leading-none">
						{open.lastIndex ?? MISSING_VALUE}
					</span>
					<Sparkline
						width={120}
						height={34}
						values={open.indices.slice(-SPARKLINE_BLOCKS)}
						label={t({ locale: $localeStore, key: 'summary.index' })}
					/>
				</div>
				<p class="mt-1.5 flex flex-wrap gap-x-4"><AthleteStats athlete={open} /></p>
			</Message>
		{/if}
	{/if}
</section>

<style>
	/* The ring around an avatar: drawn apart, so the one of a block turns without turning the face. */
	.halo::before {
		content: '';
		position: absolute;
		inset: 0;
		border-radius: 50%;
		padding: 3px;
		background: color-mix(in srgb, var(--fg) 12%, transparent);
		mask:
			linear-gradient(#000 0 0) content-box,
			linear-gradient(#000 0 0);
		mask-composite: exclude;
	}

	.halo-block::before {
		background: conic-gradient(var(--accent) 0 70%, transparent 70% 100%);
		animation: spin 1.6s linear infinite;
	}

	.halo-online::before {
		background: var(--fg);
	}

	@keyframes spin {
		to {
			transform: rotate(1turn);
		}
	}
</style>
