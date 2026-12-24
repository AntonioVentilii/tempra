<script lang="ts">
	import Arrow from '#lib/components/looks/essenziale/ui/Arrow.svelte';
	import Section from '#lib/components/looks/essenziale/ui/Section.svelte';
	import { localeStore } from '#lib/stores/locale.store.js';
	import type { MySquadsProps } from '#lib/types/look.js';
	import { t } from '#lib/utils/i18n.utils.js';

	let { squads, onOpen }: MySquadsProps = $props();
</script>

<Section title={t({ locale: $localeStore, key: 'coach.mine.title' })} data-tid="my-squads">
	<p class="text-fg-2 text-sm">{t({ locale: $localeStore, key: 'coach.mine.text' })}</p>
	{#if squads.length > 0}
		<ul>
			{#each squads as squad (squad.role + squad.code)}
				<li class="border-line border-t">
					<button
						class="group flex w-full cursor-pointer items-center gap-4 py-4 text-left"
						onclick={() => onOpen(squad)}
					>
						<span class="min-w-0 flex-1">
							<span class="block truncate text-2xl">{squad.name}</span>
							<span class="text-fg-2 block text-sm">
								{t({ locale: $localeStore, key: `nav.${squad.role}` })} · {squad.code}
							</span>
						</span>
						<Arrow />
					</button>
				</li>
			{/each}
		</ul>
	{/if}
</Section>
