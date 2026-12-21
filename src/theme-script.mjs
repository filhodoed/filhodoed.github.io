// Inline no head: aplica o tema salvo antes da primeira pintura, sem piscar.
// Fica aqui porque astro.config.mjs calcula o hash dele para a CSP.
export const themeScript = `try {
	const theme = localStorage.getItem('theme');
	if (theme === 'light' || theme === 'dark') document.documentElement.dataset.theme = theme;
} catch {
	// Armazenamento bloqueado pelo navegador: segue o tema do sistema.
}`;
