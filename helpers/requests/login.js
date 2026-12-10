import http from 'k6/http';

const baseUrl = __ENV.BASE_URL || 'http://localhost:3000'

function realizarLogin(email, senha) {
    return http.post(
        `${baseUrl}/auth/login`,
        JSON.stringify({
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

export default realizarLogin