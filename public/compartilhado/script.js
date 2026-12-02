// Funções compartilhadas por todas as páginas.

// Página inicial de cada papel depois do login.
const PAGINA_INICIAL = {
  superadmin: '/pasta_admin/admin.html',
  professor: '/pasta_provas/acessoprof.html',
  aluno: '/pasta_aluno/aluno.html',
};

// Chama a API do servidor. Sem corpo = GET; com corpo = POST em JSON.
// Devolve o JSON da resposta ou lança um Error com a mensagem do servidor.
async function api(caminho, corpo) {
  const opcoes = corpo === undefined ? {} : {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(corpo),
  };
  const resposta = await fetch(caminho, opcoes);
  const dados = await resposta.json().catch(() => ({}));
  if (resposta.status === 401 && !location.pathname.endsWith('/pasta_login/login.html')) {
    location.href = '/pasta_login/login.html';
  }
  if (!resposta.ok) throw new Error(dados.erro || 'Não foi possível falar com o servidor.');
  return dados;
}

// Confere a sessão e o papel; se não bater, volta para o login.
async function exigirPapel(...papeis) {
  const eu = await api('/api/eu');
  if (!papeis.includes(eu.role)) {
    location.href = PAGINA_INICIAL[eu.role] || '/pasta_login/login.html';
    throw new Error('Sem permissão para esta página.');
  }
  document.querySelectorAll('.nome-usuario').forEach((el) => { el.textContent = eu.nome; });
  return eu;
}

async function sair() {
  await api('/api/sair', {}).catch(() => {});
  location.href = '/pasta_inicio/index.html';
}

// Escapa texto vindo do banco antes de colocar em innerHTML.
function esc(valor) {
  const div = document.createElement('div');
  div.textContent = valor ?? '';
  return div.innerHTML;
}

// Mostra uma mensagem num elemento .error-message / .success-message.
function mostrarMensagem(el, texto, sucesso = false) {
  el.textContent = texto;
  el.className = sucesso ? 'success-message' : 'error-message';
  el.hidden = !texto;
}

// Data YYYY-MM-DD -> DD/MM/YYYY
const dataBr = (data) => data.split('-').reverse().join('/');

/* =========================================
   NAVEGAÇÃO ENTRE AS SEÇÕES DO PAINEL
   ========================================= */
function mostrarSecao(secaoId) {
    const destino = document.getElementById(secaoId);
    const mudou = destino && !destino.classList.contains('active-section');

    document.querySelectorAll('.dashboard-section').forEach((secao) => {
        if (secao !== destino) {
            removerSkeleton(secao);
        }
        secao.classList.toggle('active-section', secao.id === secaoId);
    });

    document.querySelectorAll('.menu-btn').forEach((botao) => {
        botao.classList.toggle('active', botao.dataset.secao === secaoId);
    });

    // Nunca cobre a folha de respostas ou interfere no monitoramento da prova.
    if (mudou && secaoId !== 'sec-prova') {
        exibirSkeleton(destino);
    }
}

/* =========================================
   SKELETON COMPARTILHADO DOS PAINÉIS
   ========================================= */
const skeletonsAtivos = new WeakMap();
const caminhoPainel = location.pathname;
const paginaComSkeleton = /(?:^|\/)(admin|acessoprof|aluno)\.html$/.test(caminhoPainel);

// Importa os estilos apenas nas páginas que possuem abas.
if (paginaComSkeleton) {
    const estiloSkeleton = document.createElement('link');
    estiloSkeleton.rel = 'stylesheet';
    estiloSkeleton.href = '/compartilhado/skeleton.css';
    document.head.appendChild(estiloSkeleton);
}

// Remove a camada e restaura o estado de acessibilidade anterior.
function removerSkeleton(destino) {
    const estado = skeletonsAtivos.get(destino);
    if (!estado) {
        return;
    }

    clearTimeout(estado.timer);
    estado.camada.remove();
    destino.classList.remove('apta-skeleton-ativo');

    if (estado.busy === null) {
        destino.removeAttribute('aria-busy');
    } else {
        destino.setAttribute('aria-busy', estado.busy);
    }

    skeletonsAtivos.delete(destino);
}

// Cria uma prévia visual breve, sem substituir dados ou recriar formulários.
function exibirSkeleton(destino) {
    if (!paginaComSkeleton || !destino || destino.hidden || destino.id === 'sec-prova') {
        return;
    }

    // Respeita a preferência do sistema por movimento reduzido.
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
        return;
    }

    removerSkeleton(destino);

    const camada = document.createElement('div');
    camada.className = 'apta-skeleton-camada';
    camada.setAttribute('aria-hidden', 'true');

    const tipo = destino.id === 'cadastro' || destino.id === 'sec-nova-prova'
        ? 'formulario'
        : destino.id === 'visao-geral' || destino.id === 'sec-lista'
            ? 'indicadores'
            : 'lista';

    // Os blocos imitam a estrutura da aba de destino.
    camada.innerHTML = `
        <div class="apta-skeleton-bloco apta-skeleton-titulo"></div>
        <div class="apta-skeleton-bloco apta-skeleton-subtitulo"></div>
        <div class="apta-skeleton-grade apta-skeleton-${tipo}">
            <div class="apta-skeleton-bloco"></div>
            <div class="apta-skeleton-bloco"></div>
            <div class="apta-skeleton-bloco"></div>
        </div>
        <div class="apta-skeleton-linhas">
            <div class="apta-skeleton-bloco"></div>
            <div class="apta-skeleton-bloco"></div>
            <div class="apta-skeleton-bloco"></div>
        </div>
    `;

    const busy = destino.getAttribute('aria-busy');
    destino.appendChild(camada);
    destino.setAttribute('aria-busy', 'true');
    destino.classList.add('apta-skeleton-ativo');

    // Transição curta; não adiciona atraso às chamadas da API.
    const timer = setTimeout(() => removerSkeleton(destino), 280);
    skeletonsAtivos.set(destino, { camada, timer, busy });
}

/* =========================================
   ABAS DO ADMINISTRADOR E TROCA DE PÁGINA
   ========================================= */
if (paginaComSkeleton) {
    // Anima as seções administrativas, inclusive o cadastro abaixo da lista.
    if (/(?:^|\/)admin\.html$/.test(caminhoPainel)) {
        function animarNavegacaoAdmin(id) {
            const destinos = {
                'visao-geral': ['visao-geral'],
                'usuarios': ['usuarios', 'cadastro'],
                'cadastro': ['cadastro']
            };

            if (!Object.hasOwn(destinos, id)) {
                return;
            }

            // Limpa transições anteriores antes de animar as novas seções.
            document.querySelectorAll('.apta-skeleton-ativo').forEach(removerSkeleton);

            for (const secaoId of destinos[id]) {
                exibirSkeleton(document.getElementById(secaoId));
            }
        }

        // A mudança de âncora cobre tanto o menu quanto os botões internos.
        window.addEventListener('hashchange', () => {
            animarNavegacaoAdmin(location.hash.slice(1) || 'visao-geral');
        });

        // Clicar novamente na mesma âncora não dispara hashchange.
        // Nesse caso, aplica o efeito diretamente, sem duplicar a animação.
        document.addEventListener('click', (evento) => {
            const link = evento.target.closest('a[href^="#"]');

            if (!link || evento.defaultPrevented || evento.button !== 0
                || evento.ctrlKey || evento.metaKey || evento.shiftKey || evento.altKey) {
                return;
            }

            const hash = link.getAttribute('href');

            if (hash === location.hash) {
                animarNavegacaoAdmin(hash.slice(1));
            }
        });
    }

    // Mostra a transição ao chegar de outro painel do próprio Apta.
    function skeletonNaChegada() {
        if (!document.referrer) {
            return;
        }

        const origem = new URL(document.referrer);
        if (origem.origin !== location.origin || origem.pathname === location.pathname) {
            return;
        }

        const destino = document.querySelector('.dashboard-section.active-section')
            || document.getElementById('visao-geral');
        exibirSkeleton(destino);
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', skeletonNaChegada, { once: true });
    } else {
        skeletonNaChegada();
    }
}
