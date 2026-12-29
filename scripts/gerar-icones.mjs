// Gera os ícones do app a partir de um desenho único: anel com avião, branco sobre a cor da marca (#0E979D, turquesa próximo do Aqua Splash).
// Fundo sólido, opaco e SEM cantos arredondados nos PNGs (o iOS aplica a máscara). Contraste branco/fundo: 3,5:1.
import sharp from 'sharp'
import { mkdirSync, writeFileSync } from 'node:fs'
import { CAIXA, MARCA } from '../src/components/layout/marca.ts'

const FUNDO = '#0E979D'
const url = (n) => new URL(`../public/${n}`, import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1')
mkdirSync(url('icons'), { recursive: true })

/** Marca ocupa ~58% da largura, centrada: cabe na zona segura do ícone "maskable" (círculo de 80%). */
const [x, y, largura, altura] = CAIXA
const escala = 296 / largura
const posicao = `translate(${256 - (x + largura / 2) * escala} ${256 - (y + altura / 2) * escala}) scale(${escala})`
const desenho = (raio = 0) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512"><rect width="512" height="512" rx="${raio}" fill="${FUNDO}"/><path transform="${posicao}" fill="#fff" d="${MARCA}"/></svg>`

writeFileSync(url('icon.svg'), desenho(0))          // origem dos PNGs (quadrado)
writeFileSync(url('favicon.svg'), desenho(112))     // aba do navegador (cantos suaves)
const quadrado = Buffer.from(desenho(0))
const png = (tam, arquivo) => sharp(quadrado, { density: 384 }).resize(tam, tam).flatten({ background: FUNDO }).removeAlpha().png().toFile(url(`icons/${arquivo}`))
await png(180, 'apple-touch-icon.png')
await png(192, 'icon-192.png')
await png(512, 'icon-512.png')
await png(512, 'maskable-512.png')
await sharp(Buffer.from(desenho(112)), { density: 384 }).resize(32, 32).png().toFile(url('icons/favicon-32.png'))
console.log('Ícones gerados em public/icons')
