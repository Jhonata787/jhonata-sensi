# Backend do JHÔNATA AI

Worker `jhonata-sensi-ia`: já publicado em https://jhonata-sensi-ia.jhonata-sensi.workers.dev

Usa o Workers AI (binding `AI`), então **não existe chave de API** no app, no APK nem no GitHub.

## Publicar de novo (depois de editar `conhecimento.js` ou `worker.js`)

    cd backend
    npx wrangler login
    npx wrangler deploy

## Limites
- 8 pedidos por minuto e 60 por dia por aparelho; 200 por dia por IP (em `worker.js`).
- Plano grátis do Workers AI: 10.000 neurons por dia, somando todas as pessoas. Zera às 21h de Brasília.

## Teste
Abrir o endereço acima deve mostrar `{"ok":true,"servico":"jhonata-ai"}`.
