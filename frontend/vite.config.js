import react from '@vitejs/plugin-react'
import { createHash } from 'node:crypto'
import { readdirSync, readFileSync } from 'node:fs'
import { defineConfig } from 'vite'

// As imagens do Como Usar ficam em public/guia e mudam sem mudar de nome. Este módulo dá a impressão do conteúdo
// de cada uma ("virtual:guia-versoes"), que vai no endereço (?v=...): imagem trocada, endereço novo, e o navegador
// do app nunca mostra uma imagem velha guardada.
function versoesDoGuia() {
  const modulo = 'virtual:guia-versoes'
  const pasta = new URL('./public/guia/', import.meta.url)
  return {
    name: 'guia-versoes',
    resolveId: id => (id === modulo ? `\0${modulo}` : null),
    load(id) {
      if (id !== `\0${modulo}`) return null
      const versoes = Object.fromEntries(readdirSync(pasta).filter(nome => nome.endsWith('.png')).map(nome =>
        [nome, createHash('sha256').update(readFileSync(new URL(nome, pasta))).digest('hex').slice(0, 10)]))
      return `export default ${JSON.stringify(versoes)}`
    },
  }
}

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), versoesDoGuia()],
  server: {
    proxy: Object.fromEntries(
      ['/api', '/videos', '/exportados', '/temp_clip_cache'].map(path => [path, 'http://127.0.0.1:8765'])
    ),
  },
})
