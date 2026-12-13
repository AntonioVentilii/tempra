<script lang="ts">
	import { localeStore } from '#lib/stores/locale.store.js';
	import type { SquadDeleteProps } from '#lib/types/look.js';
	import { t } from '#lib/utils/i18n.utils.js';

	let { busy, onDelete }: SquadDeleteProps = $props();
</script>

<div class="card flex flex-col gap-2" data-tid="squad-delete-card">
	<h3 class="text-fg-2 text-base font-bold tracking-[.08em]">
		{t({ locale: $localeStore, key: 'coach.squad.delete.title' })}
	</h3>
	<p class="text-fg-2 text-sm">{t({ locale: $localeStore, key: 'coach.squad.delete.text' })}</p>
	<button
		class="btn btn-ghost self-start px-3 py-2 text-sm"
		data-tid="squad-delete"
		disabled={busy}
		onclick={onDelete}
	>
		{t({ locale: $localeStore, key: 'coach.squad.delete' })}
	</button>
</div>
