# filhodoed.github.io

Blog pessoal em Astro, servido por um Worker da Cloudflare em [filhodoed.redcircuit.com.br](https://filhodoed.redcircuit.com.br). Os artigos são escritos no CMS do repositório `resume-v2`. O site os lê do KV e as imagens do R2 a cada visita, sem build por artigo.

## Como funciona

- `output: 'server'` com `@astrojs/cloudflare`: cada página é montada no Worker a partir do KV (`BLOG_KV`). As imagens vêm do R2 (`MEDIA_BUCKET`), pela rota `src/pages/media/[slug]/[mediaId].ts`.
- `src/lib/blog.ts` valida o que vem do KV contra o contrato do CMS (`packages/domain/src/blog/schema.ts`, no `resume-v2`).
- Falha no KV, no R2 ou conteúdo inválido vira a página 503 (`src/middleware.ts`). O detalhe fica só no log.
- A CSP só permite os scripts do próprio site (`astro.config.mjs`).
- `filhodoed.github.io` (GitHub Pages) só redireciona para o domínio novo: `.github/pages-redirect/` e o workflow `deploy.yml`.

## Ambientes

| Ambiente | Worker | Endereço |
| --- | --- | --- |
| dev | `filhodoed-github-io-dev` | `dev.filhodoed.redcircuit.com.br`, atrás do Cloudflare Access |
| main | `filhodoed-github-io` | `filhodoed.redcircuit.com.br` |

O Workers Builds publica a cada push na branch. O ambiente é escolhido no build pela variável `CLOUDFLARE_ENV` (vazia em `main`, `dev` nas outras). `scripts/check-deploy-target.mjs` confere se o Worker e o KV gerados são os do ambiente pedido.

## Comandos

| Comando | O que faz |
| --- | --- |
| `npm install` | Instala as dependências |
| `npm run dev` | Servidor local em `localhost:4321` |
| `npm test` | Testes (`node --test`) |
| `npm run build` | Build e conferência do destino |
| `npm run preview` | Prévia do build |

O CI (`ci.yml`) roda os testes e o build dos dois ambientes nos PRs e nos pushes para `dev` e `main`, e termina no job `CI (portão)`. O `security.yml` roda Semgrep e Gitleaks nos PRs e nos pushes para essas branches.

## Estrutura

```text
src/
├── components/   # cabeçalho, rodapé, compartilhar
├── layouts/      # página de artigo
├── lib/blog.ts   # leitura e validação dos artigos do KV
├── middleware.ts # erro vira 503
└── pages/        # home, artigo, mídia, RSS, sitemap, 404 e 503
scripts/check-deploy-target.mjs
.github/pages-redirect/   # redirect do GitHub Pages
```

## Crédito

Tema baseado no [Bear Blog](https://github.com/HermanMartinus/bearblog/).
