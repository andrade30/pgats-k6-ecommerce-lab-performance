import { Trend, Counter, Rate, Gauge } from 'k6/metrics'

function criarMetricas(prefixo) {
    const duration = new Trend(`${prefixo}_duration`)
    const reqs = new Counter(`${prefixo}_reqs`)
    const failed = new Rate(`${prefixo}_failed`)
    const lastBodyLength = new Gauge(`${prefixo}_last_body_length`)

    return {
        registrar(res) {
            duration.add(res.timings.duration)
            reqs.add(1)
            failed.add(res.status < 200 || res.status >= 400)
            lastBodyLength.add(res.body ? res.body.length : 0)
        }
    }
}

export default criarMetricas