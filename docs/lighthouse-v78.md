# O que mudou na V78

A V78 reúne ajustes identificados na auditoria Lighthouse do site publicado.

## Imagens e carregamento
- As cinco imagens PNG do catálogo foram convertidas para WebP, mantendo transparência.
- A imagem principal da Home e a imagem principal do detalhe recebem prioridade alta de carregamento.
- Imagens secundárias usam carregamento tardio e decodificação assíncrona.

## Acessibilidade
- Os indicadores do carrossel e das recomendações ganharam áreas clicáveis de 28 × 28 px, sem aumentar o ponto visual.
- Os links de compartilhamento ganharam áreas clicáveis maiores.
- A classificação por estrelas passou a expor um papel acessível válido.
- O cabeçalho de ações do carrinho deixou de usar `aria-label` em um `span` sem papel.
- Os links dos cards deixam o conteúdo visível compor o nome acessível.
- O título da oferta em destaque passou para o nível de heading adequado.
- Pequenos ajustes de contraste e legibilidade foram aplicados.

## SEO e fontes
- Foi adicionado `public/robots.txt`.
- O título e a descrição da página foram atualizados.
- Foram adicionados metadados Open Graph e conexões antecipadas para o Google Fonts.
- A importação de fonte saiu do CSS e foi declarada no HTML.

## O que ainda precisa de validação
- Rodar `npm.cmd run typecheck`, `npm.cmd run lint`, `npm.cmd run build`.
- Rodar `npm.cmd run test:e2e` e `npm.cmd run test:visual`.
- Publicar a V78 e repetir as medições Lighthouse nas mesmas condições.
- O WebSocket continua dependendo de um servidor Socket.IO real; a configuração atual da Vercel publica o frontend e os mocks, não um servidor persistente de realtime.
- O `401` da sessão de visitante deve ser avaliado como comportamento esperado da API de autenticação, não como prova isolada de falha visual.

As referências visuais anteriores foram mantidas. Como houve alterações de acessibilidade e carregamento, os testes visuais podem apontar diferenças pequenas; só atualize snapshots depois de revisar as imagens.


## Ajustes de estabilidade dos testes (V79)

- O sinal `data-kurio-ready` agora é definido após a montagem do React, depois da inicialização do MSW.
- Os testes de teclado e de consulta direta à API aguardam esse sinal antes de interagir.
- O link do card NFT recuperou seu nome acessível explícito (`Ver detalhes de ...`).
- A imagem principal aceita prioridade de carregamento (`fetchPriority="high"`); imagens secundárias usam lazy loading.
