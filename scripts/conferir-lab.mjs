// Confere a branch do Laboratório antes de entrar na main: só src/lab mudou? Tipos, testes e build passam?
// Uso: npm run lab:conferir (na branch socio/ui). Compara com origin/main.
import { execFileSync, spawnSync } from 'node:child_process'
const git = (...a) => execFileSync('git', a, { encoding: 'utf8' }).trim()
try { git('fetch', '--quiet', 'origin', 'main') } catch { console.log('Aviso: sem acesso ao GitHub agora. Comparando com a última main baixada.') }
const base = git('merge-base', 'origin/main', 'HEAD')
// Sem detectar renomeação (senão mover um arquivo de fora para dentro passaria), mais o que ainda não foi para commit.
const mudou = [...git('diff', '--name-only', '--no-renames', base).split('\n'), ...git('ls-files', '--others', '--exclude-standard').split('\n')].filter(Boolean)
const fora = mudou.filter((f) => !f.startsWith('src/lab/'))
if (fora.length) {
  console.error(`Fora de src/lab (${fora.length}):\n${fora.map((f) => `  - ${f}`).join('\n')}\nDesfaça estes arquivos ou peça ao dono do projeto.`)
  process.exit(1)
}
console.log(`Pasta certa: ${mudou.length} arquivo(s), todos em src/lab.`)
for (const passo of ['test', 'build']) {
  const r = spawnSync('npm', ['run', '-s', passo], { stdio: 'inherit' })
  if (r.status !== 0) { console.error(`Parou em: npm run ${passo}`); process.exit(1) }
}
console.log('Tudo certo: pode pedir a entrada na main.')
