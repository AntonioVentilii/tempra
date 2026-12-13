<script lang="ts">
	import Footer from '#lib/components/looks/base/Footer.svelte';
	import Header from '#lib/components/looks/base/Header.svelte';
	import type { ShellProps } from '#lib/types/look.js';

	let { tabs, hapticsSupported, version, children }: ShellProps = $props();
</script>

<div class="mx-auto flex min-h-full max-w-3xl flex-col gap-4 py-4">
	<Header {tabs} />

	<main class="flex flex-1 flex-col gap-3">
		{@render children()}
	</main>

	<Footer {hapticsSupported} {version} />
</div>
