<script lang="ts">
	import { api } from '#lib/api.js';
	import { waitTimeout } from '#lib/utils.js';
	import { kebabCase } from 'lodash-es';

	let started = $state(false);
	let fetch_progress = $state(0);
	let status = $state('not started');

	const { data } = $props();
	async function start_export() {
		alert(
			'Are you sure you want to export all your posts? They will be exported as markdown files'
		);

		if (started) return;
		started = true;

		status = 'Fetching posts ids...';

		await waitTimeout(300);
		const meta = await api.listExportUserPosts(fetch, data.user.hid);
		console.log(meta);
		status = `Found ${meta.items.length} posts.`;
		await waitTimeout(1000);

		const promises: Promise<api.Post>[] = [];
		for (const hid of meta.items) {
			promises.push(
				api.fetchPost(fetch, hid).finally(() => {
					fetch_progress += 1;
					status = `Fetched ${fetch_progress} / ${meta.items.length}`;
				})
			);
		}

		const posts: api.Post[] = await Promise.all(promises);

		const { default: JSZip } = await import('jszip');
		const zip = new JSZip();

		for (const p of posts) {
			const slug = kebabCase(p.Title);
			zip.file(`${slug}-${p.hid}.md`, p.Content);
		}

		const username = kebabCase(data.user.Username);
		const blob = await zip.generateAsync({ type: 'blob' });

		const { saveAs } = await import('file-saver');

		saveAs(blob, 'export.zip');
	}
</script>

<main class="space-y-4 p-4">
	<h1 class="text-3xl font-semibold">Export Posts</h1>
	<p>{status}</p>
	<button class="btn" hidden={started} onclick={() => start_export()}>Start Export</button>
</main>
