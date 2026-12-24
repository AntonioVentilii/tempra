import { LOCALE_TAG, type Locale } from '#lib/constants/locale.constants.js';
import type { Squad } from '#lib/types/config.js';
import { t } from '#lib/utils/i18n.utils.js';
import { formatWhen } from '#lib/utils/time.utils.js';

/** The "i" next to a squad's block, as `InfoTip` props: time pressure and when the coach last changed it. */
export const blockInfo = ({
	squad,
	locale
}: {
	squad: Squad;
	locale: Locale;
}): { label: string; text: string } => ({
	label: t({ locale, key: 'athlete.block' }),
	text: t({
		locale,
		key: 'athlete.info',
		values: {
			pressure: t({ locale, key: squad.config.time_pressure ? 'athlete.yes' : 'athlete.no' }),
			when: formatWhen({ iso: squad.updated_at, locale: LOCALE_TAG[locale] })
		}
	})
});
