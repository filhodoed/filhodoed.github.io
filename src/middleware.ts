import { defineMiddleware } from 'astro:middleware';

// KV, R2 ou conteúdo inválido: detalhe só no log, página genérica para quem visita.
export const onRequest = defineMiddleware(async (context, next) => {
	try {
		return await next();
	} catch (error) {
		console.error('Falha ao montar a página', context.url.pathname, error);
		return context.rewrite('/503');
	}
});
