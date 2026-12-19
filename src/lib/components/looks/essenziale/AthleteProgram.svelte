<script lang="ts">
	import ConfigForm from '#lib/components/looks/essenziale/ConfigForm.svelte';
	import Section from '#lib/components/looks/essenziale/ui/Section.svelte';
	import TextButton from '#lib/components/looks/essenziale/ui/TextButton.svelte';
	import { localeStore } from '#lib/stores/locale.store.js';
	import type { AthleteProgramProps } from '#lib/types/look.js';
	import { t } from '#lib/utils/i18n.utils.js';

	let { name, inSquad, config, busy, onSave, onReset, onClose }: AthleteProgramProps = $props();
</script>

<!-- One athlete's program: the squad's or the default, with what the coach changes for them alone. -->
<Section
	title={t({ locale: $localeStore, key: 'coach.program.title', values: { name } })}
	data-tid="athlete-program"
>
	{#snippet action()}
		<TextButton
			label={t({ locale: $localeStore, key: 'coach.program.close' })}
			data-tid="athlete-program-close"
			onclick={onClose}
		/>
	{/snippet}
	<p class="text-fg-2 max-w-prose text-sm">
		{t({ locale: $localeStore, key: inSquad ? 'coach.program.squad' : 'coach.program.avulso' })}
	</p>
	<TextButton
		label={t({
			locale: $localeStore,
			key: inSquad ? 'coach.program.reset.squad' : 'coach.program.reset.avulso'
		})}
		data-tid="athlete-program-reset"
		disabled={busy}
		onclick={onReset}
	/>
	<ConfigForm
		{config}
		{busy}
		onPublish={onSave}
		idPrefix="p"
		action={t({ locale: $localeStore, key: 'coach.program.save' })}
	/>
</Section>
