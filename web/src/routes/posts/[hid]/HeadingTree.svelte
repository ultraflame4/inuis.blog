<script module lang="ts">
	export function buildHeadingTree(headings: HeadingMeta[]): HeadingTreeItem[] {
		const root: HeadingTreeItem[] = [];
		const stack: HeadingTreeItem[] = [];

		for (const heading of headings) {
			const node: HeadingTreeItem = {
				...heading,
				children: []
			};

			while (stack.length > 0 && stack[stack.length - 1].level >= heading.level) {
				stack.pop();
			}

			if (stack.length === 0) {
				root.push(node);
			} else {
				stack[stack.length - 1].children.push(node);
			}

			stack.push(node);
		}

		return root;
	}
</script>

<script lang="ts">
	import HeadingTree from './HeadingTree.svelte';
	export type HeadingMeta = {
		id: string;
		text: string;
		level: number;
	};

	export type HeadingTreeItem = HeadingMeta & {
		children: HeadingTreeItem[];
	};

	let { headings }: { headings: HeadingTreeItem[] } = $props();
</script>

<ul>
	{#each headings as heading (heading.id)}
		<li>
			<a href="#{heading.id}">
				{heading.text}
			</a>

			{#if heading.children.length > 0}
				<HeadingTree headings={heading.children} />
			{/if}
		</li>
	{/each}
</ul>
