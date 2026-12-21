import type { APIRoute } from 'astro';
import { env } from 'cloudflare:workers';
import { getMedia } from '../../../lib/blog';

export const GET: APIRoute = ({ params }) =>
	getMedia(env.BLOG_KV, env.MEDIA_BUCKET, params.slug, params.mediaId);
