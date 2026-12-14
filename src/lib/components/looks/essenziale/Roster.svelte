<script lang="ts">
	import Section from '#lib/components/looks/essenziale/ui/Section.svelte';
	import BigNumber from '#lib/components/looks/essenziale/ui/BigNumber.svelte';
	import Dot, { type DotTone } from '#lib/components/looks/essenziale/ui/Dot.svelte';
	import AthleteStats from '#lib/components/ui/AthleteStats.svelte';
	import Sparkline from '#lib/components/ui/Sparkline.svelte';
	import { SPARKLINE_BLOCKS } from '#lib/constants/config.constants.js';
	import { localeStore } from '#lib/stores/locale.store.js';
	import type { RosterProps } from '#lib/types/look.js';
	import type { AthleteStatus } from '#lib/types/roster.js';
	import { t } from '#lib/utils/i18n.utils.js';
	import { nonNullish } from '#lib/utils/nullish.utils.js';
	import { inBlockCount, statusTextOf } from '#lib/utils/roster.utils.js';

	let { roster, selected, onSelect }: RosterProps = $props();

	const STATUS_TONE: Record<AthleteStatus, DotTone> = {
		block: 'live',
		online: 'ink',
		offline: 'faint'
	};
</script>

<Section title={t({ locale: $localeStore, key: 'coach.roster' })} data-tid="roster">
	{#if roster.length === 0}
		<p class="text-fg-2">{t({ locale: $localeStore, key: 'coach.roster.empty' })}</p>
	{:else}
		<p class="flex flex-col">
			<BigNumber value={inBlockCount(roster)} size="huge" />
			<span class="text-fg-2 text-lg">
				{t({ locale: $localeStore, key: 'coach.status.block.now' })}
			</span>
		</p>
		<ul class="mt-4">
			{#each roster as athlete, i (athlete.name)}
				{@const tone = STATUS_TONE[athlete.status]}
				{@const open = selected === athlete.name}
				<li class="row border-line border-t" style="--i: {i}">
					<button
						class="flex w-full cursor-pointer items-center gap-4 py-4 text-left"
						aria-pressed={open}
						onclick={() => onSelect(athlete.name)}
					>
						<Dot {tone} />
						<span class="min-w-0 flex-1">
							<span class="block truncate text-2xl {tone === 'faint' ? 'text-fg-2' : ''}">
								{athlete.name}
							</span>
							<span class="text-fg-2 block text-sm">
								{statusTextOf({ athlete, locale: $localeStore })} · {t({
									locale: $localeStore,
									key: 'coach.roster.blocks',
									values: { n: athlete.blocks }
								})}
							</span>
						</span>
						{#if nonNullish(athlete.lastIndex)}
							<BigNumber value={athlete.lastIndex} size="mid" />
						{/if}
					</button>
					{#if open && athlete.blocks > 0}
						<div class="details flex flex-wrap items-center gap-x-6 gap-y-2 pb-5 pl-6.5">
							<Sparkline
								values={athlete.indices.slice(-SPARKLINE_BLOCKS)}
								label={t({ locale: $localeStore, key: 'summary.index' })}
							/>
							<AthleteStats {athlete} />
						</div>
					{/if}
				</li>
			{/each}
		</ul>
	{/if}
</Section>

<style>
	/* Rows arrive one after the other; the details open downwards. */
	.row {
		animation: rise 0.35s cubic-bezier(0.22, 1, 0.36, 1) both;
		animation-delay: calc(var(--i) * 80ms);
	}

	.details {
		animation: rise 0.25s ease-out both;
	}

	@keyframes rise {
		from {
			opacity: 0;
			transform: translateY(12px);
		}
	}
</style>
