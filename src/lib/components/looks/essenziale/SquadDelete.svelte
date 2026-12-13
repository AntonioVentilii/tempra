<script lang="ts">
	import Section from '#lib/components/looks/essenziale/Section.svelte';
	import TextButton from '#lib/components/looks/essenziale/ui/TextButton.svelte';
	import { localeStore } from '#lib/stores/locale.store.js';
	import type { SquadDeleteProps } from '#lib/types/look.js';
	import { t } from '#lib/utils/i18n.utils.js';

	let { busy, onDelete }: SquadDeleteProps = $props();
</script>

<!-- The end of the page, set apart by a rule and more air: nothing else sits near it. -->
<Section
	title={t({ locale: $localeStore, key: 'coach.squad.delete.title' })}
	class="border-line mt-16 border-t"
	data-tid="squad-delete-card"
>
	<p class="text-fg-2 max-w-prose text-sm">
		{t({ locale: $localeStore, key: 'coach.squad.delete.text' })}
	</p>
	<TextButton
		class="text-bad self-start"
		data-tid="squad-delete"
		disabled={busy}
		onclick={onDelete}
	>
		{t({ locale: $localeStore, key: 'coach.squad.delete' })}
	</TextButton>
</Section>
