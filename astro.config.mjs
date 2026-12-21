// @ts-check

import { createHash } from 'node:crypto';
import cloudflare from '@astrojs/cloudflare';
import mdx from '@astrojs/mdx';
import { defineConfig, fontProviders } from 'astro/config';
import { themeScript } from './src/theme-script.mjs';

// O ambiente é escolhido no build, não no deploy. Sem esta trava, um build de dev sem
// CLOUDFLARE_ENV sairia com o Worker e o KV de main. WORKERS_CI_BRANCH vem do Workers Builds.
const branch = process.env.WORKERS_CI_BRANCH;
if (branch && (branch === 'main') !== !process.env.CLOUDFLARE_ENV) {
	throw new Error(
		`Branch ${branch} com CLOUDFLARE_ENV="${process.env.CLOUDFLARE_ENV ?? ''}": main fica sem a variável; as outras usam dev.`,
	);
}

// https://astro.build/config
export default defineConfig({
	site: 'https://filhodoed.redcircuit.com.br',
	output: 'server',
	// O CMS já reduz as imagens; o blog não tem sessão.
	adapter: cloudflare({ imageService: 'passthrough' }),
	session: false,
	integrations: [mdx()],
	// A home é a lista de artigos; /blog continua válido para links antigos.
	redirects: { '/blog': '/', '/sitemap-0.xml': '/sitemap-index.xml' },
	// Segunda barreira para o HTML que vem do KV: só roda script deste site.
	security: {
		csp: {
			directives: [
				"default-src 'self'",
				"base-uri 'none'",
				"form-action 'none'",
				"object-src 'none'",
			],
			// O Shiki põe as cores do código em atributos style.
			styleDirective: { resources: [{ resource: "'unsafe-inline'", kind: 'attribute' }] },
			scriptDirective: {
				hashes: [`sha256-${createHash('sha256').update(themeScript).digest('base64')}`],
			},
		},
	},
	markdown: {
		// Tema duplo: global.css troca as variáveis do Shiki conforme o tema ativo.
		shikiConfig: { themes: { light: 'github-light', dark: 'github-dark' }, defaultColor: false },
	},
	fonts: [
		{
			// Mesma Geist do resume-v2 (SIL OFL 1.1, ver src/assets/fonts/LICENSE.txt).
			provider: fontProviders.local(),
			name: 'Geist',
			cssVariable: '--font-geist',
			fallbacks: ['Helvetica Neue', 'sans-serif'],
			options: {
				variants: [
					{
						src: ['./src/assets/fonts/geist-latin.woff2'],
						weight: '100 900',
						style: 'normal',
						display: 'swap',
					},
				],
			},
		},
	],
});
