<script lang="ts">
	import '#lib/components/looks/gioco/ui/press.css';
	import ActionButton from '#lib/components/looks/gioco/ui/ActionButton.svelte';
	import InfoTip from '#lib/components/ui/InfoTip.svelte';
	import { localeStore } from '#lib/stores/locale.store.js';
	import type { SquadCardProps } from '#lib/types/look.js';
	import { lastPublishedText } from '#lib/utils/config.utils.js';
	import { t } from '#lib/utils/i18n.utils.js';
	import { nonNullish } from '#lib/utils/nullish.utils.js';

	let {
		session,
		realtimeLive,
		updatedAt,
		busy,
		onCopyAthleteLink,
		onCopyCoachLink,
		onLeave
	}: SquadCardProps = $props();

	const published = $derived(lastPublishedText({ at: updatedAt, locale: $localeStore }));
</script>

<!-- The squad's name, then its code as a big volt badge: the one thing athletes need from the coach. -->
<section class="flex flex-col gap-4 pt-2" data-tid="squad-card">
	<div class="flex items-start justify-between gap-3">
		<div class="min-w-0">
			<p class="label">{t({ locale: $localeStore, key: 'coach.squad' })}</p>
			<p class="heading truncate text-4xl">{session.name}</p>
			{#if nonNullish(published)}
				<p class="text-fg-2 mt-1 text-sm">{published}</p>
			{/if}
		</div>
		<p class="flex shrink-0 items-center gap-2">
			<span class="bg-bg-2 flex items-center gap-2 rounded-xl px-3 py-2 text-sm font-semibold">
				<span
					class={['size-2.5 rounded-full', realtimeLive ? 'bg-ok live' : 'bg-fg-2']}
					aria-hidden="true"
				></span>
				{t({
					locale: $localeStore,
					key: realtimeLive ? 'coach.realtime.on' : 'coach.realtime.off'
				})}
			</span>
			<InfoTip
				label={t({ locale: $localeStore, key: 'coach.live' })}
				text={t({ locale: $localeStore, key: 'coach.live.hint' })}
			/>
		</p>
	</div>

	<div class="bg-bg-2 flex flex-col gap-3 rounded-2xl p-4">
		<p class="label">{t({ locale: $localeStore, key: 'coach.code.share' })}</p>
		<p class="heading text-accent tnum text-6xl tracking-[.12em]" data-tid="squad-code">
			{session.code}
		</p>
		<ActionButton
			label={t({ locale: $localeStore, key: 'coach.link.athletes' })}
			onclick={onCopyAthleteLink}
		/>
		{#if nonNullish(onCopyCoachLink)}
			<button
				class="press border-line bg-bg-2 heading cursor-pointer rounded-2xl border-2 px-6 py-3 text-xl [--press:var(--line)]"
				onclick={onCopyCoachLink}
			>
				{t({ locale: $localeStore, key: 'coach.link.copy' })}
			</button>
		{/if}
	</div>

	<button
		class="text-fg-2 hover:text-fg cursor-pointer self-start text-sm font-semibold underline underline-offset-4"
		data-tid="coach-leave"
		disabled={busy}
		onclick={onLeave}
	>
		{t({ locale: $localeStore, key: 'coach.leave' })}
	</button>
</section>

<style>
	/* The live dot breathes while the channel is up. */
	.live {
		animation: breathe 1.6s ease-in-out infinite;
	}

	@keyframes breathe {
		50% {
			opacity: 0.35;
		}
	}
</style>
