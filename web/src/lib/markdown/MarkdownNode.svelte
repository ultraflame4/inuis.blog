<script lang="ts">
	import type * as hast from 'hast';
	import CopyButton from './CopyButton.svelte';
	import MarkdownNode from './MarkdownNode.svelte';

	type Node = hast.Nodes;
	interface Props {
		node?: Node;
	}
	let { node }: Props = $props();

	// Cast to any here because I can't be arsed to manually do type checks.
	// Its either they have children or don't.
	const children = () => (node as any)?.children ?? [];

	function asProps(properties: hast.Element['properties']): any {
		let className: string =
			(Array.isArray(properties.className)
				? properties.className.join(' ')
				: properties.className) ?? '';

		//@ts-ignore
		let class_: string =
			(Array.isArray(properties.class) ? properties.class.join(' ') : properties.class) ?? '';
		return {
			id: properties.id,
			class: [class_, className].join(' ').trim(),

			title: properties.title,
			style: properties.style,

			href: properties.href,
			target: properties.target,
			rel: properties.rel,

			src: properties.src,
			alt: properties.alt,
			width: properties.width,
			height: properties.height,

			disabled: properties.disabled,
			checked: properties.checked,
			selected: properties.selected,
			readonly: properties.readOnly,
			type: properties.type,
			align: properties.align,
			axis: properties.axis,
			name: properties.name,
			value: properties.value,
			placeholder: properties.placeholder,
			tabIndex: properties.tabIndex,

			role: properties.role,

			...Object.fromEntries(
				Object.entries(properties).filter(
					([key]) => key.startsWith('data-') || key.startsWith('aria-')
				)
			)
		};
	}
	function selectCode(ev: MouseEvent) {
		const target = ev.target as HTMLElement;
		const pre = target.parentElement!.parentElement!.querySelector('pre');
		const selection = window.getSelection();
		const range = document.createRange();
		if (!pre) throw new Error('no pre');
		if (!selection) throw new Error('no selection');

		range.selectNodeContents(pre);
		selection.removeAllRanges();
		selection.addRange(range);
	}
</script>

{#snippet _self(node: Node)}
	<MarkdownNode {node} />
{/snippet}

{#if node === undefined}
	<p></p>
{:else if node.type === 'raw'}
	{@html node.value}
{:else if node.type === 'text'}
	{node.value}
{:else if node.type === 'root'}
	{#each children() as child}
		{@render _self(child)}
	{/each}
{:else if node.type === 'element'}
	<!-- Type casted to any here to get rid of long type hint -->
	{@const ele_props = asProps(node.properties)}
	<!-- Intercept rendering calls here -->
	{#if node.properties?.className?.includes('md-heading')}
		<!-- <svelte:element this={node.tagName!} {...node.properties}> -->
		<svelte:element this={node.tagName} {...ele_props} class="md-heading" id={node.properties.id}>
			<a class="md-heading-ref hide-mobile" href="#{node.properties.id}">#</a>
			{#each children() as child}
				{@render _self(child)}
			{/each}
		</svelte:element>
	{:else if node.tagName == 'pre'}
		<div class="md-escape group relative my-4 rounded-md border">
			<div class="md-escape flex items-center gap-1 border-b border-divider p-1.5">
				<div class="md-escape mr-auto bg-paper px-2 text-ink-muted">{node.data?.lang}</div>
				<button
					class="md-escape my-0 rounded-sm btn btn-tiny font-mono text-sm"
					onclick={selectCode}
				>
					Select
				</button>
				<CopyButton
					fetchTarget={(s) => s.parentElement!.parentElement!.querySelector('pre')!}
					class="rounded-sm text-sm"
				/>
			</div>

			<svelte:element this={'pre'} {...ele_props}>
				{#each children() as child}
					{@render _self(child)}
				{/each}
			</svelte:element>
		</div>
	{:else}
		<!-- If check here because svelte will complain if we try to set the children, even if the children is empty -->
		{#if node.children.length > 0}
			<svelte:element this={node.tagName} {...ele_props}>
				{#each children() as child}
					{@render _self(child)}
				{/each}
			</svelte:element>
		{:else}
			<svelte:element this={node.tagName} {...ele_props} />
		{/if}
	{/if}
{/if}
