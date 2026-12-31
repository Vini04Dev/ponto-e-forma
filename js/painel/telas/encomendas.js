// Encomendas: um quadro por etapa. Fica só neste aparelho, porque tem dados de clientes.
import { $, avisar, html, lerPreco, prepararDialogo, real, whats } from '../../util.js';
import { gravarCaderno, lerCaderno } from '../../dados.js';
import { diasAte, dizerPrazo, ETAPAS, lerPedido, mudarEtapa, recado } from '../../encomendas.js';
import { achar, estado, redesenhar } from '../estado.js';
import { mostrarFotos, perguntar } from '../comum.js';

let etapaVista = 0;
const ficha = $('#encomenda');
prepararDialogo(ficha);

/** `detalhe` abre direto uma ficha: o id de uma encomenda ou "nova". */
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
    const aberto = lista.filter((e) => e.etapa < 3).reduce((s, e) => s + (e.valor ?? 0), 0);

    raiz.innerHTML = html`
        <div class="cabeca"><h1>Encomendas</h1><p class="acoes"><button class="botao" type="button" id="anotar">Nova encomenda</button></p></div>
        <p class="nota">${aberto > 0 && html`<strong>${real(aberto)} em aberto.</strong> `}Os dados dos clientes ficam só neste aparelho.</p>
        <div class="etapas-abas" role="group" aria-label="Etapa">${ETAPAS.map((n, i) => html`<button type="button" data-ver="${i}" aria-pressed="${i === etapaVista}">${n} <b>${de(i).length}</b></button>`)}</div>
        <div class="quadro-etapas" data-vista="${etapaVista}">${ETAPAS.map(
            (n, i) => html`<section data-etapa="${i}" aria-label="${n}"><h2>${n} <small>${de(i).length}</small></h2><ul>${de(i).map((e) => {
                const p = achar(e.peca);
                return html`<li draggable="true" data-id="${e.id}">
                    <button class="abrir" type="button" data-abrir="${e.id}">${p && html`<img data-ref="${p.fotos[0]}" width="56" height="56" alt="">`}<span><strong>${e.cliente || 'Sem nome'}</strong><small>${e.pedido}</small></span></button>
                    <p>${e.valor > 0 && html`<b>${real(e.valor)}</b>`}${e.prazo && i < 3 && html`<em class="${diasAte(e.prazo) < 0 && 'atrasada'}">${dizerPrazo(e.prazo)}</em>`}</p>
                    <div>${e.telefone && html`<a class="link" href="${whats(e.telefone, recado(e))}" target="_blank" rel="noopener">Avisar</a>`}${i < 3 && html`<button class="link" type="button" data-avanca="${e.id}">${['Começar a imprimir', 'Ficou pronta', 'Entreguei'][i]}</button>`}</div>
                </li>`;
            })}</ul>${!de(i).length && html`<p class="nota">Nada aqui.</p>`}</section>`,
        )}</div>`;

    function abrirFicha(e) {
        const nova = !e;
        e ??= { id: crypto.randomUUID(), cliente: '', telefone: '', pedido: '', peca: '', valor: null, prazo: '', nota: '', etapa: 0 };
        let peca = e.peca;
        ficha.innerHTML = html`<form class="folha" novalidate>
            <button class="fechar" type="button" data-fechar aria-label="Fechar sem guardar"></button>
            <h2 id="titulo-encomenda">${nova ? 'Nova encomenda' : 'Encomenda'}</h2>
            ${nova && html`<div class="colar"><label for="mensagem">Cole a mensagem do cliente</label><textarea id="mensagem" rows="4" placeholder="Os campos abaixo se preenchem sozinhos"></textarea><p id="lido" role="status"><button class="link" type="button" id="exemplo">Testar com um exemplo</button></p></div>`}
            <div class="dois"><label class="campo">Cliente<input name="cliente" value="${e.cliente}" maxlength="60" autocomplete="off"></label><label class="campo">WhatsApp<input name="telefone" inputmode="tel" value="${e.telefone}" maxlength="20" autocomplete="off"></label></div>
            <label class="campo">Pedido<textarea name="pedido" rows="3" maxlength="600" required>${e.pedido}</textarea></label>
            <div class="dois"><label class="campo">Valor total<input name="valor" inputmode="decimal" value="${e.valor ? (e.valor / 100).toFixed(2).replace('.', ',') : ''}" autocomplete="off"></label><label class="campo">Prazo<input name="prazo" type="date" value="${e.prazo}"></label></div>
            <label class="campo">Etapa<select name="etapa">${ETAPAS.map((n, i) => html`<option value="${i}" ${i === e.etapa && 'selected'}>${n}</option>`)}</select></label>
            <label class="pago"><input type="checkbox" name="pago" ${e.pago && 'checked'}><span>Já recebi o pagamento</span></label>
            <label class="campo">Anotação<textarea name="nota" rows="2" maxlength="300">${e.nota}</textarea></label>
            <p class="acoes"><button class="botao">Guardar encomenda</button>${!nova && html`<button class="link vermelho" type="button" id="apagar">Excluir</button>`}</p>
        </form>`;
        const f = $('form', ficha);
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
            peca = r.peca;
            const falta = Object.keys(nomes).filter((k) => !f.elements[k].value).map((k) => nomes[k]);
            $('#lido', ficha).textContent = [falta.length ? `Preenchido. A mensagem não diz: ${falta.join(', ')}.` : 'Tudo preenchido. É só conferir.', r.semPreco.length > 0 && `Sem preço no catálogo: ${r.semPreco.join(', ')}.`].filter(Boolean).join(' ');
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
            etapaVista = e.etapa;
            ficha.close();
            guardar();
        });
        ficha.showModal();
    }

    const mover = (id, etapa) => {
        const e = lista.find((x) => x.id === id);
        if (!e || e.etapa === etapa) return;
        mudarEtapa(e, etapa);
        guardar();
        avisar(`${e.cliente || 'Encomenda'}: ${ETAPAS[etapa].toLowerCase()}.`);
    };
    raiz.addEventListener('click', (ev) => {
        const b = ev.target.closest('button');
        if (!b) return;
        if (b.id === 'anotar') abrirFicha();
        if (b.dataset.abrir) abrirFicha(lista.find((e) => e.id === b.dataset.abrir));
        if (b.dataset.avanca) mover(b.dataset.avanca, lista.find((e) => e.id === b.dataset.avanca).etapa + 1);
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
    if (pedida || detalhe === 'nova') {
        abrirFicha(pedida);
        if (pedida && !pedida.prazo) $('[name=prazo]', ficha).focus();
    }
    return mostrarFotos(raiz);
}
