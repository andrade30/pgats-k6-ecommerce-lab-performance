import http from 'k6/http';

const baseUrl = __ENV.BASE_URL || 'http://localhost:3000'

function listarCategorias() {
    return http.get(`${baseUrl}/categories`)
}

export default listarCategorias
