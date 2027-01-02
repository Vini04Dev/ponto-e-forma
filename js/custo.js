// Quanto custa imprimir uma peça e por quanto vender. Valores em reais.
export const PADRAO = { quilo: 120, watts: 120, kwh: 1, hora: 20, extra: 0, margem: 60 };

export function calcular({ gramas = 0, horas = 0, minutos = 0, quilo, watts, kwh, hora, extra, margem }) {
    const material = (gramas / 1000) * quilo;
    const energia = (watts / 1000) * horas * kwh;
    const trabalho = (minutos / 60) * hora;
    const custo = material + energia + trabalho + extra;
    // Sobe para o próximo múltiplo de 50 centavos. O ajuste evita subir por erro de ponto flutuante.
    const preco = Math.max(0, Math.ceil(custo * (1 + margem / 100) * 2 - 1e-9) / 2);
    return { material, energia, trabalho, extra, custo, preco };
}
