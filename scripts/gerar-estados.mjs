// Gera src/data/estados-br.json (TopoJSON dos estados do Brasil) a partir da API de malhas do IBGE, qualidade mínima.
// Uso: node scripts/gerar-estados.mjs   (só precisa rodar de novo se quiser atualizar a malha)
import { writeFileSync } from 'node:fs'

const base = 'https://servicodados.ibge.gov.br/api'
const [malha, estados] = await Promise.all([
  fetch(`${base}/v3/malhas/paises/BR?formato=application/json&qualidade=minima&intrarregiao=UF`).then((r) => r.json()),
  fetch(`${base}/v1/localidades/estados`).then((r) => r.json()),
])
const porCodigo = new Map(estados.map((e) => [String(e.id), { sigla: e.sigla, nome: e.nome }]))
const objeto = Object.values(malha.objects)[0]
for (const g of objeto.geometries) g.properties = porCodigo.get(String(g.properties.codarea))
malha.objects = { estados: objeto }
const texto = JSON.stringify(malha)
writeFileSync(new URL('../src/data/estados-br.json', import.meta.url), texto)
console.log(`${objeto.geometries.length} estados, ${(texto.length / 1024).toFixed(1)} KB`)
