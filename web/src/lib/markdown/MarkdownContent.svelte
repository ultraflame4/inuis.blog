<script lang="ts">
	import { cn } from 'cn';
	import { render_hast } from './markdown';
	import { onMount } from 'svelte';
	import MarkdownNode from './MarkdownNode.svelte';

	interface Props {
		source: string;
		onRendered?: (meta: Awaited<ReturnType<typeof render_hast>>) => void;
		class?: string;
	}

	const { source, class: _class, ...props }: Props = $props();

	let tree_promise = $derived(
		render_hast(source).then((x) => {
			props.onRendered?.(x);
			return x;
		})
	);
</script>

<div class={cn('md-content h-fit max-w-full overflow-hidden', _class)}>
	{#await tree_promise}
		Loading markdown...
	{:then tree}
		<MarkdownNode node={tree.hast} />
	{/await}
</div>
