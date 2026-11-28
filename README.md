# Descrição

Implementação do challenge KURIO NFT Marketplace, seguindo a proposta visual fornecida e cobrindo os principais fluxos de catálogo, autenticação, carrinho, checkout e atualização em tempo real, com versões desktop e mobile.

## Para começar

Você vai precisar de Node.js 20.19 ou mais recente e npm. Depois de clonar o repositório, abra a pasta do projeto e rode:

```powershell
npm.cmd install
Copy-Item .env.example .env
npx.cmd playwright install chromium
npm.cmd run dev
```

O Vite vai mostrar o endereço local no terminal — normalmente `http://localhost:5173`.

O MSW já vem habilitado para a experiência demonstrativa. Não é necessário configurar uma API externa para navegar pelo marketplace.

## Variáveis de ambiente

As opções disponíveis estão documentadas em [`.env.example`](./.env.example):

| Variável | Padrão | Finalidade |
|---|---|---|
| `VITE_ENABLE_MOCKS` | `true` | Habilita a API simulada pelo MSW. |
| `VITE_SOCKET_URL` | Não definida | URL de um servidor Socket.IO real; só é usada com os mocks desabilitados. |

Para a demonstração local, mantenha `VITE_ENABLE_MOCKS=true`. Não coloque segredos em variáveis `VITE_*`, pois elas ficam acessíveis no bundle do navegador.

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
npm.cmd run test:visual # executa a regressão visual
```

Para abrir a interface interativa do Playwright:

```powershell
npm.cmd run test:e2e:ui
```

Para atualizar os snapshots visuais, revise primeiro as diferenças e só então execute:

```powershell
npm.cmd run test:visual:update
```

As instruções completas estão em [docs/regressao-visual.md](./docs/regressao-visual.md).

## Auditoria Lighthouse

Com a aplicação publicada ou disponível em uma URL acessível, execute:

```powershell
node scripts/lighthouse.mjs https://frontend-challenge-silk-eight.vercel.app
```

O script executa três medições por página nos perfis mobile e desktop, salva relatórios HTML/JSON em `docs/lighthouse/` e atualiza `docs/lighthouse/RESUMO.md`. Requer Chrome instalado. As medições registradas e suas observações ficam nessa pasta.

## Como o projeto está organizado

O código fica em `src/`. As telas e regras do marketplace estão em `src/features/marketplace`; autenticação e perfil ficam em `src/features/auth`; favoritos e recursos da conta ficam em `src/features/account`. Componentes compartilhados e a configuração das rotas ficam em suas respectivas pastas dentro de `src/`.

Os testes de ponta a ponta estão em `e2e/`. A regressão visual compara as sete rotas principais em três tamanhos de tela. A arquitetura, os contratos simulados e as principais decisões técnicas estão explicados em [ARCHITECTURE.md](./ARCHITECTURE.md).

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

A aplicação está publicada em: https://frontend-challenge-silk-eight.vercel.app/
