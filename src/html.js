// Escape de HTML único do projeto: textos vindos de dados ou de config.json, em conteúdo e em atributos.
export function escapeHtml(value) {
  return String(value ?? '').replace(/[&<>"']/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c]));
}
