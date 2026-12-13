<script lang="ts">
	import '../app.css';
	import { onMount, type Snippet } from 'svelte';

	onMount(() => {
		if (import.meta.env.PROD && 'serviceWorker' in navigator) {
			void import('virtual:pwa-register').then(({ registerSW }) => {
				registerSW({ immediate: true, onRegisterError: (error) => console.warn('Offline support unavailable', error) });
			}).catch((error) => console.warn('Offline support unavailable', error));
		}
	});

	let { children }: { children: Snippet } = $props();
</script>

<svelte:head>
	<link rel="manifest" href="./manifest.webmanifest" />
</svelte:head>

{@render children()}
