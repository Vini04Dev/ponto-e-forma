// Criar categoria de qualquer tela, sem sair de onde a pessoa está.
import { avisar, simples } from '../util.js';
import { estado, salvar } from './estado.js';
import { perguntarTexto } from './comum.js';

/** O valor da opção "+ Outra categoria" nas listas. */
export const OUTRA = '+';
export const repetida = (nome, menos = -1) => estado.dados.categorias.some((c, i) => i !== menos && simples(c) === simples(nome));
/** O que há de errado com o nome, ou vazio se ele serve. */
export const problema = (nome) => (!nome || nome === OUTRA ? 'Escreva o nome da categoria.' : repetida(nome) ? 'Já existe uma categoria com esse nome.' : '');

/** Pergunta o nome, cria e devolve. Vazio se a pessoa desistir. */
export async function criarCategoria() {
    const nome = await perguntarTexto('Nova categoria', 'Nome', 'Criar', { maximo: 24, exemplo: 'Decoração', problema });
    if (!nome) return '';
    estado.dados.categorias.push(nome);
    await salvar();
    avisar(`Categoria ${nome} criada.`);
    return nome;
}
