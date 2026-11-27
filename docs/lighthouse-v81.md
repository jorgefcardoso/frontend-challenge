# V81 — recuperação de fidelidade visual

## Alterações

- Restaurado o carregamento da Roboto Mono pelo `@import` original de `src/styles/globals.css`, igual ao mecanismo utilizado na V77.
- Removidos os links duplicados de Google Fonts do `index.html`.
- Regeneradas as cinco imagens WebP a partir dos PNGs originais da V77 com codificação WebP lossless. As dimensões e os pixels RGBA são preservados na decodificação.
- Mantidos os testes, as correções funcionais, a configuração de screenshots e os snapshots existentes da V80/V77. Nenhum snapshot foi atualizado.

## Validação

Esta entrega foi verificada estruturalmente e as cinco imagens WebP foram decodificadas e comparadas pixel a pixel com os PNGs originais. Os testes Playwright, typecheck, lint e build precisam ser executados no ambiente Windows do projeto.
