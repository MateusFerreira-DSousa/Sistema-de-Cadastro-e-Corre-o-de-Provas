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
        if (secao !== destino && !skeletonsAtivos.get(secao)?.persistente) {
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
        animarTopoSkeleton();
    }
}

/* =========================================
   SKELETON COMPARTILHADO DOS PAINÉIS
   ========================================= */
const skeletonsAtivos = new WeakMap();
const caminhoPainel = location.pathname;
const paginaComSkeleton = /(?:^|\/)(admin|acessoprof|aluno)\.html$/.test(caminhoPainel);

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
function exibirSkeleton(destino, persistente = false) {
    if (!paginaComSkeleton || !destino || destino.hidden || destino.id === 'sec-prova') {
        return;
    }

    // Respeita a preferência do sistema por movimento reduzido.
    if (!persistente && window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
        return;
    }

    const existente = skeletonsAtivos.get(destino);
    if (existente && existente.persistente) {
        existente.usos += persistente ? 1 : 0;
        return persistente ? () => liberarSkeleton(destino, existente) : undefined;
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

    // O cabeçalho tem uma composição horizontal, sem alterar sua posição fixa.
    if (destino.matches('.topbar, .provas-header, .aluno-header')) {
        camada.classList.add('apta-skeleton-topo');
        camada.innerHTML = `
            <div class="apta-skeleton-bloco apta-skeleton-caminho"></div>
            <div class="apta-skeleton-identidade">
                <div class="apta-skeleton-bloco apta-skeleton-avatar"></div>
                <div class="apta-skeleton-identidade-texto">
                    <div class="apta-skeleton-bloco apta-skeleton-nome"></div>
                    <div class="apta-skeleton-bloco apta-skeleton-perfil"></div>
                </div>
            </div>
        `;
    }

    const busy = destino.getAttribute('aria-busy');
    destino.appendChild(camada);
    destino.setAttribute('aria-busy', 'true');
    destino.classList.add('apta-skeleton-ativo');

    // Transição curta; não adiciona atraso às chamadas da API.
    const estado = {
        camada,
        busy,
        persistente,
        usos: 1,
        timer: null
    };
    skeletonsAtivos.set(destino, estado);
    if (!persistente) {
        estado.timer = setTimeout(() => removerSkeleton(destino), 280);
    }
    return () => liberarSkeleton(destino, estado);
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
            document.querySelectorAll('.apta-skeleton-ativo').forEach((elemento) => {
                if (!skeletonsAtivos.get(elemento)?.persistente) {
                    removerSkeleton(elemento);
                }
            });
            animarTopoSkeleton();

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
        animarTopoSkeleton();
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', skeletonNaChegada, { once: true });
    } else {
        skeletonNaChegada();
    }
}


/* Mantém a camada até que todas as consultas associadas terminem. */
function liberarSkeleton(destino, estado) {
    if (skeletonsAtivos.get(destino) !== estado) {
        return;
    }
    estado.usos -= 1;
    if (estado.usos <= 0) {
        removerSkeleton(destino);
    }
}

/* Anima apenas a identificação e o caminho do painel, sem mover o topo. */
function animarTopoSkeleton() {
    exibirSkeleton(document.querySelector('.topbar, .provas-header, .aluno-header'));
}

/* Usa o tempo real da operação e sempre libera a interface, inclusive em erros. */
async function comSkeleton(seletores, tarefa) {
    const liberar = seletores.flatMap((seletor) => {
        return [...document.querySelectorAll(seletor)].map((elemento) => {
            return exibirSkeleton(elemento, true);
        });
    });
    try {
        return await tarefa();
    } finally {
        liberar.forEach((funcao) => funcao?.());
    }
}
