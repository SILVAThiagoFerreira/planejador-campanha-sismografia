import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {validateDistanceTableSettings} from '../src/distanceTableConfig.js';

const settings = JSON.parse(readFileSync(new URL('../config.json', import.meta.url), 'utf8')).distanceTable;
const withPatch = (patch) => ({...settings, ...patch});
const withLayout = (patch) => ({...settings, layout: {...settings.layout, ...patch}});
const withGroup = (group, patch) => withLayout({[group]: {...settings.layout[group], ...patch}});

test('validação: configuração do cadastro passa', () => {
  assert.equal(validateDistanceTableSettings(settings), settings);
});

test('validação: bloco ausente, chave desconhecida ou texto vazio recusam com a causa', () => {
  assert.throws(() => validateDistanceTableSettings(undefined), /Configuração distanceTable ausente/);
  const without = key => { const copy = {...settings}; delete copy[key]; return copy; };
  assert.throws(() => validateDistanceTableSettings(without('title')), /distanceTable\.title ausente/);
  assert.throws(() => validateDistanceTableSettings(without('caption')), /distanceTable\.caption ausente/);
  assert.throws(() => validateDistanceTableSettings(withPatch({extra: 1})), /Chave desconhecida em distanceTable: extra/);
  assert.throws(() => validateDistanceTableSettings(withPatch({zeroLabel: '  '})), /distanceTable\.zeroLabel deve ser um texto não vazio/);
  assert.throws(() => validateDistanceTableSettings(withPatch({errorPrefix: ''})), /distanceTable\.errorPrefix deve ser um texto não vazio/);
});

test('maxDecimals: decimals fora de 0 a maxDecimals recusa com a causa', () => {
  for (const decimals of [1.5, -1, '1', 9]) {
    assert.throws(() => validateDistanceTableSettings(withPatch({decimals})), /distanceTable\.decimals deve ser um inteiro de 0 a 4/);
  }
  assert.throws(() => validateDistanceTableSettings(withPatch({decimals: 2, maxDecimals: 1})), /distanceTable\.decimals deve ser um inteiro de 0 a 1/);
  assert.equal(validateDistanceTableSettings(withPatch({decimals: 2, maxDecimals: 2})).decimals, 2);
});

test('maxDecimals inválido no config falha com a causa', () => {
  for (const maxDecimals of [-1, 1.5, '4', null]) {
    assert.throws(() => validateDistanceTableSettings(withPatch({maxDecimals})), /distanceTable\.maxDecimals deve ser um inteiro não negativo/);
  }
  // Acima do que o navegador aceita em Intl.NumberFormat: a causa é o limite do navegador, não um valor silencioso.
  assert.throws(() => validateDistanceTableSettings(withPatch({maxDecimals: 1000})), /distanceTable\.maxDecimals fora do limite aceito pelo navegador: 1000/);
});

test('validação: locale inválido recusa com a causa', () => {
  assert.throws(() => validateDistanceTableSettings(withPatch({locale: 'zz'})), /distanceTable\.locale inválido: zz/);
});

test('validação: cores no formato #RRGGBB; chave de cor desconhecida ou ausente recusa', () => {
  assert.throws(() => validateDistanceTableSettings({...settings, colors: {...settings.colors, header: '#abc'}}), /distanceTable\.colors\.header deve estar no formato #RRGGBB/);
  const colorsWithout = {...settings.colors};
  delete colorsWithout.rowFill;
  assert.throws(() => validateDistanceTableSettings({...settings, colors: colorsWithout}), /distanceTable\.colors\.rowFill ausente/);
  assert.throws(() => validateDistanceTableSettings({...settings, colors: {...settings.colors, shade: '#000000'}}), /Chave desconhecida em distanceTable\.colors: shade/);
  const colorsWithoutAccent = {...settings.colors};
  delete colorsWithoutAccent.accent;
  assert.throws(() => validateDistanceTableSettings({...settings, colors: colorsWithoutAccent}), /distanceTable\.colors\.accent ausente/);
});

test('validação: layout ausente ou incompleto recusa com o caminho da chave', () => {
  assert.throws(() => validateDistanceTableSettings(withPatch({layout: undefined})), /distanceTable\.layout ausente/);
  const {frame, ...rest} = settings.layout;
  assert.throws(() => validateDistanceTableSettings(withPatch({layout: rest})), /distanceTable\.layout\.frame ausente/);
});

test('validação: mínimos e tamanhos de fonte positivos; espaçamentos e contornos não negativos', () => {
  assert.throws(() => validateDistanceTableSettings(withGroup('widths', {point: 0})), /distanceTable\.layout\.widths\.point deve ser um número maior que zero/);
  assert.throws(() => validateDistanceTableSettings(withGroup('widths', {area: 'x'})), /distanceTable\.layout\.widths\.area/);
  assert.throws(() => validateDistanceTableSettings(withGroup('fontSizes', {body: -2})), /distanceTable\.layout\.fontSizes\.body deve ser um número maior que zero/);
  assert.throws(() => validateDistanceTableSettings(withGroup('cellPadding', {vertical: -1})), /distanceTable\.layout\.cellPadding\.vertical deve ser um número não negativo/);
  assert.throws(() => validateDistanceTableSettings(withGroup('frame', {focusWidth: 0})), /distanceTable\.layout\.frame\.focusWidth deve ser um número maior que zero/);
  assert.equal(validateDistanceTableSettings(withGroup('frame', {radius: 0})).layout.frame.radius, 0);
});

test('validação: pesos de fonte são inteiros positivos; chave desconhecida em layout recusa', () => {
  assert.throws(() => validateDistanceTableSettings(withGroup('fontWeights', {head: 700.5})), /distanceTable\.layout\.fontWeights\.head deve ser um inteiro maior que zero/);
  assert.throws(() => validateDistanceTableSettings(withGroup('fontWeights', {strong: '600'})), /distanceTable\.layout\.fontWeights\.strong/);
  assert.throws(() => validateDistanceTableSettings(withLayout({shadow: {}})), /Chave desconhecida em distanceTable\.layout: shadow/);
});
