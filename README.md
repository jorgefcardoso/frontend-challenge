# Kurio — um marketplace de NFTs

A Kurio é uma vitrine de NFTs criada como projeto de frontend para o desafio da Jungle Gaming. A ideia é explorar a experiência de um marketplace: descobrir coleções, abrir os detalhes de uma peça, montar um carrinho e acompanhar uma compra demonstrativa.

O projeto roda localmente e usa dados simulados. Você pode navegar, criar uma conta de demonstração, favoritar NFTs e testar o checkout, mas nenhuma compra é cobrada e nenhuma transação acontece em uma blockchain.

## Para começar

Você vai precisar de Node.js 20.19 ou mais recente e npm. Depois de clonar o repositório, abra a pasta do projeto e rode:

```powershell
npm.cmd install
Copy-Item .env.example .env
npx.cmd playwright install chromium
npm.cmd run dev
```

O Vite vai mostrar o endereço local no terminal — normalmente `http://localhost:5173`.

O MSW já vem habilitado para a experiência demonstrativa. Por isso, não é necessário configurar uma API externa para navegar pelo marketplace.

## O que dá para fazer

- Explorar o catálogo, pesquisar NFTs, filtrar por coleção e faixa de preço e mudar a ordenação.
- Abrir uma página própria para cada NFT disponível no catálogo.
- Adicionar peças ao carrinho, ajustar quantidades e experimentar cupons.
- Percorrer o checkout e gerar um pedido fictício.
- Criar uma conta, entrar e sair, editar o perfil e a foto, trocar a senha e gerenciar carteiras de demonstração.
- Salvar favoritos e consultar pedidos anteriores.
- Ver o catálogo e os pedidos reagirem a atualizações simuladas em tempo real.

## Conta para experimentar

Na tela de login, use:

- **E-mail:** `demo@kurio.com`
- **Senha:** `Kurio123!`

Também é possível criar outra conta pelo próprio fluxo de cadastro. Os dados ficam no armazenamento local do navegador para que a demonstração continue depois de atualizar a página.

> Essas contas existem apenas para testar a interface. A autenticação é simulada no navegador e não deve ser usada como modelo de segurança para um produto real.

## Trabalhando no projeto

Os comandos mais usados durante o desenvolvimento são:

```powershell
npm.cmd run dev        # inicia a aplicação
npm.cmd run typecheck  # verifica os tipos TypeScript
npm.cmd run lint       # executa o ESLint
npm.cmd run build      # gera a versão de produção em dist/
npm.cmd run preview    # abre localmente o build gerado
npm.cmd run test:e2e   # executa os testes Playwright
```

Para abrir a interface interativa do Playwright:

```powershell
npm.cmd run test:e2e:ui
```

## Como o projeto está organizado

O código fica em `src/`. As telas e regras do marketplace estão em `src/features/marketplace`; autenticação e perfil ficam em `src/features/auth`; favoritos e recursos da conta ficam em `src/features/account`. Componentes compartilhados e a configuração das rotas ficam em suas respectivas pastas dentro de `src/`.

Os testes de ponta a ponta estão em `e2e/`. A regressão visual compara as sete rotas principais em três tamanhos de tela; veja como criar e atualizar as referências em [docs/regressao-visual.md](./docs/regressao-visual.md). A arquitetura e as principais decisões técnicas estão explicadas em [ARCHITECTURE.md](./ARCHITECTURE.md).

## Sobre os dados simulados

O MSW intercepta as chamadas da aplicação e responde como uma API de demonstração. Isso permite testar catálogo, conta, carrinho, cupons, pedidos e alguns eventos em tempo real sem depender de um servidor externo.

Alguns cenários podem ser ativados pelo console do navegador usando a chave `kurio-mock-scenario` no `localStorage`:

| Valor | O que acontece |
|---|---|
| `slow` | O catálogo responde com atraso. |
| `unavailable` | O catálogo retorna erro 503. |
| `sold-out` | Um NFT aparece como indisponível na página de detalhes. |
| `payment-failed` | O pagamento demonstrativo é recusado. |
| `timeout-after-order` | O pedido é salvo, mas a resposta simula um timeout para permitir testar uma nova tentativa. |

Para voltar ao comportamento normal, execute no console:

```js
localStorage.removeItem('kurio-mock-scenario');
```

A aplicação também oferece endpoints de mock para publicar atualizações de NFTs e pedidos. Os detalhes estão em [ARCHITECTURE.md](./ARCHITECTURE.md).

## Publicação

O projeto inclui `vercel.json` para que a Vercel encaminhe as rotas da aplicação para o `index.html`. Assim, páginas como `/nft/emerald-ape-042` podem ser abertas diretamente ou atualizadas no navegador.

Para publicar a demonstração, configure `VITE_ENABLE_MOCKS=true` nas variáveis de ambiente do projeto na Vercel. O deploy precisa ser feito em uma conta com acesso ao projeto.

Não envie seu `.env` para o Git nem inclua esse arquivo em pacotes compartilhados. O `.env.example` contém apenas as opções que podem ser usadas como ponto de partida. Lembre também que variáveis com prefixo `VITE_` ficam visíveis no navegador — nunca coloque segredos nelas.
