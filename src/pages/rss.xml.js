import rss from '@astrojs/rss';
import { env } from 'cloudflare:workers';
import { SITE_DESCRIPTION, SITE_TITLE } from '../consts';
import { listPosts } from '../lib/blog';

export async function GET(context) {
	const posts = await listPosts(env.BLOG_KV);
	return rss({
		title: SITE_TITLE,
		description: SITE_DESCRIPTION,
		site: context.site,
		items: posts.map((post) => ({
			title: post.title,
			description: post.description,
			pubDate: post.publishedOn,
			link: `/blog/${post.slug}/`,
		})),
	});
}
