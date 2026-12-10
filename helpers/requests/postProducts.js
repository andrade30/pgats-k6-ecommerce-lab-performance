import http from 'k6/http';

const baseUrl = __ENV.BASE_URL || 'http://localhost:3000'

function cadastrarProduto(nome, descricao, categoriaId, preco, estoque, token) {
    return http.post(
        `${baseUrl}/products`,
        JSON.stringify({
            name: nome,
            description: descricao,
            categoryId: categoriaId,
            price: preco,
            stock: estoque
        }),
        {
            headers: {
                'Content-Type': 'application/json',
                Authorization: `Bearer ${token}`
            }
        }
    )
}

export default cadastrarProduto