// @vitest-environment node
import { existsSync, readFileSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import { expect, it } from 'vitest'
import { carimbar } from '../vite.config'

// 22/12/2026: a tela nova com o motor antigo guardado no navegador fazia Alfabeto e Caixa darem erro.
it('todo .js da página do MakerMolde leva o código da versão no endereço', () => {
  const pagina = resolve('public/ferramentas/makermolde/index.html'), vistos: string[] = []
  const html = carimbar(readFileSync(pagina, 'utf8'), (a) => { vistos.push(a); return existsSync(resolve(dirname(pagina), a)) ? 'abc' : null })
  for (const a of ['./motor.js', './peca.js', './imagem.js', './aros.js', './modelos.js', './pasta.js', 'texturas.js', 'three.min.js', '../personalizador/lib/manifold.js']) { expect(vistos).toContain(a); expect(html).toContain(`${a}?v=abc`) }
})
