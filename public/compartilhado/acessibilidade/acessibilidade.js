/* Preferências locais de acessibilidade, independentes da conta e da API. */
(() => {
    'use strict';

    const chave = 'apta-acessibilidade-v1';
    const opcoes = [
        ['contraste', 'Alto contraste'],
        ['leitura', 'Fonte simples'],
        ['links', 'Destacar links'],
        ['reduzir', 'Reduzir animações'],
        ['espacamento', 'Espaçamento'],
        ['cursor', 'Cursor ampliado']
    ];

    // Retorna as preferências iniciais.

    function padrao() {
        return {
            escala: 100,
            ativos: []
        };
    }

    // Recupera preferências armazenadas no navegador.

    function carregar() {
        try {
            const salvo = JSON.parse(localStorage.getItem(chave));
            return {
                escala: [80, 90, 100, 110, 120, 130, 140, 150].includes(salvo?.escala)
                    ? salvo.escala : 100,
                ativos: opcoes.map(([id]) => id).filter((id) => salvo?.ativos?.includes?.(id))
            };
        } catch {
            return padrao();
        }
    }

    let estado = carregar();
    const raiz = document.documentElement;

    /* Aplica as preferências antes de montar o menu. */
    // Aplica as configurações visuais à página.
    function aplicar() {
        raiz.classList.toggle('apta-ampliar', estado.escala !== 100);
        raiz.style.setProperty('--apta-escala', String(estado.escala / 100));

        for (const [id] of opcoes) {
            raiz.classList.toggle(`apta-${id}`, estado.ativos.includes(id));
        }
    }

    aplicar();

    // Cria os controles acessíveis do menu.

    function montar() {
        if (document.getElementById('apta-acessibilidade')) {
            return;
        }

        // Menu não modal: não muda de janela nem sai da tela cheia da prova.
        const menu = document.createElement('div');
        menu.id = 'apta-acessibilidade';
        menu.className = 'no-print';
        menu.innerHTML = `
            <section id="apta-a11y-painel" class="apta-a11y-painel" aria-labelledby="apta-a11y-titulo" hidden>
                <div class="apta-a11y-topo">
                    <h2 id="apta-a11y-titulo">Acessibilidade</h2>
                    <button type="button" class="apta-a11y-fechar" aria-label="Fechar acessibilidade">×</button>
                </div>
                <p>Personalize sua experiência. As preferências ficam neste navegador.</p>
                <div class="apta-a11y-escala">
                    <span>Ampliar interface</span>
                    <button type="button" data-escala="-10" aria-label="Diminuir interface">A−</button>
                    <output aria-live="polite">100%</output>
                    <button type="button" data-escala="10" aria-label="Ampliar interface">A+</button>
                </div>
                <div class="apta-a11y-grade"></div>
                <button type="button" class="apta-a11y-reset">Restaurar configurações</button>
            </section>
            <button type="button" class="apta-a11y-abrir" aria-label="Acessibilidade" aria-expanded="false" aria-controls="apta-a11y-painel" title="Acessibilidade">
                <svg viewBox="0 0 24 24" aria-hidden="true">
                    <circle cx="12" cy="4" r="2"/>
                    <path d="M4 8l8 2 8-2M12 10v5m0 0-5 7m5-7 5 7"/>
                </svg>
            </button>`;
        document.body.append(menu);

        const painel = menu.querySelector('section');
        const abrir = menu.querySelector('.apta-a11y-abrir');
        const fechar = menu.querySelector('.apta-a11y-fechar');
        const grade = menu.querySelector('.apta-a11y-grade');
        const botoes = new Map();

        for (const [id, nome] of opcoes) {
            const botao = document.createElement('button');
            botao.type = 'button';
            botao.className = 'apta-a11y-opcao';
            botao.textContent = nome;
            botao.addEventListener('click', () => {
                estado.ativos = estado.ativos.includes(id)
                    ? estado.ativos.filter((item) => item !== id)
                    : [...estado.ativos, id];
                atualizar();
            });
            grade.append(botao);
            botoes.set(id, botao);
        }

        // Sincroniza controles e preferências persistidas.

        function atualizar(salvar = true) {
            aplicar();
            menu.querySelector('output').textContent = `${estado.escala}%`;
            menu.querySelector('[data-escala="-10"]').disabled = estado.escala <= 80;
            menu.querySelector('[data-escala="10"]').disabled = estado.escala >= 150;

            for (const [id, botao] of botoes) {
                botao.setAttribute('aria-pressed', String(estado.ativos.includes(id)));
            }

            if (salvar) {
                try {
                    localStorage.setItem(chave, JSON.stringify(estado));
                } catch {
                    // O menu continua funcionando quando o armazenamento está bloqueado.
                }
            }
        }

        // Abre ou fecha o painel e gerencia o foco.

        function alternar(aberto, devolverFoco = true) {
            painel.hidden = !aberto;
            abrir.setAttribute('aria-expanded', String(aberto));
            if (aberto) {
                fechar.focus({ preventScroll: true });
            } else if (devolverFoco) {
                abrir.focus({ preventScroll: true });
            }
        }

        abrir.addEventListener('click', () => alternar(painel.hidden));
        fechar.addEventListener('click', () => alternar(false));

        // Escape fecha somente o menu; não altera o monitoramento da avaliação.
        menu.addEventListener('keydown', (evento) => {
            if (evento.key === 'Escape' && !painel.hidden) {
                evento.preventDefault();
                evento.stopPropagation();
                alternar(false);
            }
        });

        for (const botao of menu.querySelectorAll('[data-escala]')) {
            botao.addEventListener('click', () => {
                estado.escala = Math.max(80, Math.min(150, estado.escala + Number(botao.dataset.escala)));
                atualizar();
            });
        }

        menu.querySelector('.apta-a11y-reset').addEventListener('click', () => {
            estado = padrao();
            atualizar();
        });

        // Sincroniza preferências quando outra página do Apta é aberta no mesmo navegador.
        window.addEventListener('storage', (evento) => {
            if (evento.key === chave || evento.key === null) {
                estado = carregar();
                atualizar(false);
            }
        });

        atualizar(false);
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', montar, { once: true });
    } else {
        montar();
    }
})();
