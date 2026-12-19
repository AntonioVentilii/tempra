<script lang="ts">
	import Section from '#lib/components/looks/essenziale/ui/Section.svelte';
	import TextButton from '#lib/components/looks/essenziale/ui/TextButton.svelte';
	import { localeStore } from '#lib/stores/locale.store.js';
	import type { AccountInvitesProps } from '#lib/types/look.js';
	import { t } from '#lib/utils/i18n.utils.js';
	import { HISTORY_ANSWERS, memberName } from '#lib/utils/invite.utils.js';
	import { nonNullish } from '#lib/utils/nullish.utils.js';

	let { invites, busy, onAnswer }: AccountInvitesProps = $props();
</script>

<!-- The invites by handle waiting for the athlete: accepted with an answer about earlier results, or declined. -->
{#if invites.length > 0}
	<Section title={t({ locale: $localeStore, key: 'account.invites.title' })} data-tid="my-invites">
		<ul>
			{#each invites as invite (invite.id)}
				{@const coach = memberName({ name: invite.coach, locale: $localeStore })}
				<li class="border-line flex flex-col gap-3 border-t py-4">
					<p class="text-xl">
						{nonNullish(invite.squad)
							? t({
									locale: $localeStore,
									key: 'invite.athlete.from',
									values: { coach, squad: invite.squad }
								})
							: t({ locale: $localeStore, key: 'account.invites.solo', values: { coach } })}
					</p>
					{#if invite.switches}
						<p class="text-fg-2 text-sm">
							{t({
								locale: $localeStore,
								key: 'invite.switch',
								values: { coach: memberName({ name: invite.current_coach, locale: $localeStore }) }
							})}
						</p>
					{/if}
					<p>{t({ locale: $localeStore, key: 'invite.history' })}</p>
					<div class="flex flex-wrap gap-x-6 gap-y-3">
						{#each HISTORY_ANSWERS as answer (answer.id)}
							<TextButton
								label="{t({ locale: $localeStore, key: answer.label })} {t({
									locale: $localeStore,
									key: answer.detail
								})}"
								data-tid="my-invite-{answer.id}"
								disabled={busy}
								onclick={() => onAnswer(invite, answer.share)}
							/>
						{/each}
						<TextButton
							label={t({ locale: $localeStore, key: 'account.invites.decline' })}
							data-tid="my-invite-decline"
							disabled={busy}
							onclick={() => onAnswer(invite)}
						/>
					</div>
				</li>
			{/each}
		</ul>
	</Section>
{/if}
