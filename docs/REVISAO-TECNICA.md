# Apta — revisão técnica

Base: ZIP `Sistema-de-Cadastro-e-Corre-o-de-Provas-main(4).zip`. Revisão estática e testes HTTP com banco descartável. Não foram utilizados dados reais. A identidade visual existente foi preservada; não se trata de um redesign integral.

## Design, página por página

| Interface | Análise do código e recomendações |
|---|---|
| Início | Hierarquia clara, azul institucional, dois perfis destacados. A estrutura flex/grid e as media queries favorecem a compactação; validar rodapé e zoom em monitores pequenos. |
| Login | Painéis de marca e formulário separados, saudação por perfil e controles de senha. A saudação não concede permissões. Verificar contraste dos placeholders e reflow em 150% de zoom. |
| Administração | Indicadores, pesquisa, filtro, cadastro e credenciais seguem padrão de cards; menu fixo de 242 px. A marca é compartilhada. O acesso administrativo ao painel de provas agora retorna à administração ao clicar na marca. Validar visualmente a posição da marca e do cabeçalho entre páginas. |
| Professor | Tabelas, ações e formulário de questões. A restrição de edição em andamento é comunicada pelo sistema. O botão de envio é desabilitado enquanto salva. A largura da tabela e os estados vazios merecem testes responsivos. |
| Estudante | Indicadores, cartões, filtros, cronômetro e confirmação de envio. Corrigida referência à classe antiga da marca, que interrompia o JavaScript. Verificar teclado, foco e saída de tela cheia em dispositivos reais. |
| Impressão | Barra compacta, folha separada do visual do painel, espaçamento entre questões. Controles desativados antes do carregamento. Word exporta HTML com extensão .doc (não é DOCX nativo). Conferir quebras de página e PDF no navegador. |
| Senha | Validação da senha atual e confirmação, encerramento de sessões após mudança. Ainda utiliza alerta nativo de sucesso. |
| Componentes comuns | Skeleton preserva DOM, seletores usam CSS moderno, acessibilidade possui preferências locais. Não há auditoria WCAG formal. |

## Correções efetuadas

- Seletor da marca do aluno compatível com o HTML atual; evita erro de inicialização.
- Proteção de edição e exclusão de provas quando existe tentativa em andamento, inclusive durante a tolerância de envio.
- Validação de datas reais, horas e limites de credenciais no servidor.
- Envio exige início registrado e rejeita duplicidade, inclusive cancelamento anterior.
- Validação de evento de foco e tipo de respostas.
- Limpeza dos resultados quando não há prova selecionada e atualização após exclusão.
- Botão de salvar prova bloqueado durante requisição; tratamento de edição em andamento.
- Controles de impressão desativados até dados chegarem.
- Respostas da API com Cache-Control: no-store.
- Comentários explicativos adicionados às funções de servidor, estudante, professor, administração e acessibilidade.

## Pendências (não implementadas nesta revisão)

- Autosave das respostas e recuperação após recarregar a página.
- Proteção antifraude não inviolável: o servidor depende dos eventos de foco do cliente. Falhas de rede, ferramentas assistivas e foco acidental merecem testes. O limite de 10 segundos continua no código existente, sem nova confirmação neste pacote.
- HTTPS na rede escolar, limitação de tentativas de login, política de backup e auditoria de alterações.
- Exclusões definitivas e dependências entre registros; considerar arquivamento em vez de exclusão.
- Turmas fixas no servidor; email e login são o mesmo campo.
- Testes completos de teclado, contraste, leitores de tela, impressão, reflow, zoom e consistência visual.
- Não afirmar conformidade WCAG ou funcionamento integral sem validação adicional.
