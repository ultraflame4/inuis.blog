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
	import { cn } from 'cn';

	import HeadingTree from './HeadingTree.svelte';
	export type HeadingMeta = {
		id: string;
		text: string;
		level: number;
	};

	export type HeadingTreeItem = HeadingMeta & {
		children: HeadingTreeItem[];
	};

	interface props {
		headings: HeadingTreeItem[];
		class?: string;
		level?: number;
	}
	let { headings, class: class_, level = 0 }: props = $props();
	let hidden = $state(level > 2);
</script>

{#if level > 0}
	<button class="absolute left-0" onclick={() => (hidden = !hidden)}>{hidden ? '+' : '-'}</button>
{/if}

<ul class={cn('ml-0.5 border-l border-divider pl-2', class_)} {hidden}>
	{#each headings as heading (heading.id)}
		<li class="relative">
			<a
				href="#{heading.id}"
				class="md-anchor inline-block pl-3.5"
				
			>
				{heading.text}
			</a>

			{#if heading.children.length > 0}
				<HeadingTree headings={heading.children} level={level + 1} />
			{/if}
		</li>
	{/each}
</ul>
