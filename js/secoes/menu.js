// Menu do celular: fecha primeiro e só então vai para a seção.
import { $, prepararDialogo } from '../util.js';

const menu = $('#menu');
prepararDialogo(menu);
$('#abrir-menu').addEventListener('click', () => menu.showModal());
menu.addEventListener('click', (e) => e.target.closest('a') && menu.close());
