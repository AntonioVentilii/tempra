<script lang="ts">
	import { athleteColorOf } from '#lib/components/ui/athletes.js';
	import { initialsOf } from '#lib/utils/format.utils.js';

	type Size = 'sm' | 'md' | 'lg';

	interface Props {
		name: string;
		/** The disc's colour: the athlete's own by default; volt for the coach, ink for Tempra. */
		tone?: string;
		size?: Size;
	}

	let { name, tone, size = 'md' }: Props = $props();

	const SIZE: Record<Size, string> = {
		sm: 'size-7 text-[.7rem]',
		md: 'size-9 text-sm',
		lg: 'size-12 text-lg'
	};
</script>

<!-- Who speaks in the thread: initials in the ink of the action on their colour. The line next
     to it always says whose it is, by name or as the app's, so the disc is decoration. -->
<span
	class={[
		'text-on-accent grid shrink-0 place-items-center rounded-full leading-none font-bold',
		SIZE[size]
	]}
	style:background={tone ?? athleteColorOf(name)}
	aria-hidden="true"
>
	{initialsOf(name)}
</span>
