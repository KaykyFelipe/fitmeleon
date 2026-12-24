/** O camaleão anda em cima da barra conforme a leitura. Vale para todas as páginas. */
const andar = () => {
  const { documentElement: raiz } = document;
  raiz.style.setProperty('--rolado', Math.min(1, scrollY / Math.max(1, raiz.scrollHeight - innerHeight)).toFixed(4));
};
addEventListener('scroll', andar, { passive: true });
andar();
