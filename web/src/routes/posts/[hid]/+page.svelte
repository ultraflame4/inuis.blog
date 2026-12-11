<script lang="ts">
	import { resolve } from '$app/paths';
	import { MarkdownContent } from '#lib/markdown';
	import { humanizeDate } from '#lib/utils.js';
	import type { HeadingMeta } from '#lib/markdown/markdown.js';
	import HeadingTree, { buildHeadingTree } from './HeadingTree.svelte';

	const { data } = $props();
	const post_data = $derived(data.post_data);
	const body = $derived(post_data.Content.slice(post_data.ContentOffset));
	const author = $derived(post_data.User);

	let headings = $state<HeadingMeta[]>([]);
	const heading_tree = $derived(buildHeadingTree(headings));
</script>

<main
	class="mx-auto mt-4 max-w-600 gap-x-4 px-4 xl:grid"
	style="grid-template-columns: 1fr 5fr 1fr;"
>
	<header class="col-span-full flex flex-wrap space-y-3 gap-x-4 font-mono max-md:text-xs">
		{#if !post_data.AllowPublic}
			<div
				class="w-full border border-danger py-2 text-center text-danger"
				title="This post has not been published can cannot be viewed publicly"
			>
				<span class="tracking-widest">[PRIVATE POST]</span>
				<p>This post has not been published can cannot be viewed publicly</p>
			</div>
		{/if}

		<p class="w-full">
			<span class="font-semibold">Title</span>: {post_data.Title ?? 'Untitled Post'}
		</p>
		<p>
			<span class="font-semibold">Author</span>: <a href="/u/{author.hid}">@{author.Username}</a>
		</p>
		{#if author.hid === data.user?.hid}
			<a href={resolve(`me/editor?hid=${post_data.hid}`)} class="underline">/edit</a>
		{/if}

		<div class="mr-auto"></div>
		<p><span class="font-semibold">Updated</span>: {humanizeDate(post_data.UpdatedAt)}</p>
	</header>
	<aside
		class="sticky top-0 float-left hidden max-h-screen max-w-96 overflow-auto py-1 text-sm xl:block"
	>
		<div class="border p-4">
			<h1 class="mb-2 font-bold">Table of Contents</h1>
			<HeadingTree headings={heading_tree} class="ml-0 border-l-0 pl-0"></HeadingTree>
		</div>
	</aside>

	<MarkdownContent
		source={body}
		class="col-span-2 mx-auto  w-full px-0 md:border md:px-8"
		onRendered={(meta) => (headings = meta.headings)}
	/>
	<div class="my-8"></div>
</main>
