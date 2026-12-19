<script lang="ts">
	import { localeStore } from '#lib/stores/locale.store.js';
	import type { SquadPeople } from '#lib/types/config.js';
	import { t } from '#lib/utils/i18n.utils.js';

	let { athletes, seats }: Pick<SquadPeople, 'athletes' | 'seats'> = $props();
</script>

<!-- The coach's seats taken, as the database counts them. -->
<span class="text-fg-2 tnum text-sm" data-tid="members-seats">
	{t({ locale: $localeStore, key: 'coach.members.seats', values: { used: athletes, seats } })}
</span>
