# Preparação para o sistema de KEY (não implementado)

Nesta versão **nenhuma função é bloqueada** e **não existe tela de ativação**. Só a estrutura está pronta.

## Onde cada responsabilidade fica (`js/access/`)

| Arquivo | Responsabilidade |
|---|---|
| `state.js` | Estado de ativação guardado no aparelho (`access.state`): só o que o servidor respondeu. |
| `validity.js` | Controle de validade: tempo restante e formatação (funções puras). |
| `client.js` | Comunicação com o servidor. Único lugar com `fetch`. Hoje responde `not_configured`. |
| `guard.js` | Decisão "pode usar?". `ENFORCE = false` → sempre libera. |
| `messages.js` | Textos de chave válida, inválida, expirada, revogada, offline etc. |

## O que falta (próximas etapas)

1. **Servidor/gerador de KEYs** (site separado): gera KEYs com duração em dias, lista ativas/expiradas, revoga, painel protegido. A KEY e a validade ficam **só no servidor**.
2. **Tela de ativação no app**: campo, botão Ativar, status, tempo restante (`validity.format`), consulta de validade.
3. Em `client.js`: `JS.access.config.endpoint = 'https://…'` e liberar o domínio em `connect-src` (CSP do `index.html`).
4. Em `guard.js`: ligar `ENFORCE` e decidir quais funções exigem KEY.

## Contrato sugerido do servidor

- `POST /v1/activate` `{ key, app, ver }` → `200 { status: 'valid'|'expired'|'revoked', expiresAt: <ms epoch>, token: <opaco assinado>, keyHint: 'ab12' }`; KEY desconhecida → `404 { code: 'invalid' }`.
- `POST /v1/check` `{ token, app, ver }` → mesmo formato.
- Sempre HTTPS, sem cookies (`credentials: 'omit'`), sem dados pessoais.

## Regras de segurança

- Não existe KEY fixa no código e o app não valida KEY sozinho: validação no navegador pode ser burlada.
- `state.setFromServer` só deve receber resposta do servidor, nunca texto digitado.
- O app não guarda a KEY completa, apenas `keyHint` (últimos caracteres) e o `token` devolvido.
