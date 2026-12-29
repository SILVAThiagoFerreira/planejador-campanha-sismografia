import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import JSZip from 'jszip';
import {validatePackageSettings, packageFileName, buildPackage} from '../src/campaignPackage.js';

const config = JSON.parse(await readFile(new URL('../config.json', import.meta.url), 'utf8'));
const data = {meta: {date: '2026-12-29'}, scenario: {id: 2}};

test('nome do pacote vem de config.json', () => {
  assert.equal(packageFileName(data, config.report.package), 'ENAEX-SMP-20261229-cenario-2-pacote.zip');
});

test('configuração inválida é recusada', () => {
  for (const settings of [undefined, {}, {fileName: 'a.txt'}, {fileName: 'a/b.zip'}, {fileName: '{x}.zip'}]) assert.throws(() => validatePackageSettings(settings));
});

test('pacote guarda todos os arquivos com o conteúdo', async () => {
  const blob = await buildPackage([{name: 'a.txt', content: 'olá'}, {name: 'campanha.json', content: '{"schemaVersion":1}'}], JSZip);
  const zip = await JSZip.loadAsync(await blob.arrayBuffer());
  assert.deepEqual(Object.keys(zip.files).sort(), ['a.txt', 'campanha.json']);
  assert.equal(await zip.file('a.txt').async('string'), 'olá');
});

test('arquivo vazio ou nome repetido recusa o pacote', async () => {
  await assert.rejects(buildPackage([{name: 'a.txt', content: ''}], JSZip), /vazio/);
  await assert.rejects(buildPackage([{name: 'a', content: 'x'}, {name: 'a', content: 'y'}], JSZip), /repetido/);
});
