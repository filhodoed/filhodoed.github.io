import { z } from 'astro/zod';

// Contrato gravado pelo CMS: packages/domain/src/blog/schema.ts, no repositório resume-v2.
// Campo desconhecido é ignorado; mudança incompatível usa outra versão de chave.
const Slug = z
	.string()
	.min(3)
	.max(96)
	.regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/);

const Entry = z.object({
	slug: Slug,
	title: z.string().min(1),
	description: z.string().min(1),
	publishedOn: z.iso.date().transform((day) => new Date(day)),
	updatedOn: z.iso
		.date()
		.transform((day) => new Date(day))
		.optional(),
	coverMediaId: z.string().min(1).optional(),
});

const Index = z.object({
	kind: z.literal('blog_index'),
	schemaVersion: z.literal(1),
	posts: z.array(Entry),
});

const Post = Entry.extend({
	kind: z.literal('blog_post'),
	schemaVersion: z.literal(1),
	html: z.string().min(1),
	mediaAssets: z.array(
		z.object({
			mediaId: z.string().min(1),
			mimeType: z.enum(['image/jpeg', 'image/png', 'image/webp']),
			r2Key: z.string().min(1),
		}),
	),
});

export type BlogEntry = z.infer<typeof Entry>;
export type BlogPost = z.infer<typeof Post>;

export interface BlogKv {
	get(key: string, type: 'json'): Promise<unknown>;
}

export interface MediaBucket {
	get(key: string): Promise<{ body: ReadableStream } | null>;
}

/** Índice ausente é falha, não lista vazia: o CMS sempre grava um, mesmo sem artigos. */
export async function listPosts(kv: BlogKv): Promise<BlogEntry[]> {
	const raw = await kv.get('blog:v1:index', 'json');
	if (raw === null) throw new Error('blog:v1:index não existe no KV');

	return Index.parse(raw).posts.sort((a, b) => b.publishedOn.valueOf() - a.publishedOn.valueOf());
}

/** Devolve null quando o artigo não está publicado neste canal. */
export async function getPost(kv: BlogKv, slug: string | undefined): Promise<BlogPost | null> {
	if (!Slug.safeParse(slug).success) return null;

	const raw = await kv.get(`blog:v1:post:${slug}`, 'json');
	return raw === null ? null : Post.parse(raw);
}

/** Só entrega imagem citada por artigo publicado: o bucket também guarda rascunhos e o currículo. */
export async function getMedia(
	kv: BlogKv,
	bucket: MediaBucket,
	slug: string | undefined,
	mediaId: string | undefined,
): Promise<Response> {
	const post = await getPost(kv, slug);
	const asset = post?.mediaAssets.find((candidate) => candidate.mediaId === mediaId);
	if (!asset) return new Response(null, { status: 404 });

	const object = await bucket.get(asset.r2Key);
	if (!object) throw new Error(`Imagem ${asset.mediaId} está no artigo, mas não no R2`);

	return new Response(object.body, {
		headers: {
			// Curto de propósito: despublicar o artigo também tira a imagem do ar.
			'Cache-Control': 'public, max-age=300',
			'Content-Type': asset.mimeType,
			'X-Content-Type-Options': 'nosniff',
		},
	});
}

export function mediaPath(slug: string, mediaId: string): string {
	return `/media/${slug}/${mediaId}`;
}
