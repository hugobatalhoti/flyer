// Gera os ícones do app a partir de um desenho único: avião branco sobre a cor da marca (#286F75, tom profundo do Aqua Splash).
// Fundo sólido, opaco e SEM cantos arredondados nos PNGs (o iOS aplica a máscara). Contraste branco/fundo: 5,8:1.
import sharp from 'sharp'
import { mkdirSync, writeFileSync } from 'node:fs'

const FUNDO = '#286F75'
const AVIAO = 'M17.8 19.2 16 11l3.5-3.5C21 6 21.5 4 21 3c-1-.5-3 0-4.5 1.5L13 8 4.8 6.2c-.5-.1-.9.1-1.1.5l-.3.5c-.2.5-.1 1 .3 1.3L9 12l-2 3H4l-1 1 3 2 2 3 1-1v-3l3-2 3.5 5.3c.3.4.8.5 1.3.3l.5-.2c.4-.3.6-.7.5-1.2z'
const url = (n) => new URL(`../public/${n}`, import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1')
mkdirSync(url('icons'), { recursive: true })

/** Avião ocupa ~56% da largura, centrado: cabe na zona segura do ícone "maskable" (círculo de 80%). */
const desenho = (raio = 0) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512"><rect width="512" height="512" rx="${raio}" fill="${FUNDO}"/><g transform="translate(112 112) scale(12.67)" fill="#fff" stroke="#fff" stroke-width="1.2" stroke-linejoin="round"><path d="${AVIAO}"/></g></svg>`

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
