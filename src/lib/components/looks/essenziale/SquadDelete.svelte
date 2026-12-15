<script lang="ts">
	import DeleteSection from '#lib/components/looks/essenziale/ui/DeleteSection.svelte';
	import { localeStore } from '#lib/stores/locale.store.js';
	import type { SquadDeleteProps } from '#lib/types/look.js';
	import { t } from '#lib/utils/i18n.utils.js';

	let { busy, onDelete }: SquadDeleteProps = $props();
</script>

<DeleteSection
	title={t({ locale: $localeStore, key: 'coach.squad.delete.title' })}
	text={t({ locale: $localeStore, key: 'coach.squad.delete.text' })}
	label={t({ locale: $localeStore, key: 'coach.squad.delete' })}
	tid="squad-delete"
	{busy}
	{onDelete}
/>
