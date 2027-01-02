# Sistema de KEY — como o app se liga ao KEY Manager

O app (`jhonata-sensi`) e o servidor (`jhonata-sensi-key-manager`) são **dois projetos independentes**. O app não tem senha de administrador, regra de validação, nem KEY fixa: ele só pergunta ao servidor e mostra a resposta.

## Ligar o app ao servidor
1. Hospede o KEY Manager (veja o README do repositório dele) e anote o endereço, ex.: `https://meu-servidor.onrender.com`.
2. No servidor, defina `APP_ORIGINS` com a origem do app, ex.: `https://jhonata787.github.io`.
3. No app: **Minha KEY → Servidor de KEYs**, informe `https://meu-servidor.onrender.com/api/app`, toque em **Salvar** e **Testar conexão**.
   - Para todos os usuários já virem configurados, coloque o mesmo endereço em `JS.access.DEFAULT_ENDPOINT` (`js/access/client.js`) e publique o app. Endereço de servidor não é segredo.
4. A partir daí o app passa a exigir KEY válida. **Sem endereço configurado nenhuma função é bloqueada.**

## Arquivos do app
| Arquivo | Papel |
|---|---|
| `js/access/client.js` | única comunicação com o servidor (conta, status, ativar, recuperar, progresso) |
| `js/access/state.js` | último status devolvido pelo servidor, conta (ID + segredo do aparelho) e endereço |
| `js/access/guard.js` | decide se uma rota abre; rotas abertas sem KEY: ativar, minha-key, backup, config, sobre, privacidade, ajuda, instalar |
| `js/access/messages.js` | textos de ativação |
| `js/tools/access-ui.js` | telas "Ative seu acesso" e "Minha KEY" e consulta em segundo plano |

## API usada (`/api/app`)
Autenticação do aparelho: `Authorization: Bearer <ID da conta>.<segredo>` (o servidor guarda só o hash do segredo).

| Rota | Uso |
|---|---|
| `POST /register` | cria a conta; devolve ID, segredo e código de recuperação (mostrado uma vez) |
| `POST /recover` | `{accountId, recovery}` → novo segredo para o aparelho novo e novo código |
| `POST /status` | status do acesso: `none/active/expired/revoked`, plano, dias restantes, validade, histórico, hora do servidor |
| `POST /activate` | `{key}` → `activated/renewed/already_active/invalid/used/expired/revoked` |
| `POST /recovery` | gera novo código de recuperação (invalida o anterior) |
| `PUT/GET /data` | salva/restaura o progresso (backup do app) na conta |

## Comportamento
- **Atualizar o app não apaga nada.** Ao abrir, o app consulta o servidor; só pede KEY se o servidor disser que não há acesso válido.
- **Sem internet:** vale o último status conhecido; um acesso com data vencida bloqueia sozinho.
- **Com internet:** a hora usada é a do servidor.
- **Progresso:** salvo na conta ao abrir/sair do app e em *Salvar progresso agora*; restaurado ao recuperar a conta (mescla, não apaga o que já existe).
- "Apagar todos os dados" mantém a conta de KEY e o endereço do servidor.

## Limite honesto
Um app web estático roda no aparelho do usuário: quem sabe mexer no navegador consegue alterar o código do app. O controle real está no servidor (KEY, validade, revogação, renovação). Uma função só fica 100% protegida se o conteúdo dela também for servido pelo servidor.

## VIP
`access.tier` (`normal` | `vip`) vem do servidor. O app mostra o selo e a Central VIP; `POST /vip/sensi` só responde para KEY VIP ativa (403 `not_vip`). Publique o servidor **antes** do app. Teste: `node tests/e2e-vip.js`.
