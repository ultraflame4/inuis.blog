<script lang="ts">
	import { cn } from 'cn';
	import { render_hast as render_hast } from './markdown';
	import { onMount } from 'svelte';
	import MarkdownNode from './MarkdownNode.svelte';

	interface Props {
		source: string;
		class?: string;
	}

	const { source, class: _class }: Props = $props();

	let tree_promise = $derived(render_hast(source));

	$effect(() => {
		// setTimeout(()=>highlightCode())
	});
</script>

<div class={cn('md-content h-fit max-w-full overflow-hidden', _class)}>
	{#await tree_promise}
		Loading markdown...
	{:then tree}
		<MarkdownNode node={tree} />
	{/await}
</div>
