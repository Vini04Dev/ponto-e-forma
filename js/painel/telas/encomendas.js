// Encomendas: um quadro por etapa. Fica só neste aparelho, porque tem dados de clientes.
import { $, avisar, html, lerPreco, prepararDialogo, real, whats } from '../../util.js';
import { gravarCaderno, lerCaderno } from '../../dados.js';
import { diasAte, dizerPrazo, ENTREGUE, ETAPAS, FINALIZADA, lerPedido, mudarEtapa, recado } from '../../encomendas.js';
import { achar, estado, redesenhar, soATela } from '../estado.js';
import { abrirEditor } from '../editor.js';
import { mostrarFotos, perguntar, vazio } from '../comum.js';

let etapaVista = 0;
/** O endereço da lista de finalizadas. */
const LISTA = 'encomendas/finalizadas';
const maisNova = (a, b) => (b.entregue ?? '').localeCompare(a.entregue ?? '');
const noDia = (dia, como) => new Date(`${dia}T12:00`).toLocaleDateString('pt-BR', como);
const devendo = (e) => !e.pago && e.valor > 0;
const ficha = $('#encomenda');
prepararDialogo(ficha);

/** O valor da opção "+ Outra peça" na ficha. */
const OUTRA = '+';

/** `detalhe` abre direto uma ficha: o id de uma encomenda, "nova" ou "nova/id-da-peca". */
export async function abrir(raiz, detalhe) {
    const lista = await lerCaderno('encomendas', []);
    const guardar = async () => {
        try {
            await gravarCaderno('encomendas', lista);
        } catch {
            avisar('Este navegador não deixou guardar a encomenda.', true);
        }
        redesenhar();
    };
    const de = (n) => lista.filter((e) => e.etapa === n).sort((a, b) => (a.prazo || '9').localeCompare(b.prazo || '9'));
    const finalizadas = lista.filter((e) => e.etapa === FINALIZADA).sort(maisNova);
    const noQuadro = lista.length > finalizadas.length;
    const exibir = location.hash === `#${LISTA}`;
    const aberto = lista.filter((e) => e.etapa < ENTREGUE).reduce((s, e) => s + (e.valor ?? 0), 0);

    raiz.innerHTML = html`
        <div class="cabeca"><h1>Encomendas</h1><p class="acoes"><a class="botao claro" ${!exibir && html`data-etapa="${FINALIZADA}"`} href="#${exibir ? 'encomendas' : LISTA}">${exibir ? 'Voltar ao quadro' : html`Exibir finalizadas${finalizadas.length > 0 && html` <b>${finalizadas.length}</b>`}`}</a>${(exibir || noQuadro) && html`<button class="botao" type="button" id="anotar">Nova encomenda</button>`}</p></div>
        <p class="nota">${aberto > 0 && html`<strong>${real(aberto)} em aberto.</strong> `}Os dados dos clientes ficam só neste aparelho. <a href="#relatorios">Ver relatórios</a></p>
        ${exibir ? listaFinalizadas() : noQuadro ? quadro() : vazio('Nenhuma encomenda em andamento', 'Cole a mensagem do cliente e os campos se preenchem sozinhos.', html`<button class="botao" type="button" id="anotar">Nova encomenda</button>`)}`;

    function quadro() {
        return html`<div class="etapas-abas" role="group" aria-label="Etapa">${ETAPAS.slice(0, FINALIZADA).map((n, i) => html`<button type="button" data-ver="${i}" aria-pressed="${i === etapaVista}">${n} <b>${de(i).length}</b></button>`)}</div>
        <div class="quadro-etapas" data-vista="${etapaVista}">${ETAPAS.slice(0, FINALIZADA).map(
            (n, i) => html`<section data-etapa="${i}" aria-label="${n}"><h2>${n} <small>${de(i).length}</small></h2>${i === ENTREGUE && de(i).length > 1 && html`<button class="botao claro" type="button" id="finalizar-todas">Finalizar todas</button>`}<ul>${de(i).map((e) => {
                const p = achar(e.peca);
                return html`<li draggable="true" data-id="${e.id}">
                    <button class="abrir" type="button" data-abrir="${e.id}">${p && html`<img data-ref="${p.fotos[0] ?? 'img/sem-foto.svg'}" width="56" height="56" alt="">`}<span><strong>${e.cliente || 'Sem nome'}</strong><small>${e.pedido}</small></span></button>
                    <p>${e.valor > 0 && html`<b>${real(e.valor)}</b>`}${e.prazo && i < 3 && html`<em class="${diasAte(e.prazo) < 0 && 'atrasada'}">${dizerPrazo(e.prazo)}</em>`}${i === ENTREGUE && devendo(e) && html`<em class="atrasada">Falta receber</em>`}</p>
                    <div>${e.telefone && html`<a class="link" href="${whats(e.telefone, recado(e))}" target="_blank" rel="noopener">Avisar</a>`}${i < 3 && html`<button class="link" type="button" data-avanca="${e.id}">${['Começar a imprimir', 'Ficou pronta', 'Entreguei'][i]}</button>`}${i === ENTREGUE && devendo(e) && html`<button class="link" type="button" data-recebi="${e.id}">Recebi</button>`}${i === ENTREGUE && html`<button class="link" type="button" data-finaliza="${e.id}">Finalizar</button>`}</div>
                </li>`;
            })}</ul>${!de(i).length && html`<p class="nota">Nada aqui.</p>`}</section>`,
        )}</div>`;
    }
    /** As finalizadas por mês de entrega, da mais nova para a mais antiga. */
    function listaFinalizadas() {
        if (!finalizadas.length) return html`<p class="nota">Nenhuma encomenda finalizada ainda. No quadro, use Finalizar no cartão de uma encomenda entregue.</p>`;
        const meses = [...new Set(finalizadas.map((e) => e.entregue.slice(0, 7)))];
        return html`<div class="finalizadas">${meses.map((m) => {
            const nele = finalizadas.filter((e) => e.entregue.startsWith(m));
            return html`<section><h2>${noDia(`${m}-02`, { month: 'long', year: 'numeric' })} <small>${nele.length}</small></h2><ul>${nele.map((e) => {
                const p = achar(e.peca);
                return html`<li>
                    <button class="abrir" type="button" data-abrir="${e.id}"><img data-ref="${p?.fotos[0] ?? 'img/sem-foto.svg'}" width="56" height="56" alt=""><span><strong>${e.cliente || 'Sem nome'}</strong><small>${e.pedido.replace(/\n+/g, ', ')}</small></span></button>
                    <p><b>${e.valor > 0 ? real(e.valor) : 'Sem valor'}</b><small>Entregue em ${noDia(e.entregue, { day: '2-digit', month: '2-digit' })}</small>${devendo(e) && html`<em class="atrasada">Falta receber</em>`}</p>
                    <div>${devendo(e) && html`<button class="link" type="button" data-recebi="${e.id}">Recebi</button>`}<button class="link" type="button" data-volta="${e.id}">Voltar para Entregue</button></div>
                </li>`;
            })}</ul></section>`;
        })}</div>`;
    }

    function abrirFicha(e, daPeca) {
        const nova = !e;
        e ??= { id: crypto.randomUUID(), cliente: '', telefone: '', pedido: '', peca: '', valor: null, prazo: '', nota: '', etapa: 0, ...(daPeca && { peca: daPeca.id, pedido: `1x ${daPeca.nome}`, valor: daPeca.preco }) };
        let peca = e.peca;
        ficha.innerHTML = html`<form class="folha" novalidate>
            <button class="fechar" type="button" data-fechar aria-label="Fechar sem guardar"></button>
            <h2 id="titulo-encomenda">${nova ? 'Nova encomenda' : 'Encomenda'}</h2>
            ${nova && html`<div class="colar"><label for="mensagem">Cole a mensagem do cliente</label><textarea id="mensagem" rows="4" placeholder="Os campos abaixo se preenchem sozinhos"></textarea><p id="lido" role="status"><button class="link" type="button" id="exemplo">Testar com um exemplo</button></p></div>`}
            <div class="dois"><label class="campo">Cliente<input name="cliente" value="${e.cliente}" maxlength="60" autocomplete="off"></label><label class="campo">WhatsApp<input name="telefone" inputmode="tel" value="${e.telefone}" maxlength="20" autocomplete="off"></label></div>
            <div class="com-link"><label class="campo">Peça do catálogo<select name="peca"></select></label><button class="link" type="button" id="ver-peca">Abrir a peça</button></div>
            <label class="campo">Pedido<textarea name="pedido" rows="3" maxlength="600" required>${e.pedido}</textarea></label>
            <div class="dois"><label class="campo">Valor total<input name="valor" inputmode="decimal" value="${e.valor ? (e.valor / 100).toFixed(2).replace('.', ',') : ''}" autocomplete="off"></label><label class="campo">Prazo<input name="prazo" type="date" value="${e.prazo}"></label></div>
            <label class="campo">Etapa<select name="etapa">${ETAPAS.map((n, i) => html`<option value="${i}" ${i === e.etapa && 'selected'}>${n}</option>`)}</select></label>
            <label class="pago"><input type="checkbox" name="pago" ${e.pago && 'checked'}><span>Já recebi o pagamento</span></label>
            <label class="campo">Anotação<textarea name="nota" rows="2" maxlength="300">${e.nota}</textarea></label>
            <p class="acoes"><button class="botao">Guardar encomenda</button>${!nova && html`<button class="link vermelho" type="button" id="apagar">Excluir</button>`}</p>
        </form>`;
        const f = $('form', ficha);
        const mostrarPeca = () => {
            f.elements.peca.innerHTML = html`<option value="">Nenhuma</option>${estado.dados.produtos.map((p) => html`<option value="${p.id}">${p.nome}</option>`)}<option value="${OUTRA}">+ Outra peça</option>`;
            f.elements.peca.value = achar(peca) ? peca : '';
            $('#ver-peca', ficha).hidden = !achar(peca);
        };
        const emReais = (p) => (p?.preco ? (p.preco / 100).toFixed(2).replace('.', ',') : '');
        /** Troca a peça. O pedido e o valor só mudam se ainda forem os preenchidos aqui. */
        const escolher = (p) => {
            const antes = achar(peca);
            const { pedido, valor } = f.elements;
            if (p && (!pedido.value.trim() || pedido.value === `1x ${antes?.nome}`)) {
                pedido.value = `1x ${p.nome}`;
                if (!valor.value || valor.value === emReais(antes)) valor.value = emReais(p);
            }
            peca = p?.id ?? '';
            mostrarPeca();
        };
        // O cadastro abre por cima: a encomenda continua aqui, do jeito que estava.
        f.elements.peca.addEventListener('change', (ev) => {
            const { value } = ev.target;
            if (value !== OUTRA) return escolher(achar(value));
            mostrarPeca();
            abrirEditor(undefined, escolher);
        });
        const lerDeNovo = () => {
            mostrarPeca();
            $('#mensagem', ficha)?.dispatchEvent(new Event('input', { bubbles: true }));
        };
        ficha.onclick = (ev) => {
            const id = ev.target.id === 'ver-peca' ? peca : ev.target.dataset.preco;
            if (id) abrirEditor(achar(id), lerDeNovo);
        };
        mostrarPeca();
        $('#mensagem', ficha)?.addEventListener('input', (ev) => {
            if (!ev.target.value.trim()) return;
            const r = lerPedido(ev.target.value, estado.dados.produtos);
            const campos = { cliente: r.cliente, telefone: r.telefone.replace(/^(\d\d)(\d{4,5})(\d{4})$/, '($1) $2-$3'), pedido: r.pedido, valor: r.valor ? (r.valor / 100).toFixed(2).replace('.', ',') : '', prazo: r.prazo };
            const nomes = { cliente: 'nome', telefone: 'WhatsApp', valor: 'valor', prazo: 'prazo' };
            for (const [k, v] of Object.entries(campos)) {
                const el = f.elements[k];
                // O que a pessoa digitou à mão fica como está.
                if (el.dataset.mao) continue;
                el.value = v;
                el.classList.toggle('lido', Boolean(v));
            }
            if (!f.elements.peca.dataset.mao) peca = r.peca;
            mostrarPeca();
            const falta = Object.keys(nomes).filter((k) => !f.elements[k].value).map((k) => nomes[k]);
            const semPreco = r.semPreco.map((n) => {
                const p = estado.dados.produtos.find((x) => x.nome === n);
                return p ? html`<button class="link" type="button" data-preco="${p.id}">${n}</button>` : n;
            });
            $('#lido', ficha).innerHTML = html`${falta.length ? `Preenchido. A mensagem não diz: ${falta.join(', ')}.` : 'Tudo preenchido. É só conferir.'}${semPreco.length > 0 && html` Sem preço certo no catálogo: ${semPreco.map((n, i) => html`${i > 0 && ', '}${n}`)}.`}`;
        });
        f.addEventListener('input', (ev) => {
            if (ev.target.id === 'mensagem') return;
            ev.target.dataset.mao = 1;
            ev.target.classList.remove('lido');
        });
        $('#exemplo', ficha)?.addEventListener('click', () => {
            const p = estado.dados.produtos.find((x) => x.preco) ?? estado.dados.produtos[0];
            const dia = new Date(Date.now() + 10 * 864e5).toLocaleDateString('pt-BR');
            const m = $('#mensagem', ficha);
            m.value = `Oi! Fiz esta lista no site da Ponto & Forma:\n\n2x ${p.nome}\n\nMeu nome: Maria Exemplo\nPreciso para: ${dia}\n\nPode me passar os valores?\nMeu número é (35) 90000-0000`;
            m.dispatchEvent(new Event('input', { bubbles: true }));
        });
        $('#apagar', ficha)?.addEventListener('click', async () => {
            if (!(await perguntar('Excluir esta encomenda?', 'Ela só existe neste aparelho. Não dá para desfazer.', 'Excluir', true))) return;
            lista.splice(lista.indexOf(e), 1);
            ficha.close();
            guardar();
        });
        f.addEventListener('submit', (ev) => {
            ev.preventDefault();
            const v = Object.fromEntries(new FormData(f));
            const valor = v.valor.trim() ? lerPreco(v.valor) : null;
            const telefone = v.telefone.replace(/\D/g, '').replace(/^55(?=\d{10,11}$)/, '');
            const erro = !v.pedido.trim() ? ['pedido', 'Escreva o que foi pedido.'] : Number.isNaN(valor) ? ['valor', 'Escreva o valor só com números, como 45,00.'] : telefone && !/^\d{10,11}$/.test(telefone) ? ['telefone', 'Escreva o WhatsApp com DDD.'] : null;
            if (erro) {
                avisar(erro[1], true);
                return f.elements[erro[0]].focus();
            }
            Object.assign(e, { cliente: v.cliente.trim(), telefone: telefone && `55${telefone}`, pedido: v.pedido.trim(), valor, prazo: v.prazo, nota: v.nota.trim(), peca, pago: Boolean(v.pago) });
            mudarEtapa(e, Number(v.etapa));
            if (nova) lista.push(e);
            etapaVista = Math.min(e.etapa, ENTREGUE);
            ficha.close();
            guardar();
        });
        ficha.showModal();
    }

    /** Tira do quadro uma ou várias de uma vez. O que falta receber continua nos relatórios. */
    const finalizar = async (quais) => {
        const antes = new Map(quais.map((e) => [e.id, e.etapa]));
        for (const e of quais) mudarEtapa(e, FINALIZADA);
        await guardar();
        const devem = quais.filter(devendo);
        const falta = devem.length ? ` Falta receber ${real(devem.reduce((s, e) => s + e.valor, 0))}.` : '';
        avisar(`${quais.length > 1 ? `${quais.length} encomendas finalizadas.` : `${quais[0].cliente || 'Encomenda'}: finalizada.`}${falta}`, false, ['Desfazer', async () => {
            // Lê de novo: a lista pode ter mudado enquanto o aviso estava na tela.
            const agora = await lerCaderno('encomendas', []);
            for (const e of agora) if (antes.has(e.id)) mudarEtapa(e, antes.get(e.id));
            await gravarCaderno('encomendas', agora).catch(() => avisar('Este navegador não deixou guardar a encomenda.', true));
            redesenhar();
        }]);
    };
    const mover = (id, etapa, deVolta) => {
        const e = lista.find((x) => x.id === id);
        if (!e || e.etapa === etapa) return;
        if (etapa === FINALIZADA) return finalizar([e]);
        mudarEtapa(e, etapa);
        guardar();
        const quem = e.cliente || 'Encomenda';
        if (deVolta) avisar(`${quem}: de volta no quadro.`, false, ['Ver o quadro', '#encomendas']);
        else if (etapa === ENTREGUE) avisar(`${quem}: entregue.${devendo(e) ? ' Falta receber.' : ''}`, false, ['Ver relatórios', '#relatorios']);
        else avisar(`${quem}: ${ETAPAS[etapa].toLowerCase()}.`);
    };
    raiz.addEventListener('click', (ev) => {
        const b = ev.target.closest('button');
        if (!b) return;
        if (b.id === 'anotar') abrirFicha();
        if (b.dataset.abrir) abrirFicha(lista.find((e) => e.id === b.dataset.abrir));
        if (b.dataset.avanca) mover(b.dataset.avanca, lista.find((e) => e.id === b.dataset.avanca).etapa + 1);
        if (b.id === 'finalizar-todas') finalizar(de(ENTREGUE));
        if (b.dataset.finaliza) mover(b.dataset.finaliza, FINALIZADA);
        if (b.dataset.volta) mover(b.dataset.volta, ENTREGUE, true);
        if (b.dataset.recebi) {
            lista.find((e) => e.id === b.dataset.recebi).pago = true;
            guardar();
            avisar('Pagamento anotado.');
        }
        if (b.dataset.ver) {
            etapaVista = Number(b.dataset.ver);
            $('.quadro-etapas', raiz).dataset.vista = etapaVista;
            for (const o of b.parentElement.children) o.setAttribute('aria-pressed', o === b);
        }
    });
    // No computador dá para arrastar de uma etapa para outra.
    raiz.addEventListener('dragstart', (ev) => {
        const li = ev.target.closest?.('[data-id]');
        if (li) ev.dataTransfer.setData('text/plain', li.dataset.id);
    });
    const alvo = (ev) => ev.target.closest('[data-etapa]');
    raiz.addEventListener('dragover', (ev) => {
        const s = alvo(ev);
        if (!s) return;
        ev.preventDefault();
        s.classList.add('recebe');
    });
    raiz.addEventListener('dragleave', (ev) => !alvo(ev)?.contains(ev.relatedTarget) && alvo(ev)?.classList.remove('recebe'));
    raiz.addEventListener('drop', (ev) => {
        ev.preventDefault();
        const s = alvo(ev);
        s?.classList.remove('recebe');
        if (s) mover(ev.dataTransfer.getData('text/plain'), Number(s.dataset.etapa));
    });
    const pedida = lista.find((e) => e.id === detalhe);
    const nova = detalhe?.split('/')[0] === 'nova';
    if (pedida || nova) {
        soATela('encomendas');
        abrirFicha(pedida, nova ? achar(detalhe.slice(5)) : undefined);
        if (pedida && !pedida.prazo) $('[name=prazo]', ficha).focus();
    }
    return mostrarFotos(raiz);
}
