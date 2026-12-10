import exec from 'k6/execution';

function gerarSufixoUnico() {
    const aleatorio = Math.floor(Math.random() * 1000)
    return `${exec.vu.idInTest}_${exec.vu.iterationInInstance}_${Date.now()}_${aleatorio}`
}

function gerarNomeUnico(nomeBase) {
    return `${nomeBase}_${gerarSufixoUnico()}`
}

function normalizar(texto) {
    return texto.toLowerCase().replace(/[^a-z0-9]+/g, '.').replace(/^\.|\.$/g, '')
}

function gerarEmailUnico(nome) {
    return `${normalizar(nome)}_${gerarSufixoUnico()}@perf.test`
}

function numeroAleatorio(min, max) {
    return Math.floor(Math.random() * (max - min + 1)) + min
}

function itemAleatorio(lista) {
    return lista[Math.floor(Math.random() * lista.length)]
}

export { gerarEmailUnico, gerarNomeUnico, numeroAleatorio, itemAleatorio }