// Gera os PNGs do app (instalação no celular) a partir de public/icon.svg
import sharp from 'sharp'
import { readFileSync } from 'node:fs'

const svg = readFileSync(new URL('../public/icon.svg', import.meta.url))
const out = (n) => new URL(`../public/icons/${n}`, import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1')
for (const size of [192, 512]) await sharp(svg, { density: 300 }).resize(size, size).png().toFile(out(`icon-${size}.png`))
// Maskable: ícone menor no centro, com a cor da marca preenchendo tudo (zona segura de 80%)
const base = await sharp({ create: { width: 512, height: 512, channels: 4, background: '#85CED1' } }).png().toBuffer()
const inner = await sharp(svg, { density: 300 }).resize(360, 360).png().toBuffer()
await sharp(base).composite([{ input: inner, gravity: 'center' }]).png().toFile(out('maskable-512.png'))
await sharp(svg, { density: 300 }).resize(180, 180).png().toFile(out('apple-touch-icon.png'))
console.log('Ícones gerados em public/icons')
