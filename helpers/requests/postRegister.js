import http from 'k6/http';

const baseUrl = __ENV.BASE_URL || 'http://localhost:3000'

function cadastrarUsuario(nome, email, senha) {
    return http.post(
        `${baseUrl}/auth/register`,
        JSON.stringify({
            name: nome,
            email: email,
            password: senha
        }),
        {
            headers: {
                'Content-type': 'application/json'
            }
        }
    )
}

export default cadastrarUsuario