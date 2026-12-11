<script lang="ts">
	import Icon from '@iconify/svelte';
	import { cn } from 'cn';
	interface Props {
		fetchTarget: (self: HTMLButtonElement & EventTarget) => HTMLElement;
		class?: string;
	}

	const { fetchTarget: getParent, class: class_ }: Props = $props();

	let isCopied = $state(false);
	let timeout = null as number | null;
	async function copyCode(self: HTMLButtonElement & EventTarget) {
		let text = getParent(self).textContent;
		await navigator.clipboard.writeText(text);
		isCopied = true;
		resetState();
	}

	function resetState() {
		if (timeout) clearTimeout(timeout);
		timeout = setTimeout(() => {
			isCopied = false;
		}, 1000);
	}
</script>

<button
	class={cn(
		'md-escape my-0 flex items-center gap-1 btn border-divider btn-tiny font-mono data-copied:text-success',
		class_
	)}
	data-copied={isCopied || undefined}
	onclick={(e) => copyCode(e.currentTarget)}
>
	{#if isCopied}
		Copied!
	{:else}
		Copy <Icon icon="material-symbols:content-copy-outline" />
	{/if}
</button>
