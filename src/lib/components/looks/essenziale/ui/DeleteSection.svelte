<script lang="ts">
	import Section from '#lib/components/looks/essenziale/ui/Section.svelte';
	import TextButton from '#lib/components/looks/essenziale/ui/TextButton.svelte';

	interface Props {
		title: string;
		/** What goes, and what stays. */
		text: string;
		label: string;
		/** The button's `data-tid`; the section's is the same with `-card`. */
		tid: string;
		busy: boolean;
		onDelete: () => void;
	}

	let { title, text, label, tid, busy, onDelete }: Props = $props();
</script>

<!-- The end of the page, set apart by a rule and more air: nothing else sits near it. -->
<Section {title} class="border-line mt-16 border-t" data-tid="{tid}-card">
	<p class="text-fg-2 max-w-prose text-sm">{text}</p>
	<TextButton {label} data-tid={tid} disabled={busy} onclick={onDelete} />
</Section>
