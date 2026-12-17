<script lang="ts">
	import Headline from '#lib/components/looks/essenziale/ui/Headline.svelte';
	import TextButton from '#lib/components/looks/essenziale/ui/TextButton.svelte';
	import LookOfferDialog, { LOOK_OFFER_TITLE_ID } from '#lib/components/ui/LookOfferDialog.svelte';
	import LookSwatch from '#lib/components/ui/LookSwatch.svelte';
	import { localeStore } from '#lib/stores/locale.store.js';
	import { LOOKS, type LookOfferProps } from '#lib/types/look.js';
	import { t } from '#lib/utils/i18n.utils.js';
	import { lookCopyOf } from '#lib/utils/look.utils.js';

	let { current, onAnswer }: LookOfferProps = $props();
</script>

<LookOfferDialog {current} {onAnswer}>
	<div class="mx-auto flex min-h-full max-w-2xl flex-col gap-8 px-6 pt-12 pb-10">
		<div id={LOOK_OFFER_TITLE_ID}>
			<Headline as="h2" text={t({ locale: $localeStore, key: 'look.offer.title' })} />
		</div>
		<p class="text-fg-2 text-lg">{t({ locale: $localeStore, key: 'look.offer.text' })}</p>

		<ul>
			{#each LOOKS as id (id)}
				{@const copy = lookCopyOf({ id, locale: $localeStore })}
				<li class="border-line border-t">
					<button
						class="flex w-full cursor-pointer items-center gap-4 py-5 text-left"
						aria-pressed={id === current}
						data-look-option={id}
						onclick={() => onAnswer(id)}
					>
						<LookSwatch {id} class="size-12" />
						<span class="min-w-0 flex-1">
							<span class="block text-3xl">{copy.name}</span>
							<span class="text-fg-2 block text-sm">{copy.tagline}</span>
						</span>
						{#if id === current}
							<span class="text-fg-2 text-sm">
								{t({ locale: $localeStore, key: 'look.offer.current' })}
							</span>
						{/if}
					</button>
				</li>
			{/each}
		</ul>

		<TextButton
			label={t({ locale: $localeStore, key: 'look.offer.keep' })}
			data-tid="look-offer-keep"
			onclick={() => onAnswer(current)}
		/>
	</div>
</LookOfferDialog>
