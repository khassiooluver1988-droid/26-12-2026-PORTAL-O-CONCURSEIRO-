# ENEM MED — módulo independente

Protocolo: OCONC-20261226-ENEMMED-01 · 26/12/2026 · V01 independente

- Interface: `enem-med/index.html` (GitHub Pages).
- API: `supabase/functions/enem-med`; projeto PORTAL-CONCURSEIRO. A configuração usa JWT de acesso anônimo compatível com o gateway e não utiliza chaves de serviço.
- `GET`: saúde da função; `POST` com ação `start`: 90 questões aleatórias; `POST` com ação `grade`: correção e resultado por área.
- Redação permanece na aba do usuário, não é enviada ao Supabase. Não há armazenamento de dados pessoais nem histórico persistente. O banco experimental original foi preservado.
- O portal não apresenta mais o ENEM MED nas categorias e simuladores; o link antigo redireciona para o novo módulo.
- Acesso de demonstração: a autenticação individual, cobrança, confirmação Pix e autorização pós-pagamento ainda não estão integradas. Não divulgar a versão como acesso pago protegido.
