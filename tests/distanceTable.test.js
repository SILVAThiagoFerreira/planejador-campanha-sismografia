import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import proj4 from 'proj4';
import {buildCampaignPlan} from '../src/planner.js';
import {buildDistanceTable,formatDistance,formatNumber,renderDistanceTable} from '../src/distanceTable.js';

// Tabela de distâncias: monta a partir de um plano real (exemplo demonstrativo do config.json e as comunidades do cadastro).
const config = JSON.parse(readFileSync(new URL('../config.json', import.meta.url), 'utf8'));
const settings = config.distanceTable;
const utm = config.crs.find(c => c.id === 'EPSG:31984').definition;
const project = (lon, lat) => { const [x, y] = proj4('EPSG:4326', utm, [lon, lat]); return {x, y}; };
const unproject = (x, y) => { const [lon, lat] = proj4(utm, 'EPSG:4326', [x, y]); return {lon, lat}; };
const {origin} = config.example;
const polygons = config.example.offsets.map((offsets, i) => ({
  id: `demo-${i}`, name: `Área ${i + 1}`, source: 'teste',
  vertices: offsets.map(([x, y]) => ({x: x + origin.x, y: y + origin.y})), direction: config.example.directions[i],
}));
const enabled = config.communities.filter(c => c.enabled);
// Plano pelo mesmo filtro de habilitação usado pela tela (buildCampaignPlan), a partir do cadastro completo.
const planFor = (communities = config.communities, areas = polygons) => buildCampaignPlan({
  polygons: areas, lines: [], communities, instrumentCount: 3, project, unproject,
  config: {validation: config.validation, planner: config.planner},
});
const plan = planFor();
const table = (p = plan, areas = polygons) => buildDistanceTable(p, settings, areas);

test('uma linha por ponto habilitado, na ordem do cadastro', () => {
  const model = table();
  assert.equal(model.rows.length, 7);
  assert.deepEqual(model.rows.map(r => r.id), enabled.map(c => c.id));
  assert.deepEqual(model.rows.map(r => r.name), enabled.map(c => c.name));
});

test('ponto com enabled:false fica fora da tabela pelo filtro real do cálculo (buildCampaignPlan)', () => {
  const communities = config.communities.map(c => c.id === 'P03' ? {...c, enabled: false} : c);
  const model = table(planFor(communities));
  assert.equal(model.rows.length, 6);
  assert.ok(!model.rows.some(r => r.id === 'P03'));
});

test('colunas: uma por área importada, na ordem de importação', () => {
  const model = table();
  assert.deepEqual(model.columns.map(c => c.label), ['Área 1', 'Área 2']);
  for (const row of model.rows) assert.deepEqual(row.areas.map(a => a.id), polygons.map(p => p.id));
});

test('valores conferem com o plano: borda de cada área, menor distância e origem', () => {
  const model = table();
  for (const row of model.rows) {
    const point = plan.communities.find(c => c.id === row.id);
    row.areas.forEach((cell, i) => {
      const measure = point.perPolygon.find(m => m.polygonId === polygons[i].id);
      assert.equal(cell.value, measure.edgeDistance);
    });
    assert.equal(row.minimum.value, point.edgeDistance);
    assert.equal(row.origin.value, point.distance);
    // Sem linhas de pré-corte, a menor distância é a menor entre as colunas de área.
    assert.equal(row.minimum.value, Math.min(...row.areas.map(a => a.value)));
  }
});

test('formato pt-BR com uma casa decimal; zero mostra o rótulo configurado', () => {
  assert.equal(formatDistance(1234.56, settings), '1.234,6');
  assert.equal(formatDistance(12.34, settings), '12,3');
  assert.equal(formatDistance(0.04, settings), '0,0');
  assert.equal(formatDistance(0, settings), settings.zeroLabel);
  assert.throws(() => formatDistance(NaN, settings), /Distância inválida/);
  assert.throws(() => formatDistance(-1, settings), /Distância inválida/);
});

test('origem da campanha é sempre número: zero não vira o rótulo "dentro"', () => {
  const synthetic = {
    polygons: [{id: 'a', name: 'A'}],
    communities: [{id: 'x', name: 'Ponto X', edgeDistance: 0, distance: 0, perPolygon: [{polygonId: 'a', edgeDistance: 0}]}],
  };
  const row = buildDistanceTable(synthetic, settings, [{id: 'a', name: 'A'}]).rows[0];
  assert.equal(row.origin.text, formatNumber(0, settings));
  assert.notEqual(row.origin.text, settings.zeroLabel);
  assert.equal(row.minimum.text, settings.zeroLabel);
});

test('ponto dentro de uma área mostra o rótulo de zero', () => {
  // Centro aproximado do quadrilátero da Área 1 do exemplo: interior, distância à borda zero.
  const inside = unproject(origin.x - 60, origin.y - 15);
  const withInside = planFor([...config.communities, {id: 'T1', name: 'Ponto de teste', lat: inside.lat, lon: inside.lon, enabled: true, fixed: false, priority: 1}]);
  const row = table(withInside).rows.find(r => r.id === 'T1');
  assert.equal(row.areas[0].text, settings.zeroLabel);
  assert.equal(row.minimum.text, settings.zeroLabel);
  assert.notEqual(row.areas[1].text, settings.zeroLabel);
});

test('NaN e valores negativos recusam a tabela com a causa, sem célula vazia', () => {
  for (const bad of [NaN, -1]) {
    const minimum = {...plan, communities: plan.communities.map((c, i) => i === 0 ? {...c, edgeDistance: bad} : c)};
    assert.throws(() => table(minimum), /Distância inválida na tabela/);
    const area = {...plan, communities: plan.communities.map((c, i) => i === 0 ? {...c, perPolygon: c.perPolygon.map((m, j) => j === 0 ? {...m, edgeDistance: bad} : m)} : c)};
    assert.throws(() => table(area), /Distância inválida na tabela/);
    const origin = {...plan, communities: plan.communities.map((c, i) => i === 0 ? {...c, distance: bad} : c)};
    assert.throws(() => table(origin), /Distância inválida na tabela/);
  }
});

test('sem áreas não há tabela', () => {
  assert.equal(buildDistanceTable({...plan, polygons: []}, settings, polygons), null);
  assert.equal(buildDistanceTable(null, settings, polygons), null);
});

test('área sem distância correspondente no plano recusa a tabela, sem valor suposto', () => {
  const broken = {...plan, communities: plan.communities.map(c => ({...c, perPolygon: c.perPolygon.slice(1)}))};
  assert.throws(() => table(broken), /ausente no plano/);
});

test('renomear área reflete na tabela: o rótulo vem do nome atual, pelo id', () => {
  const renamed = polygons.map(p => p.id === 'demo-0' ? {...p, name: 'Área renomeada'} : p);
  const model = table(plan, renamed);
  assert.deepEqual(model.columns.map(c => c.label), ['Área renomeada', 'Área 2']);
  assert.ok(renderDistanceTable(model, settings, 'distance-note').includes('Área renomeada'));
  // A cópia do plano guarda o nome antigo: por isso o rótulo não pode vir de plan.polygons.
  assert.equal(plan.polygons[0].name, 'Área 1');
});

test('área do plano que não está mais nas áreas importadas recusa a tabela', () => {
  assert.throws(() => table(plan, polygons.slice(1)), /não está nas áreas importadas/);
  assert.throws(() => buildDistanceTable(plan, settings, undefined), /Lista de áreas atuais ausente/);
});

test('HTML: rótulos da configuração, nomes de área escapados e uma linha por ponto', () => {
  const evil = {...plan, polygons: [{...plan.polygons[0], name: '<img src=x>'}, plan.polygons[1]]};
  const html = renderDistanceTable(table(evil, [{...polygons[0], name: '<img src=x>'}, polygons[1]]), settings, 'distance-note');
  assert.ok(html.includes(settings.pointHeader) && html.includes(settings.minimumHeader) && html.includes(settings.originHeader));
  assert.ok(html.includes('&lt;img src=x&gt;'));
  assert.ok(!html.includes('<img'));
  const body = html.slice(html.indexOf('<tbody>'));
  assert.equal((body.match(/<tr>/g) || []).length, 7);
  const head = html.slice(html.indexOf('<thead>'), html.indexOf('</thead>'));
  assert.equal((head.match(/<th /g) || []).length, 1 + 2 + 2);
});

test('HTML: nome de comunidade com marcação é escapado', () => {
  const evil = {...plan, communities: plan.communities.map((c, i) => i === 0 ? {...c, name: '<b onmouseover=x>Ponto</b>'} : c)};
  const html = renderDistanceTable(table(evil), settings, 'distance-note');
  assert.ok(html.includes('&lt;b onmouseover=x&gt;Ponto&lt;/b&gt;'));
  assert.ok(!html.includes('<b '));
});

test('HTML: caption vem da configuração e a nota é ligada por aria-describedby', () => {
  const html = renderDistanceTable(table(), settings, 'distance-note');
  assert.ok(html.includes(`<caption class="sr-only">${settings.caption}</caption>`));
  assert.ok(html.includes('<table class="dist-table" aria-describedby="distance-note">'));
});
