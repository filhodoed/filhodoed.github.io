// Bindings do wrangler.jsonc, só com o que o blog usa.
declare module 'cloudflare:workers' {
	export const env: {
		BLOG_KV: import('./lib/blog').BlogKv;
		MEDIA_BUCKET: import('./lib/blog').MediaBucket;
	};
}
