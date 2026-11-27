# Por dentro da Kurio

Este documento apresenta como as partes principais da aplicação conversam entre si. A Kurio é uma SPA feita com React e TypeScript; durante a demonstração, o próprio navegador hospeda os mocks que respondem às chamadas da interface.

## Caminho de uma requisição

As páginas usam hooks para consultar ou alterar dados. Esses hooks chamam os serviços HTTP, que usam Axios. No modo de demonstração, o MSW intercepta as requisições e responde com fixtures e dados guardados no `localStorage`.

```text
Página React
    ↓
Hook (TanStack Query)
    ↓
Serviço HTTP (Axios)
    ↓
MSW — resposta simulada
    ↓
Fixtures e localStorage
```

O TanStack Router cuida da navegação entre páginas. O TanStack Query mantém o cache das consultas e ajuda a atualizar a interface depois de uma alteração. O `RealtimeProvider` recebe os eventos simulados por Socket.IO e invalida as consultas que precisam buscar os dados novamente.

## Onde encontrar cada parte

| Pasta | Responsabilidade |
|---|---|
| `src/app` | Configuração da aplicação, rotas e componentes de infraestrutura. |
| `src/features/marketplace` | Catálogo, detalhes dos NFTs, carrinho, checkout e pedidos. |
| `src/features/auth` | Sessão demonstrativa, login e perfil. |
| `src/features/account` | Favoritos, carteiras e dados da conta. |
| `src/services/api` | Cliente Axios e comunicação HTTP. |
| `src/services/realtime` | Conexão Socket.IO e tratamento de eventos. |
| `src/mocks` | Handlers do MSW e dados usados nas simulações. |
| `src/components/ui` | Componentes de interface compartilhados. |
| `e2e` | Testes de ponta a ponta com Playwright. |

## Páginas e acesso

| Caminho | O que mostra | Acesso |
|---|---|---|
| `/` | Catálogo e busca de NFTs. | Público |
| `/nft/$slug` | Detalhes de um NFT. | Público |
| `/carrinho` | Itens escolhidos. | Público |
| `/pagamento` | Checkout demonstrativo. | Requer sessão |
| `/perfil` | Dados e configurações da conta. | Requer sessão |
| `/favoritos` | NFTs salvos. | Requer sessão |
| `/pedidos` | Histórico de compras demonstrativas. | Requer sessão |
| `/pedidos/$orderId` | Recibo de um pedido. | Requer sessão |

O login e o cadastro são apresentados em diálogos, não em páginas com endereço próprio.

## Dados e estado local

No modo de demonstração, o MSW intercepta as chamadas para `/api`. As respostas usam dados iniciais (fixtures) e informações persistidas no `localStorage`. Isso mantém a experiência entre atualizações da página, mas os dados pertencem ao navegador em que foram criados.

O carrinho de visitante usa a chave `kurio-cart`. Depois do login, os itens podem ser combinados com o carrinho da conta. Favoritos, perfil, carteiras, sessão e pedidos também são separados por conta no armazenamento simulado.

Os preços em ETH são tratados como strings decimais nas respostas. Para calcular subtotal, desconto, taxas e total, o projeto usa `decimal.js`, evitando depender de arredondamentos comuns de ponto flutuante.

As alterações no carrinho e nos favoritos atualizam a interface de forma otimista. Se a chamada falhar, o estado anterior é restaurado.

## Atualizações em tempo real

O `RealtimeProvider` conecta o cliente Socket.IO ao transporte interceptado pelo MSW. Os endpoints abaixo existem para disparar eventos durante a demonstração:

- `POST /__mock/realtime/nft` publica uma atualização `nft.updated`.
- `POST /__mock/realtime/order` publica uma atualização `order.updated`.

O cliente ignora versões repetidas ou antigas. Quando um NFT muda, as consultas relacionadas ao catálogo, ao detalhe e ao carrinho são atualizadas. Eventos de pedido são filtrados pela conta correspondente e atualizam o histórico e a consulta do pedido.

Ao reconectar, a aplicação invalida consultas relevantes para buscar novamente o estado atual. Esse mecanismo é útil para testar a interface, mas não equivale a uma infraestrutura Socket.IO distribuída em produção.

## Carrinho e criação de pedidos

A criação de pedido usa o cabeçalho `Idempotency-Key`. O mock guarda uma impressão digital do conteúdo enviado e o resultado criado. Se a mesma chave chegar novamente com os mesmos dados, ele devolve o pedido já existente; se a chave for reutilizada com outro conteúdo, responde com conflito.

Antes de criar o pedido, o handler simula a conferência de preço, disponibilidade, cupom e totais. O cenário `timeout-after-order` salva o pedido e simula uma falha na resposta, permitindo testar uma nova tentativa sem duplicar a compra.

## O que é — e o que não é — real

A aplicação foi pensada para demonstrar uma experiência de marketplace no frontend. Não existe cobrança real, transação blockchain ou conexão efetiva com uma carteira. O pagamento, a autenticação, a API e o transporte de eventos são simulados.

As senhas criadas no fluxo demonstrativo são transformadas com PBKDF2-SHA-256 e salt aleatório, mas os handlers e os dados continuam no navegador. O `localStorage` pode ser lido e alterado pelo próprio usuário; portanto, isso não oferece segurança de produção.

Uma versão real precisaria mover autenticação, autorização, pedidos, pagamentos e persistência para serviços no servidor. Segredos e credenciais privadas nunca devem ser colocados em variáveis `VITE_*`, pois elas são incorporadas ao código entregue ao navegador.

## Build e hospedagem

O Vite gera a versão de produção na pasta `dist/`. O arquivo `vercel.json` encaminha as rotas da SPA para `index.html`, para que o acesso direto e o refresh funcionem na hospedagem.

O MSW é habilitado por `VITE_ENABLE_MOCKS=true`. A variável `VITE_SOCKET_URL` só é usada quando os mocks estão desligados e existe um servidor Socket.IO real configurado. O arquivo `.env.example` mostra as opções disponíveis para o ambiente local.
