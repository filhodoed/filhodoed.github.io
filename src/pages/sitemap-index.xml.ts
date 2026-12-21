import type { APIRoute } from 'astro';
import { env } from 'cloudflare:workers';
import { listPosts } from '../lib/blog';

// Mesmo endereço do sitemap antigo. Slugs só têm a-z, 0-9 e hífen: não precisam de escape.
export const GET: APIRoute = async ({ site }) => {
	const posts = await listPosts(env.BLOG_KV);
	const paths = ['/', ...posts.map((post) => `/blog/${post.slug}/`)];
	const urls = paths.map((path) => `<url><loc>${new URL(path, site).href}</loc></url>`).join('');

	return new Response(
		`<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${urls}</urlset>`,
		{ headers: { 'Content-Type': 'application/xml; charset=utf-8' } },
	);
};
