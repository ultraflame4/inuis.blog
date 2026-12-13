<script lang="ts">
	import type { EditorView } from 'codemirror';
	import { asFormData } from '#lib/utils.js';
	import { beforeNavigate, goto } from '$app/navigation';
	import { api } from '#lib/api.js';
	// namespace import required for tree shaking

	import { MarkdownContent } from '#lib/markdown';

	import Editor from '#lib/Editor.svelte';

	const { data } = $props();

	let content_offset = $state(data.content_offset);
	let post_hid = $derived(data.post_hid);
	let published = $derived(data.published);

	let elementPreview: HTMLDivElement;

	let showPreview = $state(false);
	let is_new = $derived(post_hid == null);
	let unsaved_changes = $derived(false);

	let post_meta = $state<api.PostMetadata | null>(null);
	let title = $derived(post_meta?.title ?? '...');

	let view = $state<EditorView | undefined>();
	let preview_content = $state('');

	const _metaUpdater = new api.PreviewPostContentMetadataFactory(async (meta) => {
		post_meta = meta;
		content_offset = meta.content_offset;
	});

	function updateMeta(view: EditorView) {
		let content = view.state.doc.toString();
		_metaUpdater.update(fetch, content);
	}

	let saving_post = $state<Promise<void> | null>(null);
	let deleting_post = $state<Promise<void> | null>(null);
	let publishing_post = $state<Promise<void> | null>(null);

	const can_delete = $derived(
		publishing_post == null && post_hid != null && saving_post == null && !published
	);

	async function save_post() {
		async function _save_post() {
			if (!view) return;

			const resp = await api.savePost(fetch, post_hid, view.state.doc.toString());

			if (resp.ok) {
				unsaved_changes = false;
				saving_post = null;
				const rdata = await resp.json();
				const rpost = rdata.post as api.Post;
				content_offset = rpost.ContentOffset;
				post_hid = rpost.hid;
				goto(`/me/editor?hid=${post_hid}`, {
					replaceState: true
				});
			}
		}
		if (saving_post == null) {
			saving_post = _save_post();
		}
		await saving_post;
	}

	async function publish_post(make_public: boolean) {
		if (is_new) {
			if (
				!confirm(
					"Publish Immediately? You are highly recommended to 'Save' first before publishing straightaway."
				)
			) {
				return;
			}
		}
		async function _publish_post() {
			await save_post();
			const url = new URL(`/api/me/posts/${post_hid}/publish`, window.location.origin);
			url.searchParams.set('public', '' + make_public);
			const resp = await fetch(url, {
				method: 'POST'
			});
			if (resp.ok) {
				published = make_public;
				publishing_post = null;
			}
		}
		if (publishing_post == null) {
			publishing_post = _publish_post();
		}
		await publishing_post;
	}

	async function delete_post() {
		if (!can_delete) return;
		if (post_hid === null) return;
		if (!confirm('Are you sure you want to delete this post?\nThis action cannot be undone.'))
			return;
		if (deleting_post == null) {
			deleting_post = api.deletePost(fetch, post_hid);
		}
		await deleting_post;
		goto('/me');
	}

	function enablePreview(x: boolean) {
		showPreview = x;
		let raw = view?.state.doc.toString() ?? '';
		preview_content = raw.slice(content_offset);

		if (view) {
			let target_p = showPreview ? (view.scrollDOM.scrollTop / view.scrollDOM.scrollHeight) : (elementPreview.scrollTop / elementPreview.scrollHeight);

			setTimeout(() => {
				elementPreview.scrollTop = target_p * elementPreview.scrollHeight;
				if (view) {
					view.scrollDOM.scrollTop = target_p * view.scrollDOM.scrollHeight;
				}
			});
		}
	}
	const warn_unsaved = (e: BeforeUnloadEvent) => {
		if (unsaved_changes) {
			e.preventDefault();
			return 'You have unsaved changes!';
		}
	};
	beforeNavigate((navigation) => {
		if (navigation.shallow) return;
		if (!unsaved_changes) return;
		if (navigation.from?.route.id !== '/me/editor') return;
		console.log(navigation.from?.route.id, navigation.to?.route.id);
		const confirmed = confirm('You have unsaved changes. Leave this page?');

		if (!confirmed) {
			navigation.cancel();
		}
	});
</script>

<svelte:window on:beforeunload={warn_unsaved} />

<main
	class="absolute grid size-full overflow-hidden p-4"
	style="grid-template-rows: auto 1fr auto;"
>
	<div class="my-4 flex flex-wrap items-center gap-3 text-sm">
		<h2 class="border border-divider px-2 py-1 text-base font-bold">Title: {title}</h2>

		<div class="ml-auto"></div>

		<span class="text-sm" class:font-bold={unsaved_changes || is_new}>
			{#if is_new}
				[New Post]
			{:else if unsaved_changes}
				[Unsaved changes]
			{:else}
				[Up to date]
			{/if}
		</span>

		<button class="btn" class:hidden={!showPreview} onclick={() => enablePreview(false)}>
			Edit
		</button>
		<button class="btn" class:hidden={showPreview} onclick={() => enablePreview(true)}>
			Preview
		</button>
		<div class="flex gap-2">
			{#if !is_new}
				<a href="/posts/{post_hid}" target="_blank" class="btn">View Page ↗</a>
			{/if}
		</div>
	</div>
	<Editor
		bind:view
		hidden={showPreview}
		initialContent={data.content}
		update={(view, changed) => {
			if (changed) unsaved_changes = true;
			updateMeta(view);
		}}
		handleSave={save_post}
	/>

	<div
		id="preview"
		class="m-0 w-full overflow-y-auto rounded-lg border px-4"
		class:hidden={!showPreview}
		bind:this={elementPreview}
	>
		<MarkdownContent source={preview_content} class="w-full overflow-visible" />
	</div>
	<div class="mt-4 flex flex-wrap gap-3 text-sm">
		<button class="btn" disabled={saving_post != null || deleting_post != null} onclick={save_post}>
			{is_new ? 'Save new' : 'Save'}
		</button>
		{#if !published}
			<button
				class="btn"
				disabled={publishing_post != null || deleting_post != null}
				onclick={() => publish_post(true)}
			>
				Publish
			</button>
		{:else}
			<button
				class="btn"
				disabled={publishing_post != null || deleting_post != null}
				onclick={() => publish_post(false)}
			>
				Make Private
			</button>
		{/if}

		<div class="my-0 mr-auto"></div>
		<button
			class="btn btn-danger disabled:text-inherit"
			disabled={!can_delete}
			onclick={delete_post}
		>
			{#if published}
				Cannot delete published posts. Make it private first.
			{:else if post_hid == null}
				-
			{:else}
				Delete Post
			{/if}
		</button>
	</div>
</main>
