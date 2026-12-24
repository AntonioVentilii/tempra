<script lang="ts">
	import Section from '#lib/components/looks/essenziale/ui/Section.svelte';
	import TextButton from '#lib/components/looks/essenziale/ui/TextButton.svelte';
	import { LOCALE_TAG } from '#lib/constants/locale.constants.js';
	import { localeStore } from '#lib/stores/locale.store.js';
	import type { MyCoach } from '#lib/types/config.js';
	import type { AccountCoachProps } from '#lib/types/look.js';
	import { t, type I18nKey } from '#lib/utils/i18n.utils.js';
	import { memberName } from '#lib/utils/invite.utils.js';
	import { isNullish } from '#lib/utils/nullish.utils.js';
	import { formatDay } from '#lib/utils/time.utils.js';

	let { coaches, busy, onShare, onLeave, onStopWaiting }: AccountCoachProps = $props();

	// The two answers about earlier results; the one given is marked, none before the athlete answers.
	const ANSWERS: { share: boolean; label: I18nKey; tid: string }[] = [
		{ share: true, label: 'account.coach.history.yes', tid: 'my-coach-history-yes' },
		{ share: false, label: 'account.coach.history.no', tid: 'my-coach-history-no' }
	];

	const sinceOf = ({ squad, since }: MyCoach): string => {
		const date = formatDay({ iso: since, locale: LOCALE_TAG[$localeStore] });

		return isNullish(squad)
			? t({ locale: $localeStore, key: 'account.coach.since.avulso', values: { date } })
			: t({ locale: $localeStore, key: 'account.coach.since', values: { squad, date } });
	};
</script>

<!-- The athlete's coach, or the one they wait for: who, since when; with a coach, earlier results and leaving. -->
{#each coaches as coach (coach.status)}
	{@const name = memberName({ name: coach.coach, locale: $localeStore })}
	<Section title={t({ locale: $localeStore, key: 'account.coach.title' })} data-tid="my-coach">
		<p class="text-2xl">{name}</p>
		<p class="text-fg-2 text-sm">
			{sinceOf(coach)}
		</p>
		{#if coach.status === 'waiting'}
			<p class="text-fg-2" data-tid="my-coach-waiting">
				{t({ locale: $localeStore, key: 'account.coach.waiting' })}
			</p>
			<TextButton
				label={t({ locale: $localeStore, key: 'account.coach.stop' })}
				data-tid="my-coach-stop"
				disabled={busy}
				onclick={() => onStopWaiting(name)}
			/>
		{:else}
			<p>{t({ locale: $localeStore, key: 'account.coach.history' })}</p>
			<div class="flex flex-wrap gap-x-6 gap-y-3">
				{#each ANSWERS as answer (answer.share)}
					<TextButton
						label={t({ locale: $localeStore, key: answer.label })}
						aria-pressed={coach.shares_history === answer.share}
						data-tid={answer.tid}
						disabled={busy}
						onclick={() => onShare(answer.share)}
					/>
				{/each}
			</div>
			<TextButton
				label={t({ locale: $localeStore, key: 'account.coach.leave' })}
				data-tid="my-coach-leave"
				disabled={busy}
				onclick={() => onLeave(name)}
			/>
		{/if}
	</Section>
{/each}
