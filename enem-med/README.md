# ENEM MED — Oferta, checkout e acesso protegido

Protocolo OCONC-20261226-ENEMMED-02 · V02 · 26/12/2026

- O endereço `enem-med/` abre primeiro a oferta: pagamento único de R$ 4,99.
- O checkout registra nome, e-mail, telefone e pedido; usa o Pix aprovado anteriormente no Portal O Concurseiro. O comprador recebe um código de acesso aleatório que permite consultar o pedido.
- O comprador informa o ID E2E de seu comprovante. O status fica `submitted` até a conferência. Não há confirmação automática nem envio automático de e-mail.
- **Operação:** no Supabase Table Editor, abrir `enem_med_orders`, conferir o ID E2E e R$ 4,99 no extrato do C6 Bank, e somente depois alterar o status de `submitted` para `paid`. Não liberar pedidos com pagamentos não comprovados. O comprador clica em Verificar pagamento e recebe acesso aos dois dias.
- A API valida o hash do código e o status `paid` antes de servir questões e corrigir. Os campos de cadastro não são públicos; RLS ativa e acesso de tabela por service_role/administrador.
- O código de acesso deve ser guardado pelo aluno. Se perdido, a recuperação é manual pelo administrador (não há recuperação por e-mail integrada).
- O arquivo de questões deixou de ser disponibilizado na árvore atual do repositório e permanece implantado no Supabase. Versões históricas do banco já constavam de commits públicos; não é possível garantir sigilo retroativo. Reimplantar a função exige recuperar o banco a partir de fonte autorizada.
- Portal geral, seu checkout e demais simuladores ficaram inalterados.
