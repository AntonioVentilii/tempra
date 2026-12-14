<script lang="ts">
	import { localeStore } from '#lib/stores/locale.store.js';
	import { t } from '#lib/utils/i18n.utils.js';

	interface Props {
		level: number;
		/** `md` beside an XP bar; `sm` inside a line of text or a roster card. */
		size?: 'sm' | 'md';
		/** The level was just reached: the badge pops. */
		reached?: boolean;
	}

	let { level, size = 'md', reached = false }: Props = $props();
</script>

<!-- Gioco's level: the number in a volt square, named in full for assistive technology. -->
<span
	class={[
		'heading bg-accent text-on-accent grid shrink-0 place-items-center',
		size === 'md' ? 'size-10 rounded-xl text-2xl' : 'size-6 rounded-md text-base',
		{ reached }
	]}
>
	<span class="sr-only">
		{t({ locale: $localeStore, key: 'progress.level', values: { level } })}
	</span>
	<span aria-hidden="true">{level}</span>
</span>

<style>
	.reached {
		animation: reached 0.6s ease;
	}

	@keyframes reached {
		40% {
			transform: scale(1.2);
		}
	}
</style>
