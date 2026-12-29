import {readFile,writeFile,mkdir,cp} from 'node:fs/promises';
import {existsSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {validateMonitoringData} from '../src/monitoringData.js';
import {reportSettings} from '../src/monitoringReportConfig.js';
import {validateSurfaceConfig, validateSurfaceMetadata} from '../src/superficie.js';
import {validateHoleSettings} from '../src/holes.js';
import {validateCommunicationSettings} from '../src/communication.js';
import {validatePackageSettings} from '../src/campaignPackage.js';
import {validateDistanceTableSettings} from '../src/distanceTableConfig.js';
// Hash the canonical LF representation so Windows checkouts and the Pages Linux
// runner produce the same stable manifest.
const raw=(await readFile('config.json','utf8')).replace(/\r\n/g,'\n');
const config=JSON.parse(raw);
if(config.schemaVersion!==1||config.communities.length!==7||!config.crs.length) throw Error('Configuração inválida.');
for(const c of config.communities) if(!Number.isFinite(c.lat)||!Number.isFinite(c.lon)) throw Error('Comunidade inválida.');
const monitoring=config.monitoring;
if(!monitoring||monitoring.points.length!==7||new Set(monitoring.points).size!==7||monitoring.monthNames.length!==12||!monitoring.api?.saveAction||!monitoring.api?.authAction) throw Error('Configuração de monitoramento inválida.');
// O PDF do monitoramento lê layout, tamanhos e cores de monitoring.pdf; bloco incompleto interrompe o build.
if(!monitoring.pdf?.layout||!monitoring.pdf?.sizes||!monitoring.pdf?.colors) throw Error('Configuração de PDF do monitoramento incompleta (monitoring.pdf).');
if(typeof monitoring.pdf.logoAsset!=='string'||!existsSync(monitoring.pdf.logoAsset)) throw Error('Logo do PDF do monitoramento ausente (monitoring.pdf.logoAsset).');
// Relatório de apresentação (monitoring.report): bloco completo, cores válidas e logotipos existentes; qualquer falha interrompe o build.
reportSettings(monitoring,{fileExists:path=>existsSync(path)});
// PNG 4K do Gantt: largura em monitoring.png.widthPx nunca abaixo de minWidthPx (3840 px na especificação).
const png=monitoring.png;
if(!png||!Number.isInteger(png.widthPx)||!Number.isInteger(png.minWidthPx)||png.widthPx<png.minWidthPx||!png.fontStack||!png.fileName||!png.yearFileName||!png.summaryFileName) throw Error('Configuração de PNG do monitoramento inválida (monitoring.png: widthPx não pode ser menor que minWidthPx).');
// Textos exibidos ao usuário ficam em monitoring.ui; nenhum pode faltar ou estar vazio.
for(const key of ['sourceText','offlineNotice','loadFailedNotice','editHint','loginTitle','loginButton','editUnavailable','verifying','saveButton','saving','savedToast','saveFailed','cancelled']) {
  if(typeof monitoring.ui?.[key]!=='string'||!monitoring.ui[key].trim()) throw Error(`Texto monitoring.ui.${key} ausente em config.json.`);
}
// O snapshot do monitoramento, quando existir, precisa atender ao contrato da aplicação.
if(existsSync(monitoring.snapshotPath)){validateMonitoringData(JSON.parse(await readFile(monitoring.snapshotPath,'utf8')),monitoring);}
// Superfície georreferenciada (config.surface): bloco válido sempre; quando ativa, o PNG e data/superficie.json gerados
// por npm run build:superficie precisam existir, conferir com a configuração e ter o mesmo hash e tamanho da imagem.
validateSurfaceConfig(config);
// Contorno de furos (config.holes): bloco completo e valores válidos; a aplicação confere o mesmo bloco ao iniciar.
validateHoleSettings(config.holes);
// TXT de comunicação (report.communication): saudação, fuso, horas e modelos completos; a aplicação confere ao iniciar.
validateCommunicationSettings(config.report.communication);
// Pacote completo (report.package): nome do ZIP; a aplicação confere ao iniciar.
validatePackageSettings(config.report.package);
// Tabela de distâncias (distanceTable): bloco completo e valores válidos; a aplicação confere o mesmo bloco ao iniciar.
validateDistanceTableSettings(config.distanceTable);
// Fonte do relatório (report.fontFamily, fontWeight, fontFile, pdfFontFamily, fontMetrics): arquivo existente e métricas numéricas; falha interrompe o build.
{
  const r = config.report;
  if (!r.fontFamily || !Number.isInteger(r.fontWeight) || !r.pdfFontFamily || typeof r.fontFile !== 'string' || !existsSync(r.fontFile) || !Number.isFinite(r.fontMetrics?.ascent) || !Number.isFinite(r.fontMetrics?.topToMiddle)) {
    throw Error('Fonte do relatório incompleta ou ausente em config.json (report.fontFamily, fontWeight, fontFile, pdfFontFamily, fontMetrics).');
  }
}
if(config.surface.enabled){
  if(!existsSync(config.surface.metadataPath)||!existsSync(config.surface.imagePath)) throw Error('Superfície da mina ausente (data/superficie.json e assets/superficie). Gere com npm run build:superficie -- "arquivo.tif".');
  const surfaceMeta=JSON.parse(await readFile(config.surface.metadataPath,'utf8'));
  validateSurfaceMetadata(surfaceMeta,config);
  const imageBytes=await readFile(config.surface.imagePath);
  if(imageBytes.length!==surfaceMeta.image.bytes||createHash('sha256').update(imageBytes).digest('hex')!==surfaceMeta.image.sha256) throw Error('PNG da superfície não confere com data/superficie.json (tamanho ou hash).');
}
await mkdir('vendor',{recursive:true}); await mkdir('data',{recursive:true});
for(const [from,to] of [['leaflet/dist/leaflet.js','leaflet.js'],['leaflet/dist/leaflet.css','leaflet.css'],['leaflet/dist/images','images'],['proj4/dist/proj4.js','proj4.js'],['jspdf/dist/jspdf.umd.min.js','jspdf.umd.min.js'],['leaflet/LICENSE','leaflet-LICENSE'],['proj4/LICENSE.md','proj4-LICENSE.md'],['jspdf/LICENSE','jspdf-LICENSE']]) await cp(`node_modules/${from}`,`vendor/${to}`,{recursive:true});
await cp('node_modules/jszip/dist/jszip.min.js','vendor/jszip.min.js');
await cp('node_modules/jszip/LICENSE.markdown','vendor/jszip-LICENSE.markdown');
await writeFile('data/manifest.json',JSON.stringify({schemaVersion:1,version:config.version,configPath:'config.json',configSha256:createHash('sha256').update(raw).digest('hex')},null,2)+'\n');
console.log(JSON.stringify({event:'build_completed',time:new Date().toISOString(),version:config.version}));
