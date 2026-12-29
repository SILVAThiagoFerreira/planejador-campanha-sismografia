// Pacote completo da campanha: um ZIP com os arquivos do cenário selecionado e o projeto JSON.
// ZIP usa o JSZip já vendorizado (vendor/jszip.min.js), sem dependência nova.
const FIELDS = ['date', 'scenario'];

/** Confere report.package (config.json); falha interrompe o build e a inicialização. */
export function validatePackageSettings(settings) {
  const name = settings?.fileName;
  if (typeof name !== 'string' || !name.endsWith('.zip') || /[\\/:*?"<>|]/.test(name)) throw new Error('Nome do pacote ausente ou inválido em config.json (report.package.fileName).');
  for (const [, key] of name.matchAll(/\{([^}]*)\}/g)) if (!FIELDS.includes(key)) throw new Error(`Campo desconhecido no nome do pacote (report.package.fileName): {${key}}`);
  return settings;
}

export function packageFileName(data, settings) {
  const values = {date: data.meta.date.replaceAll('-', ''), scenario: String(data.scenario.id)};
  return validatePackageSettings(settings).fileName.replace(/\{([^}]*)\}/g, (match, key) => values[key]);
}

/** Monta o ZIP. `files`: [{name, content}]; nome repetido ou conteúdo vazio recusa o pacote inteiro. */
export async function buildPackage(files, JSZip = globalThis.JSZip) {
  if (!JSZip) throw new Error('Biblioteca JSZip não carregada; não é possível gerar o pacote.');
  const zip = new JSZip(), names = new Set();
  for (const {name, content} of files) {
    if (!name || !content) throw new Error(`Arquivo vazio no pacote: ${name || 'sem nome'}.`);
    if (names.has(name)) throw new Error(`Nome repetido no pacote: ${name}.`);
    names.add(name);
    zip.file(name, content);
  }
  return zip.generateAsync({type: 'blob', compression: 'DEFLATE'});
}
