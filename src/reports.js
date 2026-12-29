/** Browser-only report orchestration: prévia/PNG em canvas, PDF vetorial e mensagem. Layout em reportLayout.js; geometria em core.js. */
import {number, coordinateNumber, coordinateDMM, reportDate, reportNotes, validateReportData} from './reportFormat.js';
import {layoutReport, situationBlock} from './reportLayout.js?v=1.3.14';
import {buildReportPdf} from './reportPdf.js?v=1.3.12';
import {footprintInCrs, validateSurfaceMetadata} from './superficie.js?v=1.0.0';
export {coordinateDMM, coordinateNumber, reportNotes, situationBlock};

export function buildWhatsAppMessage(data, template) {
  validateReportData(data);
  const { meta, plan, scenario } = data;
  const fields = {
    data: reportDate(meta.date), horario: meta.time || 'A definir', regiao: meta.blastName || `${plan.polygons?.length || 0} áreas de desmonte`,
    areas: (plan.polygons || []).map(p => `${p.name}: ${p.azimuth === null || p.azimuth === undefined ? 'direção não informada' : `${number(p.azimuth, 0)}°`}`).join('\n'),
    operacao: meta.operation || data.config.defaults?.operation || '', cenario: `${scenario.id} - ${scenario.title}`,
    quantidade: String(scenario.points.length), latitude: coordinateDMM(plan.origin.lat, 'lat'), longitude: coordinateDMM(plan.origin.lon, 'lon'),
    leste: coordinateNumber(plan.origin.x, 4), norte: coordinateNumber(plan.origin.y, 4), zona: String(meta.crsZone || 24),
    pontos: scenario.points.map((p, i) => `${i + 1}. ${p.name}${p.fixed ? ' (FIXO)' : ''}\n   ${coordinateDMM(p.lat, 'lat')} | ${coordinateDMM(p.lon, 'lon')}\n   Distância à origem: ${number(p.distance, 0)} m`).join('\n'),
    observacoes: reportNotes(meta.notes, 'Confirmar acesso, autorização de instalação e acoplamento dos instrumentos antes da campanha.'), responsavel: meta.responsible || '',
  };
  const source = template ?? meta.whatsappTemplate ?? data.config.report.whatsappTemplate;
  if (typeof source !== 'string' || !source.trim()) throw new Error('Informe o modelo da mensagem para WhatsApp.');
  return source.replace(/\{([a-z_]+)\}/g, (match, key) => {
    if (!(key in fields)) throw new Error(`Campo desconhecido na mensagem: ${match}`);
    return fields[key];
  }).trim();
}
/** Carrega uma imagem; `label` nomeia o recurso na mensagem de erro (ex.: identidade visual ou superfície da mina). */
function loadImage(url, label = 'a identidade visual do relatório') {
  return new Promise((resolve, reject) => {
    const img = new Image(); img.onload = () => resolve(img);
    img.onerror = () => reject(new Error(`Não foi possível carregar ${label}.`));
    img.src = new URL(url, document.baseURI).href;
  });
}
/** Imagens do relatório: identidade visual (brand, footerLogo) e mapa de satélite quando disponível. */
export async function loadReportImages(data) {
  const style = data.config.report;
  const [brand, footerLogo] = await Promise.all([loadImage(style.brandAsset), loadImage(style.footerLogoAsset)]);
  const images = {
    brand: { src: brand, width: brand.naturalWidth, height: brand.naturalHeight, format: 'JPEG' },
    footerLogo: { src: footerLogo, width: footerLogo.naturalWidth, height: footerLogo.naturalHeight, format: 'PNG' },
  };
  if (data.mapCanvas) images.map = { src: data.mapCanvas, width: data.mapCanvas.width, height: data.mapCanvas.height, format: 'PNG' };
  return images;
}
/**
 * Superfície georreferenciada da mina para o esquema de distâncias: metadados validados, PNG e limites
 * levados para a CRS do projeto. Devolve null quando surface.enabled é falso.
 */
export async function loadSituationSurface(data) {
  const surface = data.config.surface;
  if (!surface) throw new Error('Bloco surface ausente em config.json.');
  if (!surface.enabled) return null;
  if (!data.meta?.crsId) throw new Error('CRS do projeto ausente: a superfície da mina não pode ser posicionada.');
  const meta = await fetch(surface.metadataPath, { cache: 'no-cache' }).then(r => {
    if (!r.ok) throw new Error('Superfície da mina indisponível (data/superficie.json).');
    return r.json();
  });
  validateSurfaceMetadata(meta, data.config);
  const img = await loadImage(surface.imagePath, 'a superfície da mina');
  if (img.naturalWidth !== meta.image.width || img.naturalHeight !== meta.image.height) {
    throw new Error('A imagem da superfície não confere com data/superficie.json.');
  }
  return {
    layout: { bounds: footprintInCrs(meta.bounds, meta.crs, data.meta.crsId, globalThis.proj4) },
    image: { src: img, width: img.naturalWidth, height: img.naturalHeight, format: 'PNG' },
  };
}
/** Dados e imagens completos do relatório (inclui a superfície quando ativa). Usado por prévia, PNG, DOCX e PDF. */
export async function prepareReport(data) {
  validateReportData(data);
  const images = await loadReportImages(data);
  const surface = await loadSituationSurface(data);
  if (!surface) return { data, images };
  return { data: { ...data, surface: surface.layout }, images: { ...images, surface: surface.image } };
}
/** Fonte do relatório no canvas: uma única face (config.report.fontWeight e fontFamily); o negrito do layout não muda a face. */
function reportFont(style, size) { return `${style.fontWeight} ${size}px "${style.fontFamily}"`; }
/** Carrega a face da fonte do relatório antes de medir ou desenhar; sem a face carregada, recusa em vez de usar outra fonte. */
async function ensureReportFont(style) {
  const font = reportFont(style, 16);
  if (document.fonts?.load) await document.fonts.load(font);
  if (document.fonts && !document.fonts.check(font)) throw new Error(`Fonte do relatório não carregou (${style.fontFamily}, peso ${style.fontWeight}).`);
}
/** Lê config.report.fontFile e devolve o conteúdo em base64, para embutir no PDF. */
async function loadFontBase64(path) {
  if (!path) throw new Error('Arquivo da fonte do relatório ausente em config.json (report.fontFile).');
  const response = await fetch(path);
  if (!response.ok) throw new Error(`Fonte do relatório indisponível (${path}): HTTP ${response.status}.`);
  const bytes = new Uint8Array(await response.arrayBuffer());
  let binary = '';
  for (let i = 0; i < bytes.length; i += 0x8000) binary += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  return btoa(binary);
}
/** Medição de texto com a mesma fonte do canvas de desenho. */
function canvasMeasure(style) {
  const ctx = document.createElement('canvas').getContext('2d');
  return (str, size) => { ctx.font = reportFont(style, size); return ctx.measureText(str).width; };
}
/** Renderiza as operações do layout em canvas (prévia, PNG e imagem do DOCX). */
function drawLayoutToCanvas(layout, images, style) {
  const scale = style.scale;
  const canvas = document.createElement('canvas'); canvas.width = Math.round(layout.width * scale); canvas.height = Math.round(layout.height * scale);
  const ctx = canvas.getContext('2d'); ctx.scale(scale, scale); ctx.textBaseline = 'top';
  for (const op of layout.ops) {
    if (op.t === 'rect') {
      if (op.fill) { ctx.fillStyle = op.fill; ctx.fillRect(op.x, op.y, op.w, op.h); }
      if (op.stroke) { ctx.strokeStyle = op.stroke; ctx.lineWidth = op.lw; ctx.strokeRect(op.x, op.y, op.w, op.h); }
    } else if (op.t === 'line') {
      // alpha opcional (malha do esquema): ausente vale opacidade total.
      ctx.globalAlpha = op.alpha ?? 1; ctx.strokeStyle = op.color; ctx.lineWidth = op.lw; ctx.beginPath(); ctx.moveTo(op.x1, op.y1); ctx.lineTo(op.x2, op.y2); ctx.stroke(); ctx.globalAlpha = 1;
    } else if (op.t === 'circle') {
      ctx.fillStyle = op.fill; ctx.beginPath(); ctx.arc(op.x, op.y, op.r, 0, Math.PI * 2); ctx.fill();
    } else if (op.t === 'text') {
      ctx.font = reportFont(style, op.size); ctx.fillStyle = op.color; ctx.fillText(op.str, op.x, op.y);
    } else if (op.t === 'image') {
      const image = images[op.key];
      if (op.clip) { ctx.save(); ctx.beginPath(); ctx.rect(op.clip.x, op.clip.y, op.clip.w, op.clip.h); ctx.clip(); }
      ctx.drawImage(image.src, op.x, op.y, op.w, op.h);
      if (op.clip) ctx.restore();
    }
  }
  return canvas;
}
export async function renderReport(data) {
  validateReportData(data);
  const style = data.config.report;
  await ensureReportFont(style);
  if (document.fonts?.ready) await document.fonts.ready;
  const prepared = await prepareReport(data);
  const { images } = prepared;
  const layout = layoutReport(prepared.data, { measure: canvasMeasure(style), imageSize: key => ({ width: images[key].width, height: images[key].height }) });
  return drawLayoutToCanvas(layout, images, style);
}
export function downloadBlob(blob, filename) {
  const url=URL.createObjectURL(blob), a=document.createElement('a'); a.href=url;a.download=filename;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),15000);
}
export function downloadText(text, filename) { downloadBlob(new Blob(['﻿',text],{type:'text/plain;charset=utf-8'}),filename); }
export async function exportReport(data, format='pdf', {download=true}={}) {
  const name=`ENAEX-SMP-${data.meta.date.replaceAll('-','')}-cenario-${data.scenario.id}`;
  if(format==='png') {
    const canvas=await renderReport(data);
    const blob=await new Promise(resolve=>canvas.toBlob(resolve,'image/png'));
    if(!blob)throw new Error('O navegador não conseguiu gerar a imagem.');if(download)downloadBlob(blob,`${name}.png`);return {canvas,blob,filename:`${name}.png`};
  }
  if(format!=='pdf')throw new Error('Formato de exportação não suportado.');
  const Constructor=globalThis.jspdf?.jsPDF;
  if(!Constructor)throw new Error('Biblioteca PDF indisponível. Recarregue a página.');
  const prepared=await prepareReport(data);
  const fontBase64=await loadFontBase64(data.config.report.fontFile);
  const pdf=buildReportPdf(prepared.data,Constructor,prepared.images,{fontBase64});
  const blob=pdf.output('blob');if(download)downloadBlob(blob,`${name}.pdf`);return {blob,filename:`${name}.pdf`};
}
