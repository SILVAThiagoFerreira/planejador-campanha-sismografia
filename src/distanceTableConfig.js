/**
 * Validação do bloco distanceTable de config.json. Módulo puro (sem DOM): usado pelo build (tools/build.mjs),
 * pela inicialização (app.js) e pelos testes. Chave ausente, desconhecida ou inválida recusa com a causa e o caminho;
 * não há valor padrão no código. Os valores são lidos pela tabela (src/distanceTable.js) e pela aplicação,
 * que os grava como variáveis CSS --dist-* na seção.
 */

const SETTINGS_KEYS = ['title', 'note', 'caption', 'errorPrefix', 'pointHeader', 'minimumHeader', 'originHeader', 'zeroLabel',
  'decimals', 'maxDecimals', 'locale', 'layout', 'colors'];
const TEXT_KEYS = ['title', 'note', 'caption', 'errorPrefix', 'pointHeader', 'minimumHeader', 'originHeader', 'zeroLabel'];
const LAYOUT_GROUPS = {
  widths: ['point', 'area', 'summary'],
  cellPadding: ['vertical', 'horizontal'],
  fontSizes: ['body', 'head'],
  fontWeights: ['head', 'strong'],
  frame: ['borderWidth', 'radius', 'focusWidth', 'focusOffset', 'stickyEdgeWidth'],
};
const COLOR_KEYS = ['header', 'headerText', 'rowFill', 'grid', 'frame', 'text', 'accent', 'pointEdge'];
const HEX_COLOR = /^#[0-9a-fA-F]{6}$/;

// Chaves exatas: uma chave desconhecida ou ausente recusa com o caminho completo.
function exactKeys(source, keys, path) {
  for (const key of Object.keys(source)) {
    if (!keys.includes(key)) throw new Error(`Chave desconhecida em ${path}: ${key}.`);
  }
  for (const key of keys) {
    if (source[key] === undefined) throw new Error(`${path}.${key} ausente em config.json.`);
  }
}

function objectAt(value, path) {
  if (!value || typeof value !== 'object' || Array.isArray(value)) throw new Error(`${path} deve ser um objeto.`);
  return value;
}

const isNumber = value => typeof value === 'number' && Number.isFinite(value);

// Regra por grupo de layout: larguras e tamanhos de fonte positivos, espaçamentos e contornos não negativos
// (exceto a largura do foco, positiva), pesos de fonte inteiros positivos.
function checkLayoutValue(group, key, value, path) {
  if (group === 'fontWeights') {
    if (!Number.isInteger(value) || value <= 0) throw new Error(`${path} deve ser um inteiro maior que zero.`);
    return;
  }
  const positive = group === 'widths' || group === 'fontSizes' || (group === 'frame' && key === 'focusWidth');
  if (!isNumber(value) || (positive ? value <= 0 : value < 0)) {
    throw new Error(`${path} deve ser um número ${positive ? 'maior que zero' : 'não negativo'}.`);
  }
}

/** Valida distanceTable (config.json). Devolve o próprio bloco quando válido. */
export function validateDistanceTableSettings(settings) {
  if (!settings || typeof settings !== 'object' || Array.isArray(settings)) throw new Error('Configuração distanceTable ausente em config.json.');
  exactKeys(settings, SETTINGS_KEYS, 'distanceTable');
  for (const key of TEXT_KEYS) {
    if (typeof settings[key] !== 'string' || !settings[key].trim()) throw new Error(`distanceTable.${key} deve ser um texto não vazio.`);
  }
  if (typeof settings.locale !== 'string' || !Intl.NumberFormat.supportedLocalesOf([settings.locale]).length) {
    throw new Error(`distanceTable.locale inválido: ${settings.locale}.`);
  }
  if (!Number.isInteger(settings.maxDecimals) || settings.maxDecimals < 0) {
    throw new Error('distanceTable.maxDecimals deve ser um inteiro não negativo.');
  }
  // O limite superior é o que o navegador aceita em Intl.NumberFormat (sem número fixo no código).
  try {
    new Intl.NumberFormat(settings.locale, {maximumFractionDigits: settings.maxDecimals});
  } catch {
    throw new Error(`distanceTable.maxDecimals fora do limite aceito pelo navegador: ${settings.maxDecimals}.`);
  }
  if (!Number.isInteger(settings.decimals) || settings.decimals < 0 || settings.decimals > settings.maxDecimals) {
    throw new Error(`distanceTable.decimals deve ser um inteiro de 0 a ${settings.maxDecimals} (distanceTable.maxDecimals).`);
  }
  const layout = objectAt(settings.layout, 'distanceTable.layout');
  exactKeys(layout, Object.keys(LAYOUT_GROUPS), 'distanceTable.layout');
  for (const [group, keys] of Object.entries(LAYOUT_GROUPS)) {
    const source = objectAt(layout[group], `distanceTable.layout.${group}`);
    exactKeys(source, keys, `distanceTable.layout.${group}`);
    for (const key of keys) checkLayoutValue(group, key, source[key], `distanceTable.layout.${group}.${key}`);
  }
  const colors = objectAt(settings.colors, 'distanceTable.colors');
  exactKeys(colors, COLOR_KEYS, 'distanceTable.colors');
  for (const key of COLOR_KEYS) {
    if (typeof colors[key] !== 'string' || !HEX_COLOR.test(colors[key])) throw new Error(`distanceTable.colors.${key} deve estar no formato #RRGGBB.`);
  }
  return settings;
}
