import { execSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import { existsSync, readFileSync, writeFileSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import { defineConfig } from 'vitest/config'
import react from '@vitejs/plugin-react'

// Versão do app (07/12/2026, pedido do dono): data e hora do último commit (Brasília) + código curto do commit.
// Aparece ao lado do Sair e vai na mensagem de suporte pelo WhatsApp.
const git = (cmd: string) => { try { return execSync(cmd, { env: { ...process.env, TZ: 'America/Sao_Paulo' } }).toString().trim() } catch { return '' } }
const commit = (process.env.CF_PAGES_COMMIT_SHA || process.env.GITHUB_SHA || git('git rev-parse HEAD')).slice(0, 7) || 'local'
const quando = git('git log -1 --format=%cd --date=format-local:%Y.%m.%d-%H%M')
  || new Date().toLocaleString('sv-SE', { timeZone: 'America/Sao_Paulo' }).slice(0, 16).replace(/-/g, '.').replace(' ', '-').replace(':', '')

// A página do MakerMolde é copiada pronta de public/, sem a impressão digital que o Vite põe nos arquivos do app. Sem isto, o navegador
// junta a tela nova com o motor antigo que tinha guardado (22/12/2026: Alfabeto e Caixa davam erro). Cada arquivo leva o próprio código no endereço.
export const carimbar = (html: string, codigo: (arquivo: string) => string | null) =>
  html.replace(/((?:from\s*|src=|import\()(["']))((?:\.\.?\/)*[\w./-]+\.js)\2/g, (t, antes: string, aspa: string, arq: string) => { const c = codigo(arq); return c ? `${antes}${arq}?v=${c}${aspa}` : t })

export default defineConfig({
  test: { testTimeout: 20_000 }, // os testes de peça 3D ocupam a máquina e atrasam os outros
  base: './',
  plugins: [react(), {
    // versao.json: o app compara com a versão que está rodando e acende o botão de atualizar.
    name: 'versao-json', apply: 'build',
    generateBundle() { this.emitFile({ type: 'asset', fileName: 'versao.json', source: JSON.stringify({ versao: quando, commit }) }) },
  }, {
    name: 'carimbo-makermolde', apply: 'build',
    closeBundle() {
      for (const nome of ['index', 'pasta']) { const pagina = resolve(`dist/ferramentas/makermolde/${nome}.html`); if (!existsSync(pagina)) continue
      writeFileSync(pagina, carimbar(readFileSync(pagina, 'utf8'), (arq) => { const f = resolve(dirname(pagina), arq); return existsSync(f) ? createHash('sha1').update(readFileSync(f)).digest('hex').slice(0, 10) : null })) }
    },
  }],
  define: { 'import.meta.env.VITE_VERSAO': JSON.stringify(quando), 'import.meta.env.VITE_COMMIT': JSON.stringify(commit) },
})
