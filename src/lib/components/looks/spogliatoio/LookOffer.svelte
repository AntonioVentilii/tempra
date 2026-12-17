<script lang="ts">
	import Message from '#lib/components/looks/spogliatoio/ui/Message.svelte';
	import Send from '#lib/components/looks/spogliatoio/ui/Send.svelte';
	import LookOfferDialog, { LOOK_OFFER_TITLE_ID } from '#lib/components/ui/LookOfferDialog.svelte';
	import LookSwatch from '#lib/components/ui/LookSwatch.svelte';
	import { localeStore } from '#lib/stores/locale.store.js';
	import { LOOKS, type LookOfferProps } from '#lib/types/look.js';
	import { t } from '#lib/utils/i18n.utils.js';
	import { lookCopyOf } from '#lib/utils/look.utils.js';

	let { current, onAnswer }: LookOfferProps = $props();
</script>

<!-- "Ti piace così?" as a chat: Tempra asks, every look is a reply to tap, keeping this one is the
     send button. -->
<LookOfferDialog {current} {onAnswer}>
	<div class="mx-auto flex min-h-full max-w-2xl flex-col gap-3 px-4 pt-10 pb-6">
		<Message from="app">
			<h2 id={LOOK_OFFER_TITLE_ID} class="text-4xl leading-none">
				{t({ locale: $localeStore, key: 'look.offer.title' })}
			</h2>
			<p class="text-fg-2 mt-1.5">{t({ locale: $localeStore, key: 'look.offer.text' })}</p>
		</Message>

		<ul class="flex flex-1 flex-col items-end gap-2">
			{#each LOOKS as id (id)}
				{@const copy = lookCopyOf({ id, locale: $localeStore })}
				<li class="w-[85%]">
					<button
						class={[
							'bg-bg-3 flex w-full cursor-pointer items-center gap-3 rounded-[20px_20px_6px_20px] px-3.5 py-3 text-left',
							{ 'outline-accent outline-2': id === current }
						]}
						aria-pressed={id === current}
						data-look-option={id}
						onclick={() => onAnswer(id)}
					>
						<LookSwatch {id} class="size-11" />
						<span class="min-w-0 flex-1">
							<span class="heading block text-2xl leading-none">{copy.name}</span>
							<span class="text-fg-2 block text-sm">{copy.tagline}</span>
						</span>
						{#if id === current}
							<span class="text-accent text-xs font-semibold tracking-[.08em] uppercase">
								{t({ locale: $localeStore, key: 'look.offer.current' })}
							</span>
						{/if}
					</button>
				</li>
			{/each}
		</ul>

		<Send
			label={t({ locale: $localeStore, key: 'look.offer.keep' })}
			data-tid="look-offer-keep"
			onclick={() => onAnswer(current)}
		/>
	</div>
</LookOfferDialog>
