<script lang="ts">
	import Headline from '#lib/components/looks/essenziale/ui/Headline.svelte';
	import TextButton from '#lib/components/looks/essenziale/ui/TextButton.svelte';
	import { localeStore } from '#lib/stores/locale.store.js';
	import { LOOKS, type LookOfferProps } from '#lib/types/look.js';
	import { t, type I18nKey } from '#lib/utils/i18n.utils.js';
	import { onMount } from 'svelte';

	let { current, onAnswer }: LookOfferProps = $props();

	let dialog: HTMLDialogElement;

	// Modal: focus moves in and stays until an answer; Escape answers "keep it".
	onMount(() => dialog.showModal());

	const name = (id: string) => t({ locale: $localeStore, key: `look.${id}.name` as I18nKey });
	const tagline = (id: string) => t({ locale: $localeStore, key: `look.${id}.tagline` as I18nKey });
</script>

<dialog
	bind:this={dialog}
	class="bg-bg text-fg m-0 h-dvh max-h-none w-full max-w-none p-0 backdrop:bg-transparent"
	aria-labelledby="look-offer-title"
	data-tid="look-offer"
	oncancel={(e) => {
		e.preventDefault();
		onAnswer(current);
	}}
>
	<div class="mx-auto flex min-h-full max-w-2xl flex-col gap-8 px-6 pt-12 pb-10">
		<div id="look-offer-title">
			<Headline as="h2" text={t({ locale: $localeStore, key: 'look.offer.title' })} />
		</div>
		<p class="text-fg-2 text-lg">{t({ locale: $localeStore, key: 'look.offer.text' })}</p>

		<ul>
			{#each LOOKS as id (id)}
				<li class="border-line border-t">
					<button
						class="flex w-full cursor-pointer items-center gap-4 py-5 text-left"
						aria-pressed={id === current}
						data-look-option={id}
						onclick={() => onAnswer(id)}
					>
						<!-- The swatch wears the look's own tokens, so it shows its ground and accent. -->
						<span
							data-look={id}
							aria-hidden="true"
							class="bg-bg border-line flex size-12 shrink-0 items-center justify-center rounded-full border"
						>
							<span class="bg-accent size-4 rounded-full"></span>
						</span>
						<span class="min-w-0 flex-1">
							<span class="block text-3xl">{name(id)}</span>
							<span class="text-fg-2 block text-sm">{tagline(id)}</span>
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
</dialog>
