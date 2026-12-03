# Arquitetura e guia de manutenção

O servidor Node.js entrega arquivos estáticos e uma API JSON. O navegador utiliza `api()` em `public/compartilhado/script.js` para fazer requisições. A sessão é identificada por cookie HttpOnly e validada no servidor. `PAGINA_INICIAL` direciona cada papel após a autenticação. O banco SQLite fica em `data/provas.db` por padrão; `DB_PATH` e `PORT` permitem ambientes separados.

## Frontend

- `pasta_inicio`: entrada e seleção visual do perfil.
- `pasta_login`: formulário, saudação, visibilidade da senha e autenticação.
- `pasta_admin`: consulta, pesquisa, cadastro, exclusão e alteração de credenciais.
- `pasta_provas`: consulta, formulário de questões, edição, exclusão e resultados. Administrador tem acesso somente de leitura; professor gerencia apenas as próprias avaliações.
- `pasta_aluno`: filtros, início de prova, cronômetro, modal de confirmação, monitoramento de foco e entrega.
- `pasta_impressao`: prévia e exportação; `folha.css` formata o documento.
- `pasta_senha`: alteração de senha pessoal.
- `compartilhado`: API, sessão, navegação, Skeleton, marca, seleção e acessibilidade.

## Backend e dados

`users` guarda a identidade e o hash das credenciais; `sessions` guarda tokens com expiração. `provas` referencia o professor; `questoes` referencia a avaliação. `tentativas` possui unicidade por prova e aluno; `respostas` referencia a tentativa e as questões. `controle_avaliacao` guarda a contagem de saídas e o momento da ausência. O cancelamento é persistido na tentativa com nota zero. As notas são calculadas pelos IDs das questões e não pela ordem visual. O embaralhamento é determinístico por aluno e avaliação. A regra de turmas e horários é aplicada no servidor, com fuso de Fortaleza.

## Segurança

Scrypt com salt aleatório protege senhas; consultas parametrizadas reduzem risco de SQL injection; as rotas verificam papel e vínculo de propriedade/turma. Não enviar a pasta `data` ao Git. Não confundir menu oculto com autorização. O acesso HTTP local não criptografa a comunicação; HTTPS e limitação de login são melhorias recomendadas antes de uso em produção.

## Acessibilidade e Skeleton

O menu compartilhado salva opções no localStorage, não no banco. O Skeleton usa uma camada temporária e preserva os elementos originais. O modo de movimento reduzido desativa animações; a proteção da prova não deve ser prejudicada por efeitos visuais. Testar navegação por teclado e leitor de tela em condições reais, especialmente durante provas.
