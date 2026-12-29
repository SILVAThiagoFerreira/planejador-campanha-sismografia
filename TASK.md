# Entrega

Construir aplicação independente no navegador com visual do Aviso de Desmonte, sete comunidades fornecidas, importação de múltiplas áreas DXF, direção por área, quantidade de sismógrafos, três cenários explicados, mapa e relatórios DOCX/PDF/PNG/TXT. Publicar no GitHub Pages após testes de geometria, validação de exportação e inspeção visual desktop/mobile.

Permitir marcar pontos habilitados como fixos, garantindo sua inclusão nos três cenários e sua persistência no projeto sem alterar a quantidade total de instrumentos.

Configuração centralizada em config.json. Arquitetura modular: leitura DXF, validação, geometria, planejamento, mapa, relatórios, logs e controlador. Bibliotecas locais versionadas justificadas no README. Não modificar ferramentas vizinhas nem arquivos originais de referência.

## Ajustes do relatório — 06/09/2026

Horário inicial: 12:00. Responsável inicial: Setor Técnico de Operações - Enaex Brasil. Os presets ficam em config.json; campanhas restauradas/importadas com horário vazio ou responsável padrão antigo recebem os novos valores, preservando valores personalizados. O relatório remove o subtítulo de cenário e o parágrafo sobre previsão de vibração; o rodapé mostra somente o responsável e logo proporcional. Avanço planejado apresenta horário e quantidade em uma frase e desmonte em linha separada. A seleção e os nomes dos arquivos continuam identificando o cenário.

Logo da aplicação atualizado com VISUAL/logo.png fornecido pelo usuário, copiado sem alteração para assets/planejador-logo.png. Aplicado ao cabeçalho, carregamento, favicon e ícone Apple; caminho visual.logo no config.json.

## Ajuste do bloco de situação — relatório PDF

Esquema de distâncias e mapa de satélite da seção "SITUAÇÃO ESPACIAL DO DESMONTE" ocupam o mesmo retângulo: largura da coluna e altura `report.situationBlock.heightRatio` vezes a largura. O esquema é gerado com `report.situationBlock.diagramWidth` e a proporção do bloco; o mapa é recortado para preencher o bloco, sem moldura cinza. Ambos os valores ficam em config.json.

## PDF com texto vetorial — 2026-10-26

Refatoração do relatório: layout único em src/reportLayout.js, prévia/PNG/DOCX em canvas (src/reports.js) e PDF vetorial em src/reportPdf.js. Adicionada a chave report.pdfFontFamily em config.json ("helvetica"). Coordenadas UTM sem agrupamento de milhar na prévia, mensagem, relatório e PDF. Testes em tests/reports.test.js cobrem formatação, layout e geração do PDF com jsPDF. Versão de cache dos módulos atualizada para 1.2.0.


## Contorno de furos — 2026-11-23

- [x] Arquivo de furos (POINT em `holes.collarLayer`) gera contorno pelos centros; polilinhas abertas "Real Hole" são ignoradas com aviso. Regras em SPEC.md, seção "Arquivo de furos".
- [x] Módulos src/delaunay.js (Bowyer–Watson, sem dependência) e src/holes.js; parser em src/dxf.js recebe o bloco `holes` pelo lote (src/dxfBatch.js).
- [x] Método trocado para o de REPORTS\Delimitação - LIB (decisão do usuário, 2026-11-24): alpha shape com raio de 4,5 m, curva Catmull-Rom com 8 pontos por trecho, só o anel externo de cada região, vazios ignorados. Substitui a regra de comprimento de aresta com Gabriel, que tinha sido usada antes. Valores conferidos com o script real sobre a grade de teste e sobre PP691126 (552 vértices, 2832,08 m², menor distância interna 0,271 m).
- [x] Configuração do bloco `holes` em config.json, validada na inicialização e no build; versões de cache: holes.js 1.1.1 (importado por dxf.js e app.js), dxf.js 1.3.9 (importado por dxfBatch.js 1.3.9), dxfBatch.js 1.3.9 (importado por app.js), app.js 1.7.1 (versão do remoto mantida e acrescida), config 1.1.15 (do remoto).
- [x] Testes com dados sintéticos em tests/holes.test.js (grade, forma L, vazio interno, regiões separadas, furo isolado, linha aberta, sobreposição, rótulos, regras de unir registros, validação de configuração, DXF em modo furos, lote recusado).
- [x] Suíte completa: 178/178 passam.
- [x] Plano de furos real PP691126 (pasta 20261124): contorno de 552 vértices pelo método da LIB; 38 registros repetidos unidos; 265 furos internos ficam dentro, sem entrar na área; 2 furos (2015, 2020) a menos de 0,5 m da curva, avisados.
- [x] Decisão do usuário (2026-11-24): aceitar o contato no furo 2020 do REG641126. Dois contornos externos podem se tocar em um furo; o aviso informa o furo. O REG importa como 4 contornos: principal (26 furos de borda, 208 vértices), bloco de 14 furos (112 vértices), e dois pequenos de 6 e 4 furos (48 e 32 vértices), que se tocam no 2020.
- [x] Confirmado pelo usuário (2026-11-24): os dois contornos pequenos do REG (6 e 4 furos) são blocos reais.
- [ ] Projeto salvo no navegador pode manter o contorno antigo do PP (89 vértices, versão anterior); remover ou usar "Limpar campanha" antes de importar de novo.
- [ ] Verificação no navegador com os arquivos reais (cópia temporária fora do repositório) ainda não feita.

## Importação DXF por arquivo — 2026-10-30

- [x] Polilinha com último vértice coincidente com o primeiro aceita como área fechada, com aviso (CAD que não grava a flag de fechamento). Tolerância em config.json (`validation.closureToleranceMeters`).
- [x] Lote importado por arquivo (src/dxfBatch.js): válidos entram, recusados listados com nome e causa.
- [x] Testes em tests/dxfImport.test.js com dados sintéticos; DXF reais de campanha não entram no repositório público.
- [x] Decisão do usuário (2026-10-30): linhas abertas de pré-corte entram no cálculo (origem e distância à borda), sem área. `PC561026.dxf` está sobre a borda da área `PP561026.dxf`, então os resultados desta campanha não mudam.
- [x] Linhas de pré-corte: validateLines, planner, mapa (cor em config.json), lista com remoção, campo `lines` no projeto e testes em tests/preCutLines.test.js.

## Monitoramento sismográfico — 2026-10-27

- [x] Importador da planilha Gantt (tools/import-gantt.mjs, npm run import:gantt) e snapshot data/monitoramento.json.
- [x] Seção de monitoramento: grade, legenda, contagens, tabela por comunidade, visão anual, PDF mês/ano.
- [x] Edição com login e gravação via API (cliente em src/monitoringApi.js).
- [x] Backend Google Apps Script em apps-script/ (Code.gs, appsscript.json, README.md).
- [x] Ajustes de UX do monitoramento (2026-10-27): sem deslocamento de layout ao exibir avisos (status abaixo da barra, altura reservada), botões de edição com posição fixa, login sempre com campos vazios e foco em Usuário, rótulo cinza para pontos sem monitoramento (monitoring.colors.mutedPoint), autocomplete username/current-password.
- [x] Edição simplificada (2026-10-27): diálogo pequeno com fundo desfocado, ação `auth` no backend, sessão em memória, "Salvar" direto, toast de sucesso, limite de 5 tentativas por 10 min e textos técnicos removidos da tela (config.json, monitoring.ui).
- [x] Backend sem setup manual: padrões de ADMIN_USER, ADMIN_PASSWORD_SHA256, XLSX_FILE_ID e SPREADSHEET_ID quando as propriedades não existem; setup() grava as ausentes sem sobrescrever (teste em tests/appsScript.test.js).
- [ ] Preencher monitoring.apiUrl em config.json com a URL do Apps Script implantado (até lá a edição mostra "Edição indisponível no momento.").
- [ ] Trocar a senha inicial (admin) antes de uso real: gerarHashSenha() e ADMIN_PASSWORD_SHA256. O padrão "admin" está no código; sem a troca, qualquer pessoa que leia o repositório entra como administrador.
- [ ] Decidir se os nomes dos pontos do config.json devem seguir a planilha ("Comunidade Pau Ferro", "Comunidade Pichilinga"), já adotados aqui.
- [ ] Corrigir na planilha original as anomalias listadas (março e agosto de 2025; N ausente em 29/02/2025).

## Limpeza de textos e Gantt em PDF — 2026-11-06

- [x] Página do planejador sem parágrafos de instrução (painel, áreas, direção, monitoramento, mensagem, projeto, mapa, cenários, relatório, rodapé e carregamento). Rótulos, títulos, estados vazios curtos, avisos de fonte e mensagens de validação mantidos. Relatório (PDF, DOCX, PNG, TXT) inalterado.
- [x] PDF do Gantt (mês e ano) redesenhado: legenda, cartões de contagem e tabela por comunidade lado a lado, sem sobreposição; nomes do resumo anual quebram em linhas. Medidas, tamanhos e cores em `monitoring.pdf` (config.json). Dados e rótulos da tabela inalterados.
- [x] Configuração: `monitoring.pdf.layout`, `sizes` e `colors`; build valida o bloco. `monitoring.ui.loginHint` removido (diálogo de login sem texto de apoio).
- [x] Testes em tests/monitoringPdf.test.js (uma página por mês, 13 no ano, colunas sem sobreposição, chave ausente recusada, textos removidos da página).
- [x] Reprovação do visual do PDF do Gantt (2026-11-06): refeito com a paleta Enaex do VISUAL_STANDARD do hub (vermelho `#E20613`, cinzas `#38424B`, `#4A4F55`, `#8A8F96`, `#E3E3E3`), fundo branco, grade de filetes finos, marcas em pílulas, legenda em uma linha, cartões sem caixas, tabela com filetes e logotipo Enaex colorido (`assets/enaex-brasil.png`, cópia do hub). Medidas, cores e logo em `monitoring.pdf`; o controlador lê o logo de `monitoring.pdf.logoAsset`. Teste de paleta em tests/monitoringPdf.test.js. Prévias conferidas em output/gantt-preview/ (não versionadas).
- [x] Exportação PNG 4K do Gantt (2026-11-06): botões "Exportar mês (PNG 4K)" e "Exportar ano (PNG 4K)". Mesmo layout e cores do PDF, desenhado em canvas na resolução final (3840 × 2715 px, RGB). Ano gera ZIP com 12 meses e resumo, via JSZip já vendorizado (sem dependência nova). Config em `monitoring.png` (widthPx, minWidthPx = 3840, fontStack, nomes); build recusa largura abaixo do mínimo; testes em tests/monitoringPng.test.js. Layout compartilhado em src/monitoringGantt.js. Versões de cache: app.js 1.4.0, controlador 1.4.0, monitoringPdf/monitoringPng/monitoringGantt 1.4.0. Prévias 4K em output/gantt-preview/ (não versionadas).

## Relatório de apresentação do monitoramento — 2026-11-06

- [x] Referência medida (RT - DESVIOS DE PERFURAÇÃO - PC56B, 14 páginas): página, margens, fontes, tamanhos, cores, logotipos, rodapé e tabelas documentados em SPEC.md.
- [x] Bloco `monitoring.report` em config.json; validação em src/monitoringReportConfig.js, usada pela exportação e pelo build (tools/build.mjs).
- [x] Módulo src/monitoringReportPdf.js com três páginas: capa e resumo (filtros, seis indicadores e tabela por comunidade), grade do mês e resumo anual. Reaproveita `painter` e `measureWith` de monitoringGantt.js e `drawOpsPdf` de monitoringPdf.js.
- [x] Botão "Gerar relatório (PDF)" na seção de monitoramento; usa o ano e o mês dos filtros; "Exportar mês (PDF)" passa a ser secundário.
- [x] Testes em tests/monitoringReport.test.js (contagens conferidas a partir do JSON, filtros, mês sem registro, margens, paleta e PDF de três páginas).
- [x] Prévias em output/report-preview/ (não versionadas): PDF, páginas em PNG e comparações lado a lado com a referência.
- [ ] Logotipo da Mineração Vale Verde (assets/mineracao-vale-verde.png) foi extraído do PDF de referência e é publicado no Pages. Confirmar se pode ficar público.
- [ ] Confirmar a tradução do rodapé ("ESTRITAMENTE PRIVADO E CONFIDENCIAL") e a exceção de dois logotipos por página (VISUAL_STANDARD pede um logo por página).
- [ ] O dashboard não tem filtro de pontos/comunidades; a capa informa os 7 pontos. Se o filtro for criado, o relatório precisa aceitar o subconjunto.
- Versões de cache: monitoringGantt, monitoringPdf, monitoringPng, monitoringReportConfig e monitoringReportPdf em 1.5.0; controlador 1.5.0; app.js 1.5.0 (index.html).

## Renomear áreas e limpeza da página — 2026-11-12

- [x] Renomear áreas e linhas de pré-corte importadas direto na lista (campo editável, confirmado com Enter ou ao sair do campo). Regra em src/areaNames.js; limite em config.validation.maxLabelLength; nome vazio ou longo demais é recusado com a causa. O nome vai para a lista de direções do relatório (prévia, PDF, DOCX e PNG), tooltip do mapa e projeto salvo.
- [x] Projeto: nomes de área e linha validados e aparados em validateProject. Testes em tests/areaNames.test.js.
- [x] Página limpa: rodapé, rótulos de seção repetidos, título "Três cenários. Uma campanha." (agora "Cenários"), frases de satélite e de modo vetorial no mapa, frase de critério dos cartões e explicação de ponto fixo repetida em cada comunidade. Relatórios, exportações e rótulos do monitoramento usados nelas não mudaram. Testes em tests/pageCleanup.test.js.
- [x] Correções da revisão de código e do QA (2026-11-12): renomear grava sempre (inclusive com formulário incompleto); Enter confirma sem enviar o formulário e não apaga a mensagem de erro; linhas sem plano atualizam o rótulo no mapa; o navegador não corta mais o nome (maxlength removido, a regra recusa com a causa); campo de nome com 16 px no celular; erro de projeto aponta a área pela posição.
- [x] Relatório (2026-11-12): nome de área no bloco de direções sai inteiro (sem corte em 39 caracteres); limite `report.maxDirectionRows` obrigatório em config.json, sem valor padrão no código; resumo "+ N áreas" aponta para o projeto JSON (a frase sobre a mensagem TXT era falsa no modelo padrão). Testes em tests/reports.test.js. Limitação registrada no SPEC: palavra sem espaço mais larga que a coluna não quebra.
- [x] Responsável do rodapé do relatório alinhado à direita, na margem (2026-11-12): `textRight` em src/reportLayout.js; vale para prévia, PNG, DOCX e PDF. Teste em tests/reports.test.js.
- [ ] Nome padrão das áreas importadas do DXF é camada mais número (ex.: "DEMONSTRACAO_A 1", src/dxf.js:47), já existente. Agora o usuário renomeia; decidir se o padrão muda.
- [ ] Decidir se os rótulos da legenda do monitoramento devem ser encurtados ("Não houveram desmontes nesta data / Este ponto não foi monitorado", "Quantos desmontes houveram no mês?"). São os mesmos rótulos do PDF/PNG do Gantt (`monitoring.labels` em config.json), então não foram alterados; a grafia "houveram" também está nesses rótulos.
- [ ] Decidir se a data da imagem de satélite deve voltar na tela (removida do mapa; a atribuição do Esri continua no controle do Leaflet).
- Versões de cache: app.js 1.6.0 e styles.css 1.3.5; project.js, map.js e areaNames.js 1.3.7.

## Superfície georreferenciada e ícones de área — 2026-11-18
- [x] Superfície da mina (TIF de referência) como fundo do esquema de distâncias, em prévia, PNG, DOCX e PDF (SPEC.md, PIPELINE.md, DATA_SCHEMA.md).
- [x] Leitor GeoTIFF próprio (tools/lib/geotiff.mjs, sem dependência nova), validado contra o TIF real: todos os pixels batem com a leitura do PIL.
- [x] Transformação SAD69 para SIRGAS 2000 com o datum do próprio TIF; limites conferidos como retângulo alinhado.
- [x] Testes: tests/superficie.test.js (17) e tests/reports.test.js (ordem de desenho e recorte). `npm test`: 153 de 153.
- [x] Fundo da página branco (`--bg`); o relatório não mudou.
- [x] Ícone SVG da forma de cada área e linha importada, na lista "Áreas de desmonte" (src/areaIcon.js), com tamanho, cores e amostragem em `visual.areaIcon`, validados na inicialização.
- [ ] Confirmar o datum do levantamento: o TIF declara SAD69 com −57,1,−41; o IBGE usa −66,87,4,37,−38,52 (diferença de 3,2 m em X e 0,8 m em Y). Conferir com um elemento conhecido (divisa da DXF sobre a cava) antes de uso operacional.
- [ ] Cobertura: o TIF cobre ~1,3 × 1,9 km em torno da origem. Os pontos de monitoramento do exemplo ficam a 1,4–4,5 km e ficam fora da superfície. Se houver levantamento maior, rodar `npm run build:superficie` com ele.
- [ ] Publicação: o relevo sombreado do TIF (sem cotas absolutas) vai ao Pages junto com o restante, como pedido nesta entrega. Confirmar se o levantamento pode ser público; se não puder, remover `assets/superficie/` e `data/superficie.json` e definir `surface.enabled` como falso.
- [ ] Nodata: 422.767 pixels (17%) do TIF não têm dado; ficam com a cor de `surface.palette.nodata` (fundo do esquema). Confirmar se é a área fora da cava ou falha de exportação.
- [x] Build da superfície: a zona UTM é conferida pela região de validação; PNG e JSON são gravados por arquivo temporário; geometria, datum, paleta e sombreamento divergentes são recusados.
- [x] Esquema com título "ESQUEMA CALCULADO EM PLANTA" (`report.schematicTitle`) e malha de linhas finas brancas transparentes a cada 500 m (`report.schematicGrid`), em prévia, PNG, DOCX e PDF.
- [x] Modelo do WhatsApp com o título "CAMPANHA SISMOGRÁFICA PLANEJADA | DESMONTE {data}" e sem observações; botão "Restaurar modelo padrão" no campo do WhatsApp; modelos padrão anteriores são trocados ao restaurar ou importar (src/whatsappTemplate.js). O relatório não muda.
- [x] Modelo original de 05/09/2026 ("*SISMOGRAFIA | DESMONTE*", "poligonais importadas", com OBSERVAÇÕES) incluído em `report.supersededWhatsappTemplates`. Campanhas salvas com ele passam a usar o padrão atual ao abrir a página; o TXT exportado em 19/11/2026 veio desse modelo.
- Versões de cache: app.js 1.6.8, index.html, styles.css 1.3.8, reports.js 1.2.5, reportLayout.js e reportPdf.js 1.3.10, docx.js 1.2.4, areaIcon.js 1.1.0, superficie.js 1.0.0, whatsappTemplate.js 1.0.0; config.json versão 1.1.12.

## TXT de comunicação — 2026-11-24
- [x] Segundo TXT, sem coordenadas, com saudação pelo horário (bom dia, boa tarde, boa noite) e os locais de monitoramento do cenário selecionado. Regras em SPEC.md, seção "TXT de comunicação".
- [x] Bloco `report.communication` em config.json (fuso, horas das saudações, textos, modelo e nome do arquivo), validado no build e na inicialização; módulo src/communication.js.
- [x] Botão "TXT de comunicação" na seção do relatório e campo de prévia em "Mensagem da campanha". TXT do WhatsApp, relatórios e projeto JSON não mudam.
- [x] Testes em tests/communication.test.js (faixas de horário, fuso, ausência de coordenadas, validação de configuração e do nome do arquivo).
- Versões de cache: app.js 1.7.0 (index.html), communication.js 1.0.0; config.json versão 1.1.15. Revisão independente (2026-11-24): chaves desconhecidas, nome de arquivo e campo vazio passam a ser recusados (tests/communication.test.js).

## Tabelas do relatório com fundo branco — 2026-11-30
- [x] Linhas de corpo das duas tabelas do relatório ("Eixo / Coordenada" e "Ponto de monitoramento / Coordenadas / distância") passam de cinza (`#f3f4f5`, fixo no código) para branco, vindo de `report.tableRowFill` em config.json. Vale para prévia, PNG, DOCX e PDF (src/reportLayout.js). Valor inválido é recusado com a causa.
- [x] Testes em tests/reports.test.js (cor das linhas vem da configuração; cinza antigo não aparece; valor ausente ou inválido recusado).
- Versões de cache: reportLayout.js 1.3.11 (importado por reports.js e reportPdf.js); config.json versão 1.1.16.
- [x] Cenário 2 "Direcionamento": descrição reescrita em linguagem de engenharia, sem "sem previsão física" (src/planner.js). Texto usado na lista de cenários da aplicação; cálculo e demais descrições não mudam.
- Versões de cache: planner.js 1.3.7 (importado por app.js); app.js 1.7.2 (index.html).

## Mapa exportado sem faixa e raio com hífen — 2026-11-30
- [x] Faixa escura da base do mapa exportado (PNG e relatório) removida (src/map.js). A legenda sobe para a margem inferior.
- [x] Crédito do satélite continua exigido pelo Esri: texto pequeno com contorno no canto inferior direito do PNG e linha pequena sob o mapa do relatório (só com imagem de satélite).
- [x] Linha do sistema de coordenadas no relatório: "SIRGAS 2000 / UTM 24S - Raio envolvente: ..." com hífen no lugar do ponto central (src/reportLayout.js).
- [x] Testes em tests/reports.test.js (hífen e crédito no relatório) e tests/pageCleanup.test.js (faixa removida, crédito com contorno). `npm test`: 200 de 200.
- [x] Conferido no navegador: PNG e PDF gerados pela aplicação local.
- Versões de cache: map.js 1.3.9 (importado por app.js); reportLayout.js 1.3.13 (importado por reports.js e reportPdf.js); app.js 1.7.3 (index.html).

## Fonte do relatório em Roboto Light — 2026-12-01
- [x] Relatório (prévia, PNG, DOCX e PDF) em Roboto Light: config.json `report.fontFamily` e `pdfFontFamily` "Roboto Light", `fontWeight` 300, `fontFile` assets/fonts/Roboto-Light.ttf. Monitoramento (Gantt e relatório de apresentação) não mudou.
- [x] Fonte: instância estática wght 300 gerada a partir da Roboto variável oficial (google/fonts, OFL), com fontTools só para essa geração; fontTools não é dependência do projeto. Licença em assets/fonts/OFL-Roboto.txt.
- [x] PDF embute a TTF (CID TrueType, Identity-H, ToUnicode), verificado com pdffonts e renderização. Texto deixou de ser literal no PDF; o teste passou a checar /FontFile2, /ToUnicode e que nenhum texto usa a F1 (Helvetica).
- [x] Métricas de posição (ascensor e distância topo-meio) saíram do código e vão para config.json `report.fontMetrics`; `layoutReport` e `buildReportPdf` recusam a ausência com a causa. `tools/build.mjs` valida a fonte e o arquivo.
- [x] Prévia/PNG/DOCX: `ensureReportFont` carrega a face antes de desenhar e recusa o relatório se ela não carregar (sem fallback para outra fonte).
- [ ] Não verificado visualmente nesta sessão: prévia e PNG no canvas (a extensão do navegador desconectou e a captura headless não tinha campanha calculada). A face foi confirmada carregada (`document.fonts.check`) antes da desconexão.
- Versões de cache: reports.js 1.2.6 (importado por app.js e docx.js); reportLayout.js 1.3.14; reportPdf.js 1.3.11; styles.css 1.3.9; app.js 1.7.4 (index.html).

## Malha do esquema discreta no PDF — 2026-12-01
- [x] A malha do esquema (`report.schematicGrid`, branca com opacidade 0,14) saía sólida no PDF: `reportPdf.js` aplicava a opacidade só ao preenchimento (`/ca`), e as linhas são traços. Agora a opacidade vai para o traço (`stroke-opacity`, `/CA`) e volta a 1 depois da malha. Prévia e PNG (canvas) já estavam corretos e não mudam.
- [x] Teste em tests/reports.test.js: o PDF tem `/CA` com a opacidade configurada e volta a 1. `npm test`: 202 de 202.
- [x] Conferido no PDF gerado pela aplicação local: antes `/ca 0.14`, depois `/CA 0.14`.
- Versões de cache: reportPdf.js 1.3.12 (importado por reports.js); reports.js 1.2.7 (importado por app.js e docx.js); docx.js 1.2.5 (importado por app.js); app.js 1.7.5 (index.html).

## Carregamento bloqueante e interface neutra — 2026-12-01
- [x] Overlay "Preparando a campanha" visível desde o HTML e fixo sobre a página até as etapas terminarem (src/startup.js: configuração, campanha, mapa, satélite, imagens e fontes, monitoramento, cenários). Antes ele existia mas nunca era exibido. Falha em uma etapa mantém o overlay com a mensagem de erro, sem esconder a falha.
- [x] Satélite: `map.basemapReady` espera as tiles por `config.map.fetchTimeoutMs`; se o prazo acabar, registra no log e avisa, sem travar a tela. Monitoramento também tem prazo.
- [x] Fundo verde-acinzentado do mapa e da prévia virou branco/cinza neutro (styles.css).
- [x] Testes em tests/startup.test.js (ordem das etapas, falha interrompe, prazo). `npm test`: 205 de 205.
- Versões de cache: app.js 1.7.6 (index.html); map.js 1.3.10 (importado por app.js); styles.css 1.3.13; startup.js 1.0.0 (importado por app.js).
- [x] Barra de carregamento do overlay: trilha de 6 px visível e varredura contínua. A regra global de movimento reduzido zerava a animação (e a barra ficava quase invisível em sistemas com efeitos desativados); a barra do carregamento agora anima mesmo com essa preferência, por ser o único indicador de progresso. Versão: styles.css 1.3.16.

## Tabela de distâncias por ponto de monitoramento — 2026-12-04
- [x] Bloco `distanceTable` em config.json (textos, caption, texto de erro, cabeçalhos, rótulo do zero, casas decimais e limite, locale, layout, fontes, pesos, contornos e cores), validado em tools/build.mjs e na inicialização (app.js) por src/distanceTableConfig.js. Chave ausente, desconhecida ou inválida recusa com a causa.
- [x] Módulo src/distanceTable.js monta e renderiza a tabela a partir do plano; a seleção de pontos é o mesmo filtro do cálculo (`buildCampaignPlan`, src/planner.js).
- [x] Métrica: distância planimétrica da borda da área até o ponto; "Menor distância" = edgeDistance; "Origem da campanha" = distância à origem, sempre número (zero não vira "dentro"); 1 casa decimal em pt-BR; zero exato mostra "dentro" nas colunas de área e na menor distância.
- [x] Seção entre "Cenários" e "Relatório de monitoramento proposto"; aparece a cada cálculo com área importada e some sem áreas. Log de uma linha por renderização (src/logger.js).
- [x] Revisão: renomear área atualiza a tabela. A renomeação chama distanceUI, e o nome vem de state.polygons pelo id (a cópia do plano podia ficar com o nome antigo quando o cálculo não roda). Verificado no navegador local: o cabeçalho passou a mostrar o novo nome. Regressão em tests/distanceTable.test.js.
- [x] Revisão: distanceUI isolada em try/catch; erro vai para o log (error) e para a seção, sem afetar cenários, mapa ou exportações.
- [x] Revisão: layout fixo com larguras em `distanceTable.layout.widths`; cabeçalhos quebram linhas. Medido no navegador local com o exemplo e uma área renomeada com nome longo: a 1024 px a tabela ocupa 666 px do painel de 668 px, sem rolagem; a 375 px rola só dentro da seção, sem rolagem da página, com separador na primeira coluna fixa (`colors.pointEdge`).
- [x] Revisão: CSS da seção sem valor visual literal. Larguras, fontes, pesos, espaçamentos, contornos e cores vêm de config.json e viram variáveis `--dist-*` na montagem (distanceSetup).
- [x] Revisão: `<caption>` (texto de config) e aria-describedby ligado à nota. Escape único em src/html.js, usado pela tabela e pelo app.js.
- [x] Revisão: origem da campanha sempre numérica (M1); `maxDecimals` em config.json (4) limita `decimals`, com recusa da causa quando inválido.
- [x] Testes: pontos desabilitados pelo caminho real (buildCampaignPlan), NaN e negativos, escape de nome de comunidade, renomeação, caption e aria, validação de maxDecimals e de layout (tests/distanceTable.test.js e tests/distanceTableConfig.test.js).
- [ ] Verificação visual do rótulo "dentro" pendente: o exemplo demonstrativo não tem ponto dentro de área, então o rótulo não foi visto na tela. A regra está coberta pelo teste unitário "ponto dentro de uma área mostra o rótulo de zero".
- [ ] Fora do escopo desta entrega: map.js, monitoringView.js e monitoringController.js ainda têm cópias locais de escapeHtml; podem usar src/html.js em outra entrega.
- Pergunta do validador (Pau-Ferro desmarcada após "Limpar campanha" e recarregar): comportamento pré-existente, não relacionado à tabela. A habilitação das comunidades fica em state.communities e é salva no localStorage. "Limpar campanha" e "Carregar exemplo" não alteram as comunidades; o HEAD tem o mesmo comportamento. Não alterado.
- Versões de cache: app.js 1.7.9 e styles.css 1.3.19 (index.html); distanceTable.js 1.1.0, distanceTableConfig.js 1.0.0, html.js 1.0.0 e planner.js 1.3.8 (imports de app.js); config.json versão 1.1.17.

## Pacote completo — 2026-12-29
- [x] Botão "Baixar pacote completo" com todos os arquivos do cenário e o projeto JSON.
- [x] Bloco `report.package` em config.json (versão 1.1.18); testes em tests/campaignPackage.test.js.
- Versões de cache: app.js 1.8.0, reports.js 1.2.8, docx.js 1.2.6, campaignPackage.js 1.0.0.
