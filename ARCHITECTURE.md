# Como a Kurio funciona

A Kurio é uma aplicação de marketplace feita com React e TypeScript. Este documento explica, de forma prática, como as principais partes do projeto se conectam e onde encontrar cada uma delas.

> **Sobre a demonstração:** a aplicação usa dados e serviços simulados no navegador. Não há transações reais, cobrança, conexão com carteiras ou backend de produção.

## Como os dados chegam à interface

As páginas consultam os dados por meio de hooks. O TanStack Query gerencia essas consultas e atualizações; quando uma chamada precisa acessar a API, os serviços usam Axios. Durante a demonstração, o MSW intercepta essas chamadas e devolve as respostas simuladas.

```text
Página React
    ↓
Hook e TanStack Query
    ↓
Serviço HTTP com Axios
    ↓
MSW (modo de demonstração)
    ↓
Dados simulados
```

O TanStack Router cuida da navegação. Já o TanStack Query mantém os dados consultados em cache e ajuda a atualizar as telas depois de ações como adicionar um item ao carrinho ou salvar um favorito.

## Onde encontrar o código

| Pasta | O que você encontra |
|---|---|
| `src/app` | Inicialização da aplicação, rotas e providers. |
| `src/features/marketplace` | Catálogo, páginas dos NFTs, carrinho, checkout e pedidos. |
| `src/features/auth` | Login, cadastro, sessão e perfil. |
| `src/features/account` | Favoritos e recursos da conta, como carteiras. |
| `src/services/api` | Cliente Axios e serviços de comunicação com a API. |
| `src/services/realtime` | Integração com Socket.IO e tratamento de eventos. |
| `src/mocks` | Handlers e dados usados pelo MSW na demonstração. |
| `src/components/ui` | Componentes de interface reutilizados nas telas. |
| `e2e` | Testes de ponta a ponta com Playwright. |

## Páginas principais

| Caminho | Conteúdo | Acesso |
|---|---|---|
| `/` | Catálogo e busca de NFTs. | Público |
| `/nft/$slug` | Detalhes de um NFT. | Público |
| `/carrinho` | Itens escolhidos. | Público |
| `/pagamento` | Checkout demonstrativo. | Com sessão |
| `/perfil` | Dados e configurações da conta. | Com sessão |
| `/favoritos` | NFTs salvos. | Com sessão |
| `/pedidos` | Histórico de pedidos. | Com sessão |
| `/pedidos/$orderId` | Detalhes e recibo de um pedido. | Com sessão |

Login e cadastro aparecem em diálogos dentro da aplicação.

## Estado, carrinho e valores

Os dados simulados são mantidos no navegador para que a demonstração continue após atualizar a página. Por isso, eles não são compartilhados entre dispositivos ou navegadores.

O carrinho pode ser usado antes do login. Quando a pessoa entra na conta, os itens do visitante são considerados na composição do carrinho autenticado. Favoritos, perfil, carteiras, sessão e pedidos também fazem parte dos dados simulados da conta.

Os valores em ETH são recebidos como strings decimais. O projeto usa `decimal.js` nos cálculos de subtotal, desconto, taxas e total, evitando imprecisões comuns em operações com números de ponto flutuante.

Em algumas ações, como alterações no carrinho e nos favoritos, a interface é atualizada antes da resposta final para dar mais agilidade. Se a operação falhar, o estado anterior é recuperado.

## Atualizações em tempo real

A aplicação usa Socket.IO para receber atualizações simuladas durante a demonstração. O MSW e a integração de mock permitem exercitar eventos de NFTs e pedidos sem depender de um servidor externo.

Quando o preço ou a disponibilidade de um NFT muda, as telas relacionadas são atualizadas. Eventos de pedido também atualizam as informações exibidas no histórico e nos detalhes do pedido.

O cliente desconsidera eventos repetidos ou mais antigos e, ao restabelecer a conexão, atualiza os dados relevantes. Esse fluxo demonstra o comportamento esperado no frontend; não substitui uma infraestrutura de tempo real em produção.

## Criação e recuperação de pedidos

A criação de pedidos usa uma chave de idempotência. Assim, se a mesma tentativa for enviada novamente após uma falha de comunicação, a simulação consegue recuperar o pedido já criado em vez de gerar uma compra duplicada. Se a mesma chave for usada com dados diferentes, a API simulada responde com conflito.

Antes de registrar o pedido, a simulação confere preço, disponibilidade, cupom e totais. Também há cenários de falha que ajudam a testar a recuperação do checkout.

## Limites da versão demonstrativa

A Kurio demonstra os fluxos de um marketplace no frontend. Login, dados de conta, API, eventos, carteiras e pagamento são simulados. Nenhuma compra ou transação blockchain é realizada.

Como os dados e handlers dessa demonstração ficam no navegador, eles podem ser inspecionados ou alterados por quem usa a aplicação. Isso é adequado ao objetivo de um desafio frontend, mas **não representa uma implementação de segurança para produção**.

Em um produto real, autenticação, autorização, dados de usuários, pedidos e pagamentos precisariam ser validados e processados por serviços no servidor. Chaves privadas, tokens secretos e credenciais nunca devem ser incluídos no código enviado ao navegador.

## Build e publicação

O Vite gera os arquivos de produção na pasta `dist/`. A configuração de hospedagem da Vercel permite que as rotas da aplicação sejam abertas diretamente ou atualizadas pelo navegador sem perder a navegação da SPA.

O MSW fica habilitado por padrão na demonstração usando `VITE_ENABLE_MOCKS=true`. A variável `VITE_SOCKET_URL` é destinada a uma conexão com servidor Socket.IO externo quando os mocks estão desabilitados. As opções estão listadas em [`.env.example`](./.env.example).
