// @ts-check

import mdx from '@astrojs/mdx';
import sitemap from '@astrojs/sitemap';
import { defineConfig, fontProviders } from 'astro/config';

// https://astro.build/config
export default defineConfig({
	site: 'https://filhodoed.redcircuit.com.br',
	integrations: [mdx(), sitemap()],
	// A home é a lista de artigos; /blog continua válido para links antigos.
	redirects: { '/blog': '/' },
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
