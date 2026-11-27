# Regressão visual

O Playwright compara capturas de tela das sete rotas principais em três larguras: 390, 768 e 1440 px. As referências ficam na pasta `e2e/visual-regression.spec.ts-snapshots` e devem ser versionadas junto com o código.

## Criar as referências pela primeira vez

As capturas devem ser geradas no mesmo sistema operacional e com a mesma versão do navegador usada nas próximas execuções. Isso evita diferenças artificiais de renderização entre Windows, Linux e macOS.

No Windows, dentro da pasta do projeto:

```powershell
npm.cmd install
npx.cmd playwright install chromium
npm.cmd run test:visual:update
```

O comando cria 21 imagens de referência: sete rotas em três larguras.

## Verificar alterações futuras

```powershell
npm.cmd run test:visual
```

Se uma comparação falhar, confira o relatório e as imagens `actual` e `diff` em `test-results`. Não atualize as referências automaticamente para esconder uma diferença. Primeiro confirme se a mudança visual é intencional; só então execute `npm.cmd run test:visual:update` e revise as imagens geradas antes de versioná-las.

A tolerância atual é de até 1% de diferença de pixels por captura. As animações CSS e o cursor de texto são desativados durante a captura para reduzir variações irrelevantes.
