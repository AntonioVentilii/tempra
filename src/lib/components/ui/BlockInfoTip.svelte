<script lang="ts">
	import InfoTip from '#lib/components/ui/InfoTip.svelte';
	import { LOCALE_TAG } from '#lib/constants/locale.constants.js';
	import { localeStore } from '#lib/stores/locale.store.js';
	import type { Squad } from '#lib/types/config.js';
	import { t } from '#lib/utils/i18n.utils.js';
	import { formatWhen } from '#lib/utils/time.utils.js';

	interface Props {
		squad: Squad;
	}

	let { squad }: Props = $props();
</script>

<InfoTip
	label={t({ locale: $localeStore, key: 'athlete.block' })}
	text={t({
		locale: $localeStore,
		key: 'athlete.info',
		values: {
			pressure: t({
				locale: $localeStore,
				key: squad.config.time_pressure ? 'athlete.yes' : 'athlete.no'
			}),
			when: formatWhen(squad.updated_at, LOCALE_TAG[$localeStore])
		}
	})}
/>
