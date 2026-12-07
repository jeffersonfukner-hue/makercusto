import { execSync } from 'node:child_process'
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// Versão do app (07/12/2026, pedido do dono): data e hora do último commit (Brasília) + código curto do commit.
// Aparece ao lado do Sair e vai na mensagem de suporte pelo WhatsApp.
const git = (cmd: string) => { try { return execSync(cmd, { env: { ...process.env, TZ: 'America/Sao_Paulo' } }).toString().trim() } catch { return '' } }
const commit = (process.env.CF_PAGES_COMMIT_SHA || process.env.GITHUB_SHA || git('git rev-parse HEAD')).slice(0, 7) || 'local'
const quando = git('git log -1 --format=%cd --date=format-local:%Y.%m.%d-%H%M')
  || new Date().toLocaleString('sv-SE', { timeZone: 'America/Sao_Paulo' }).slice(0, 16).replace(/-/g, '.').replace(' ', '-').replace(':', '')

export default defineConfig({
  base: './',
  plugins: [react(), {
    // versao.json: o app compara com a versão que está rodando e acende o botão de atualizar.
    name: 'versao-json', apply: 'build',
    generateBundle() { this.emitFile({ type: 'asset', fileName: 'versao.json', source: JSON.stringify({ versao: quando, commit }) }) },
  }],
  define: { 'import.meta.env.VITE_VERSAO': JSON.stringify(quando), 'import.meta.env.VITE_COMMIT': JSON.stringify(commit) },
})
