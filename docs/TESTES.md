# Testes da revisão

## Executados com sucesso

- `node --check` nos arquivos JavaScript.
- Inicialização do servidor com SQLite temporário, utilizando Node 22.16.0 disponível no ambiente (o projeto declara Node 24+ como requisito oficial).
- Login administrativo; cadastro e login de professor e dois estudantes.
- Administrador impedido de criar prova (403).
- Data inexistente rejeitada (400).
- Criação pelo professor; listagem restrita à turma e acesso cruzado negado (404).
- Envio sem início rejeitado (409); ausência de gabarito na resposta de início.
- Edição e exclusão durante realização rejeitadas (409).
- Correção de resposta correta com nota 10; segundo envio rejeitado (409).
- Cancelamento por três eventos de saída intercalados com retorno, via API.
- Sete páginas acessíveis por HTTP (200).
- Alteração administrativa de login e senha, invalidação de sessão e alteração pessoal de senha.

## Roteiro de validação no navegador

1. Abrir as sete páginas e verificar console sem erros. Conferir navegação, marca e cabeçalhos em 1366×768 e 1920×1080.
2. Testar menus, filtros, cadastro, alteração de credenciais e exclusão com contas fictícias.
3. Criar prova futura, verificar visibilidade no aluno e impossibilidade de início antecipado.
4. Criar prova aberta e responder; conferir embaralhamento, modal, cronômetro e correção.
5. Em provas distintas, testar três saídas e ausência de mais de dez segundos. Verificar resultado do professor e ausência de nova tentativa.
6. Testar impressão, PDF, Word e gabarito; conferir a última questão e as quebras de página.
7. Testar todas as opções de acessibilidade, teclado, persistência, zoom, movimento reduzido e interação com a prova.
8. Testar Skeleton nas navegações, API lenta, erro e retorno; verificar se não afeta a folha de respostas.

Não houve teste completo de navegador nesta revisão. HTTP 200 não comprova renderização nem comportamento dos controles. Os testes de API não comprovam a entrega de eventos reais do navegador.
