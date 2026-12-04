import {escapeHtml} from './html.js?v=1.0.0';

/**
 * Tabela de distâncias por ponto de monitoramento: processamento e HTML. Só apresenta o que o plano já calcula
 * (buildPlan): uma linha por ponto habilitado, na ordem do cadastro; uma coluna por área importada, com o nome
 * atual da área (state.polygons, pelo id, pois a cópia do plano pode estar antiga); "Menor distância" =
 * edgeDistance do ponto (mínimo entre áreas e linhas de pré-corte); "Origem da campanha" = distance do ponto,
 * sempre como número. Textos, casas decimais, locale e cores vêm de config.json (validação em distanceTableConfig.js).
 * Sem áreas não há tabela (buildDistanceTable devolve null). Nenhum campo ausente é suprido por padrão.
 */

/** Número com as casas decimais e o locale da configuração, sem rótulo de zero. */
export function formatNumber(value, settings) {
  if (!Number.isFinite(value) || value < 0) throw new Error(`Distância inválida na tabela: ${value}.`);
  return new Intl.NumberFormat(settings.locale, {minimumFractionDigits: settings.decimals, maximumFractionDigits: settings.decimals}).format(value);
}

/** Distância das colunas de área e da menor distância: zero exato vira o rótulo configurado. */
export function formatDistance(value, settings) {
  return value === 0 ? settings.zeroLabel : formatNumber(value, settings);
}

const labelCell = (value, settings) => ({value, text: formatDistance(value, settings)});
const numberCell = (value, settings) => ({value, text: formatNumber(value, settings)});

/**
 * Monta o modelo da tabela a partir do plano calculado e da lista atual de áreas importadas (state.polygons).
 * Devolve null quando não há áreas. Cada célula traz o valor numérico (metros) e o texto formatado.
 */
export function buildDistanceTable(plan, settings, areas) {
  if (!plan || !Array.isArray(plan.polygons) || !plan.polygons.length) return null;
  if (!Array.isArray(areas)) throw new Error('Lista de áreas atuais ausente para a tabela de distâncias.');
  const names = new Map(areas.map(a => [a.id, a.name]));
  const columns = plan.polygons.map(a => {
    if (!names.has(a.id)) throw new Error(`Área ${a.id} do plano não está nas áreas importadas.`);
    return {id: a.id, label: names.get(a.id)};
  });
  const rows = plan.communities.map(point => {
    const byArea = new Map(point.perPolygon.map(m => [m.polygonId, m]));
    const areaCells = plan.polygons.map(a => {
      const measure = byArea.get(a.id);
      if (!measure) throw new Error(`Distância do ponto ${point.name} até a área ${names.get(a.id)} ausente no plano.`);
      return {id: a.id, ...labelCell(measure.edgeDistance, settings)};
    });
    return {
      id: point.id,
      name: point.name,
      areas: areaCells,
      minimum: labelCell(point.edgeDistance, settings),
      origin: numberCell(point.distance, settings),
    };
  });
  return {columns, rows};
}

/** HTML da tabela: caption e textos vêm da configuração, escapados; a nota é ligada por aria-describedby (id `noteId`). */
export function renderDistanceTable(model, settings, noteId) {
  const head = `<tr><th scope="col" class="dist-point dist-head">${escapeHtml(settings.pointHeader)}</th>${model.columns.map(c => `<th scope="col" class="dist-head">${escapeHtml(c.label)}</th>`).join('')}<th scope="col" class="dist-head dist-summary">${escapeHtml(settings.minimumHeader)}</th><th scope="col" class="dist-head dist-summary">${escapeHtml(settings.originHeader)}</th></tr>`;
  const body = model.rows.map(row => `<tr><th scope="row" class="dist-point">${escapeHtml(row.name)}</th>${row.areas.map(a => `<td>${escapeHtml(a.text)}</td>`).join('')}<td class="dist-summary">${escapeHtml(row.minimum.text)}</td><td class="dist-summary">${escapeHtml(row.origin.text)}</td></tr>`).join('');
  return `<table class="dist-table" aria-describedby="${escapeHtml(noteId)}"><caption class="sr-only">${escapeHtml(settings.caption)}</caption><thead>${head}</thead><tbody>${body}</tbody></table>`;
}
