import assert from 'node:assert/strict';
import { test } from 'node:test';
import { getMedia, getPost, listPosts } from './blog.ts';

const entry = {
	slug: 'artigo-um',
	title: 'Artigo um',
	description: 'Descrição do artigo',
	publishedOn: '2026-12-20',
};
const post = {
	...entry,
	kind: 'blog_post',
	schemaVersion: 1,
	html: '<p>Olá</p>',
	mediaAssets: [{ mediaId: 'media-1', mimeType: 'image/webp', r2Key: 'media/1.webp' }],
};
const index = (posts: unknown[]) => ({ kind: 'blog_index', schemaVersion: 1, posts });
const kvWith = (values: Record<string, unknown>) => ({
	get: async (key: string) => values[key] ?? null,
});
const bucket = {
	get: async (key: string) =>
		key === 'media/1.webp' ? { body: new Blob(['imagem']).stream() } : null,
};

test('lista do artigo mais novo para o mais antigo', async () => {
	const older = { ...entry, slug: 'antigo', publishedOn: '2025-01-01' };
	const posts = await listPosts(kvWith({ 'blog:v1:index': index([older, entry]) }));
	assert.deepEqual(
		posts.map((item) => item.slug),
		['artigo-um', 'antigo'],
	);
});

test('índice vazio é válido; ausente ou inválido é erro', async () => {
	assert.deepEqual(await listPosts(kvWith({ 'blog:v1:index': index([]) })), []);
	await assert.rejects(listPosts(kvWith({})));
	await assert.rejects(listPosts(kvWith({ 'blog:v1:index': index([{ slug: 'x' }]) })));
	await assert.rejects(listPosts(kvWith({ 'blog:v1:index': { ...index([]), schemaVersion: 2 } })));
});

test('artigo não publicado é null; artigo inválido é erro', async () => {
	assert.equal(await getPost(kvWith({}), 'artigo-um'), null);
	assert.equal(await getPost(kvWith({}), undefined), null);
	assert.equal(await getPost(kvWith({ 'blog:v1:post:../index': post }), '../index'), null);
	await assert.rejects(getPost(kvWith({ 'blog:v1:post:artigo-um': entry }), 'artigo-um'));
	const found = await getPost(kvWith({ 'blog:v1:post:artigo-um': post }), 'artigo-um');
	assert.equal(found?.publishedOn.toISOString(), '2026-12-20T00:00:00.000Z');
});

test('serve só imagem citada pelo artigo publicado', async () => {
	const kv = kvWith({ 'blog:v1:post:artigo-um': post });
	const found = await getMedia(kv, bucket, 'artigo-um', 'media-1');
	assert.equal(found.status, 200);
	assert.equal(found.headers.get('Content-Type'), 'image/webp');
	assert.equal(await found.text(), 'imagem');

	assert.equal((await getMedia(kv, bucket, 'artigo-um', 'media-2')).status, 404);
	assert.equal((await getMedia(kv, bucket, 'artigo-um', 'media/1.webp')).status, 404);
	assert.equal((await getMedia(kvWith({}), bucket, 'artigo-um', 'media-1')).status, 404);
	await assert.rejects(getMedia(kv, { get: async () => null }, 'artigo-um', 'media-1'));
});
