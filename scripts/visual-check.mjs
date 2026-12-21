// Checagem visual automática (gere o build sem login: VITE_SUPABASE_URL= VITE_SUPABASE_ANON_KEY= npm run build): abre o build em 3 larguras, tira capturas e falha se houver
// rolagem horizontal, erro de console ou texto cortado. Uso: build sem login e depois npm run visual
import { chromium } from 'playwright-core'
import { spawn } from 'node:child_process'
import { mkdirSync } from 'node:fs'

const CHROME = process.env.CHROME_PATH || '/usr/bin/google-chrome'
const OUT = process.env.SHOTS_DIR || 'visual-out'
const PORT = 4173
const sizes = [{ n: 'celular-360', w: 360, h: 780 }, { n: 'tablet-768', w: 768, h: 900 }, { n: 'desktop-1280', w: 1280, h: 900 }]
const routes = ['#/', '#/calculadora', '#/painel', '#/filamentos', '#/calculadora?avancado', '#/produto', '#/impressoras', '#/fornecedores', '#/marcas', '#/cores', '#/estoque', '#/inicio', '#/dicas', '#/qa', '#/clientes', '#/pedidos', '#/prontos', '#/canais', '#/achados', '#/consignacao', '#/planos', '#/financeiro', '#/producao', '#/laboratorio']
const sample = { grams: 50, pricePerKg: 100, hours: 3, watts: 150, tariff: 1.03, printerPrice: 3500, lifetimeHours: 3000,
  laborMinutes: 10, laborRate: 20, failurePct: 10, quantity: 1, marginPct: 50 }
const seed = JSON.stringify([
  { id: 'a', name: 'Chaveiro azul', savedAt: '2026-11-27T10:00:00Z', input: { ...sample, soldPrice: 35 } },
  { id: 'b', name: 'Suporte de fone com nome bem comprido para testar quebra', savedAt: '2026-11-26T10:00:00Z', input: sample },
])

const fil = JSON.stringify([
  { id: 'f1', name: 'PLA Preto 002', supplier: 'Fornecedor com Nome Bem Comprido', material: 'PLA', color: 'Preto', priceCents: 7500, weightG: 1000, boughtAt: '2026-11-20' },
  { id: 'f2', name: 'PLA Preto 001', supplier: 'Fornecedor com Nome Bem Comprido', material: 'PLA', color: 'Preto', priceCents: 6800, weightG: 1000, boughtAt: '2026-10-01' },
])

const draft = JSON.stringify({
  printer: '', bought: [{ name: 'Copo de alumínio com nome comprido para testar', price: '12,5', qty: '1' }],
  parts: [{ name: 'Brasão', h: '0', m: '36', s: '34', pieces: '1', per: '1', lines: [
    { color: 'preto', fil: '', price: '68', model: '2,77', flushed: '0,09', tower: '0,09' },
    { color: 'vermelho', fil: '', price: '75', model: '0,88', flushed: '1,04', tower: '0,53' },
    { color: 'branco', fil: '', price: '68', model: '0,11', flushed: '2,08', tower: '0,12' }] },
    { name: 'Aro', h: '1', m: '20', s: '0', pieces: '1', per: '1', lines: [{ color: 'vermelho', fil: '', price: '75', model: '30', flushed: '0', tower: '0' }] }],
  shop: { watts: '150', tariff: '1,03', printerPrice: '3500', life: '3000', laborMin: '10', laborRate: '20', fail: '10', margin: '50', sold: '' },
})
const prns = JSON.stringify([{ id: 'p1', name: 'Anycubic Kobra X da oficina', watts: 150, priceCents: 300000, lifetimeHours: 3000 }])

const sups = JSON.stringify([{ id: 's1', name: 'Masterprint', contact: '(43) 99999-0000', site: 'masterprint.com.br', notes: 'Frete grátis acima de R$ 300 e prazo de 3 dias úteis' }])
const stock = JSON.stringify([
  { id: 'i1', name: 'Copo de alumínio', category: 'Canecas', supplier: 'Loja com nome comprido de teste', qty: 2, min: 5, costCents: 1250 },
  { id: 'i2', name: 'LED 5mm', category: 'Iluminação', supplier: '', qty: 100, min: 10, costCents: 35 }])

const brandsSeed = JSON.stringify([{ id: 'b1', name: 'Marca Própria com Nome Bem Comprido', site: 'marca.com.br', nozzleC: 215, bedC: 60 }])
const colorsSeed = JSON.stringify([{ id: 'c1', name: 'Verde Floresta Dual Color com Nome Comprido' }])
const sups2 = JSON.stringify([
  { id: 's1', name: 'Masterprint', contact: '(43) 99999-0000', site: 'masterprint.com.br', notes: 'Frete grátis acima de R$ 300 e prazo de 3 dias úteis' },
  { id: 's2', name: 'Fornecedor com Nome Bem Comprido', contact: '', site: '', notes: '' }])

mkdirSync(OUT, { recursive: true })
const server = spawn('npx', ['vite', 'preview', '--port', String(PORT), '--strictPort'], { stdio: 'ignore' })
const base = `http://localhost:${PORT}/`
for (let i = 0; i < 40; i++) { try { if ((await fetch(base)).ok) break } catch {} await new Promise((r) => setTimeout(r, 250)) }

const browser = await chromium.launch({ executablePath: CHROME, args: ['--no-sandbox'] })
const problems = []
for (const s of sizes) {
  const ctx = await browser.newContext({ viewport: { width: s.w, height: s.h }, locale: 'pt-BR' })
  const mesAtual = new Date().toISOString().slice(0, 7)
  await ctx.addInitScript(([l, c]) => { try { localStorage.setItem('makercusto:lancamentos', l); localStorage.setItem('makercusto:contas-fixas', c) } catch {} }, [
    JSON.stringify([{ id: 'l1', data: `${mesAtual}-03`, descricao: 'Caixas para envio com nome bem comprido', categoria: 'Embalagem', valorCents: 4590, tipo: 'despesa', contaId: '', referente: '' },
      { id: 'l2', data: `${mesAtual}-05`, descricao: 'Pró-labore', categoria: 'Retirada', valorCents: 50000, tipo: 'retirada', contaId: '', referente: '' }]),
    JSON.stringify([{ id: 'c1', nome: 'Conta de luz', categoria: 'Energia', valorCents: 18000, dia: 1, ativa: true, desde: mesAtual },
      { id: 'c2', nome: 'Internet', categoria: 'Internet e telefone', valorCents: 9990, dia: 28, ativa: true, desde: mesAtual }]),
  ])
  await ctx.addInitScript(([v, f, d, p, su, st, br, co]) => { try { localStorage.setItem('makercusto:marcas', br); localStorage.setItem('makercusto:cores', co); localStorage.setItem('makercusto:calculos', v); localStorage.setItem('makercusto:filamentos', f); localStorage.setItem('makercusto:rascunho-produto', d); localStorage.setItem('makercusto:impressoras', p); localStorage.setItem('makercusto:fornecedores', su); localStorage.setItem('makercusto:insumos', st) } catch {} }, [seed, fil, draft, prns, sups2, stock, brandsSeed, colorsSeed])
  const page = await ctx.newPage()
  // Fontes externas e favicon não contam: a rede de teste pode bloqueá-los.
  page.on('console', (m) => { if (m.type() === 'error' && !/Failed to load resource/.test(m.text())) problems.push(`[${s.n}] console: ${m.text()}`) })
  page.on('pageerror', (e) => problems.push(`[${s.n}] erro: ${e.message}`))
  for (const r of routes) {
    const adv = r.endsWith('?avancado')
    await page.goto(base + r.replace('?avancado', '')); await page.evaluate((a) => localStorage.setItem('makercusto:modo', a ? 'avancado' : 'basico'), adv)
    await page.reload(); await page.waitForTimeout(300)
    const name = `${s.n}-${r.replace('#/', '').replace('?avancado', '-avancado') || 'inicio'}`
    await page.screenshot({ path: `${OUT}/${name}.png`, fullPage: true })
    const over = await page.evaluate(() => {
      const w = document.documentElement.clientWidth
      const bad = [...document.querySelectorAll('body *')].filter((e) => {
        if (e.closest('.scroll, .tabs.rolar')) return false // faixa com rolagem lateral de propósito (abas das Dicas)
        const b = e.getBoundingClientRect(); return b.width > 0 && b.right > w + 1
      }).slice(0, 3).map((e) => e.tagName.toLowerCase() + '.' + e.className)
      return { scroll: document.documentElement.scrollWidth - w, bad }
    })
    if (over.scroll > 1) problems.push(`[${name}] rolagem horizontal de ${over.scroll}px`)
    if (over.bad.length) problems.push(`[${name}] elementos além da borda: ${over.bad.join(', ')}`)
  }
  // Fluxo do cadastro de filamento: busca de cor, nome gerado, último preço, "+" com cadastro rápido e data.
  const ok = (cond, msg) => { if (!cond) problems.push(`[${s.n}] fluxo filamento: ${msg}`) }
  const overflow = () => page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)
  await page.goto(base + '#/filamentos'); await page.reload(); await page.waitForTimeout(300)
  await page.fill('#f-cor', 'preto fo')
  await page.waitForSelector('[role=listbox] [role=option]')
  ok((await page.textContent('[role=listbox] [role=option]')) === 'Preto Fosco', 'busca "preto fo" não trouxe Preto Fosco primeiro')
  ok((await overflow()) <= 1, 'lista de sugestões causou rolagem horizontal')
  await page.screenshot({ path: `${OUT}/${s.n}-fluxo-1-busca-cor.png`, fullPage: true })
  await page.click('[role=option]:has-text("Preto Fosco")')
  ok((await page.inputValue('#f-cor')) === 'Preto Fosco', 'cor não foi escolhida')
  await page.fill('#f-marca', 'voolt'); await page.click('[role=option]:has-text("Voolt3D")')
  ok((await page.inputValue('#f-marca')) === 'Voolt3D', 'marca não foi escolhida')
  await page.fill('#f-forn', 'fornecedor com'); await page.click('[role=option]')
  ok((await page.inputValue('#f-forn')) === 'Fornecedor com Nome Bem Comprido', 'fornecedor não foi escolhido')
  ok((await page.inputValue('#fil-name')) === 'PLA Preto Fosco Voolt3D 001', `nome gerado inesperado: ${await page.inputValue('#fil-name')}`)
  ok(/75/.test(await page.getByRole('textbox', { name: 'Preço pago no rolo', exact: true }).inputValue()), 'último preço do fornecedor não foi preenchido')
  await page.click('button[aria-label="Cadastrar: marca"]')
  await page.waitForSelector('[role=dialog]')
  ok(await page.evaluate(() => document.activeElement?.closest('[role=dialog]') !== null), 'foco não foi para a janela de cadastro')
  await page.screenshot({ path: `${OUT}/${s.n}-fluxo-2-cadastro-rapido.png` })
  await page.keyboard.press('Escape')
  ok((await page.locator('[role=dialog]').count()) === 0, 'Esc não fechou a janela')
  await page.click('button[aria-label="Cadastrar: marca"]')
  await page.fill('[role=dialog] input', 'minha marca nova'); await page.keyboard.press('Enter')
  await page.waitForSelector('[role=dialog]', { state: 'detached' })
  ok((await page.inputValue('#f-marca')) === 'Minha Marca Nova', `cadastro rápido não escolheu a marca: ${await page.inputValue('#f-marca')}`)
  // Calendário do app: abril tem 30 dias; escolhe 28/04/2025 no calendário.
  await page.click('button[aria-label="Abrir calendário: Data da compra"]')
  await page.selectOption('.calpop select[aria-label="Ano"]', '2025')
  await page.selectOption('.calpop select[aria-label="Mês"]', '4')
  ok((await page.locator('.calpop .caldia:not(.fora)').count()) === 30, 'dias de abril deveriam ser 30')
  await page.click('.calpop button[aria-label="28/04/2025"]')
  await page.click('button:has-text("Salvar rolo")')
  await page.waitForSelector('text=Salvo.')
  // Padrão formulário + lista: o rolo novo pisca na lista; abrir mostra a ficha em leitura.
  const novo = page.locator('.lateral-item', { hasText: 'PLA Preto Fosco Minha Marca Nova 001' })
  ok(await novo.count() === 1, 'rolo salvo não apareceu na lista com o nome gerado')
  ok(await page.locator('.lateral li.pisca').count() === 1, 'rolo salvo não ficou em destaque na lista')
  await novo.click(); await page.waitForTimeout(200)
  ok(await page.locator('.ficha dd', { hasText: '28/04/2025' }).count() === 1, `data salva inesperada`)
  await page.screenshot({ path: `${OUT}/${s.n}-fluxo-3-salvo.png`, fullPage: true })
  ok((await overflow()) <= 1, 'tela após salvar com rolagem horizontal')
  ok(await page.locator('.vig-agora').count() >= 1, 'ficha sem "Preço vale" do rolo em vigor')

  // O que falta com clique até o campo: cadastro (salvar vazio) e Calculadora (campo apagado).
  const foco = () => page.evaluate(() => document.activeElement?.id ?? '')
  await page.goto(base + '#/fornecedores'); await page.waitForTimeout(200)
  await page.click('button:has-text("Salvar fornecedor")'); await page.waitForTimeout(600)
  ok(await page.locator('.faltas button').count() === 1, 'cadastro vazio não mostrou o que falta')
  ok((await foco()) === 'forn-name', `salvar vazio não levou ao campo Nome (foco: ${await foco()})`)
  ok(await page.locator('#forn-name').evaluate((e) => e.closest('.input').classList.contains('missing')), 'campo Nome não ficou em laranja')
  await page.fill('#forn-name', 'Loja X')
  ok(await page.locator('.faltas').count() === 0, 'lista do que falta não sumiu ao corrigir')
  await page.goto(base + '#/calculadora'); await page.evaluate(() => localStorage.setItem('makercusto:modo', 'avancado')); await page.reload(); await page.waitForTimeout(300)
  await page.fill('#calc-pricePerKg', ''); await page.fill('#calc-hours', '0'); await page.fill('input[aria-label$="minutos"]', '0'); await page.fill('input[aria-label$="segundos"]', '0')
  await page.locator('#calc-printerPrice').focus()
  const btn = page.locator('.faltas button:visible').filter({ hasText: 'Tempo de impressão' })
  ok(await btn.count() === 1, 'Calculadora não listou o tempo que falta')
  if (await btn.count()) { await btn.click(); await page.waitForTimeout(700); ok((await foco()) === 'calc-hours', `clique não levou ao tempo (foco: ${await foco()})`) }
  await page.screenshot({ path: `${OUT}/${s.n}-fluxo-4-o-que-falta.png`, fullPage: true })
  // Tab pula de campo em campo, sem parar no "i" nem no "+" (no Básico: no Avançado o material é a caixa por cor).
  await page.click('[role=tab]:has-text("Básico")'); await page.waitForTimeout(200)
  await page.locator('#calc-grams').focus(); await page.keyboard.press('Tab')
  ok((await foco()) === 'calc-pricePerKg', `Tab do peso não foi ao preço (foco: ${await foco()})`)
  await page.keyboard.press('Tab')
  ok(await page.evaluate(() => document.activeElement?.tagName) === 'SELECT', 'Tab do preço não foi ao filamento cadastrado')
  await page.keyboard.press('Shift+Tab')
  ok((await foco()) === 'calc-pricePerKg', 'Shift+Tab não voltou ao preço')
  await page.keyboard.press('Alt+KeyI'); await page.waitForTimeout(150)
  ok(await page.locator('[role=tooltip]').count() === 1, 'Option/Alt+I não abriu a ajuda do campo')
  await page.keyboard.press('Alt+KeyI'); await page.waitForTimeout(150)
  ok(await page.locator('[role=tooltip]').count() === 0, 'Option/Alt+I de novo não fechou a ajuda')
  ok(await page.locator('.start .importg button.importgrande').count() === 1, 'botão Importar G-code não está no topo da Calculadora')
  // Cadastro rápido em janela: salvar vazio mostra o que falta e leva ao campo.
  await page.click('button[aria-label="Cadastrar novo filamento"]'); await page.waitForSelector('[role=dialog]')
  await page.click('[role=dialog] button[type=submit]'); await page.waitForTimeout(600)
  ok(await page.locator('[role=dialog] .faltas button').count() === 2, `janela não listou nome e preço (${await page.locator('[role=dialog] .faltas button').count()})`)
  ok(/-name$/.test(await foco()), `janela não levou ao Nome (foco: ${await foco()})`)
  await page.screenshot({ path: `${OUT}/${s.n}-fluxo-5-janela-falta.png` })
  await page.keyboard.press('Escape')
  await page.goto(base + '#/fornecedores'); await page.waitForTimeout(200)
  await page.locator('#forn-end-cidade').focus(); await page.keyboard.press('Tab')
  ok(await page.evaluate(() => document.activeElement?.textContent) === 'Salvar fornecedor', 'Tab do último campo não chegou ao Salvar')
  ok((await overflow()) <= 1, 'lista do que falta causou rolagem horizontal')
  // Teste guiado (QA): marcar, escrever observação, salvar e continuar lá depois de recarregar (sem conta: neste navegador).
  await page.goto(base + '#/qa'); await page.waitForTimeout(300)
  await page.click('button:has-text("Teste guiado")'); await page.waitForTimeout(200) // a Área do dono abre em Tarefas
  await page.locator('.qasecao .qaok').first().click()
  await page.locator('.qasecao .qafalhou').nth(1).click()
  await page.locator('.qasecao textarea').first().fill('Botão cortado no iPad')
  await page.locator('.qasecao button:has-text("Salvar observação")').first().click(); await page.waitForTimeout(200)
  await page.reload(); await page.waitForTimeout(300)
  await page.click('button:has-text("Teste guiado")'); await page.waitForTimeout(200) // a Área do dono abre em Tarefas
  ok(await page.locator('.qasecao .qaok[aria-pressed=true]').count() === 1, 'QA: "Funcionou" não ficou salvo')
  ok((await page.locator('.qasecao textarea').first().inputValue()) === 'Botão cortado no iPad', 'QA: observação não ficou salva')
  await page.click('.qafiltro button:has-text("Com problema")')
  ok(await page.locator('.qasecao .qaitem').count() === 1, 'QA: filtro "Com problema" não mostrou só o item')
  await page.screenshot({ path: `${OUT}/${s.n}-fluxo-6-qa.png`, fullPage: true })
  ok((await overflow()) <= 1, 'QA com rolagem horizontal')
  // Clientes, pedidos e produtos prontos: fluxo completo sem conta.
  await page.goto(base + '#/clientes'); await page.waitForTimeout(200)
  await page.fill('#cli-nome', 'ana souza'); await page.fill('#cli-telefone', '(43) 99999-0000')
  await page.click('button:has-text("Salvar cliente")'); await page.waitForTimeout(200)
  await page.locator('.lateral-item', { hasText: 'Ana Souza' }).click(); await page.waitForTimeout(200)
  ok(await page.locator('.ficha a[href^="https://wa.me/5543999990000"]').count() === 1, 'cliente: link de WhatsApp não apareceu na ficha')
  await page.goto(base + '#/prontos'); await page.waitForTimeout(200)
  await page.fill('#pronto-nome', 'Chaveiro Azul'); await page.fill('#pronto-qtd', '5'); await page.fill('#pronto-custo', '3'); await page.fill('#pronto-preco', '15')
  await page.click('button:has-text("Salvar produto pronto")'); await page.waitForTimeout(200)
  await page.screenshot({ path: `${OUT}/${s.n}-fluxo-7-prontos.png`, fullPage: true })
  await page.goto(base + '#/pedidos'); await page.waitForTimeout(200)
  await page.click('button:has-text("Salvar pedido")'); await page.waitForTimeout(500)
  ok(await page.locator('#ped-form .faltas button').count() >= 2, 'pedido vazio não mostrou o que falta')
  await page.fill('#ped-cliente', 'ana'); await page.click('[role=option]:has-text("Ana Souza")')
  await page.fill('#ped-item-0-nome', 'Chaveiro Azul'); await page.fill('#ped-item-0-qtd', '8'); await page.fill('#ped-item-0-preco', '15'); await page.fill('#ped-item-0-custo', '3')
  await page.fill('#ped-recebido', '50')
  await page.screenshot({ path: `${OUT}/${s.n}-fluxo-8-pedido-form.png`, fullPage: true })
  await page.click('button:has-text("Salvar pedido")'); await page.waitForTimeout(300)
  // Padrão formulário + lista: o pedido entra na lista ao lado; abrir mostra a ficha com as ações.
  ok(await page.locator('.lateral-item').count() === 1, 'pedido salvo não apareceu na lista')
  ok(/120,00/.test(await page.locator('.lateral-item').first().textContent()), 'total do pedido errado (8 × 15)')
  ok(/70,00/.test(await page.locator('.lateral-item').first().textContent()), 'a receber errado (120 - 50)')
  await page.locator('.lateral-item').first().click(); await page.waitForTimeout(200)
  for (const v of ['Começar a produzir', 'Marcar pronto', 'Entregar']) { const b = page.locator('.ficha button', { hasText: v }); if (await b.count()) { await b.first().click(); await page.waitForTimeout(250) } }
  ok(await page.locator('[role=dialog]').count() === 1, 'ao entregar, não ofereceu tirar do estoque de prontos')
  if (await page.locator('[role=dialog]').count()) { await page.click('[role=dialog] button:has-text("Tirar do estoque")'); await page.waitForTimeout(300) }
  ok(/5 Chaveiro Azul/.test((await page.locator('.ficha').textContent()) ?? ''), 'baixa do estoque de prontos não ficou registrada no pedido')
  await page.screenshot({ path: `${OUT}/${s.n}-fluxo-9-pedido-entregue.png`, fullPage: true })
  await page.goto(base + '#/prontos'); await page.waitForTimeout(200)
  ok(await page.evaluate(() => JSON.parse(localStorage.getItem('makercusto:prontos') ?? '[]').find((p) => p.nome === 'Chaveiro Azul')?.qtd) === 0, 'estoque de prontos não baixou para 0')
  ok((await overflow()) <= 1, 'pedidos/prontos com rolagem horizontal')
  // Canais: onde vender (preço por canal e zona morta) e taxas no pedido.
  await page.goto(base + '#/canais'); await page.waitForTimeout(250)
  ok(await page.locator('#painel-onde tbody tr, #painel-onde .stack > *').count() >= 5 || (await page.locator('#painel-onde').textContent()).includes('Shopee'), 'onde vender não listou os canais')
  await page.getByRole('textbox', { name: 'Testar um preço (opcional)' }).fill('82')
  await page.waitForTimeout(150)
  ok(/zona morta até R\$\s?87,77/.test(await page.locator('#painel-onde').textContent()), 'onde vender não avisou a zona morta da Shopee a R$ 82')
  await page.screenshot({ path: `${OUT}/${s.n}-fluxo-11-onde-vender.png`, fullPage: true })
  ok((await overflow()) <= 1, 'onde vender com rolagem horizontal')
  await page.goto(base + '#/pedidos'); await page.waitForTimeout(200)
  await page.selectOption('#ped-canal', { label: 'Shopee' })
  await page.fill('#ped-cliente', 'Bia'); await page.fill('#ped-item-0-nome', 'Chaveiro'); await page.fill('#ped-item-0-qtd', '3'); await page.fill('#ped-item-0-preco', '30')
  ok(/Taxas do canal \(Shopee\)[\s\S]*31,50/.test(await page.locator('.pedtotais').textContent()), 'pedido na Shopee não mostrou as taxas (3 × R$ 10,50)')
  await page.screenshot({ path: `${OUT}/${s.n}-fluxo-12-pedido-shopee.png`, fullPage: true })
  // Produção registrada coloca as peças em Produtos prontos; desfazer tira.
  const qtdPronto = () => page.evaluate(() => JSON.parse(localStorage.getItem('makercusto:prontos') ?? '[]').find((p) => p.nome === 'Chaveiro Azul')?.qtd)
  await page.goto(base + '#/painel'); await page.waitForTimeout(200)
  await page.click('[role=tab]:has-text("Produção")'); await page.waitForTimeout(150)
  await page.selectOption('select[aria-label="Trabalho"], [data-tab="producao"] select >> nth=0', { label: 'Chaveiro azul' }).catch(() => {})
  await page.click('button:has-text("Registrei esta produção")'); await page.waitForSelector('[role=dialog]')
  ok(await page.locator('[role=dialog] legend:has-text("Produtos prontos")').count() === 1, 'registrar produção não ofereceu Produtos prontos')
  await page.screenshot({ path: `${OUT}/${s.n}-fluxo-10-registrar-producao.png` })
  const antes = await qtdPronto()
  await page.click('[role=dialog] button:has-text("Confirmar")'); await page.waitForTimeout(300)
  const depois = await qtdPronto()
  ok(typeof depois === 'number' && depois > (antes ?? 0), `peças não entraram em Produtos prontos (${antes} → ${depois})`)
  await page.click('summary:has-text("Produções registradas")')
  await page.locator('details.adj button[aria-label^="Desfazer"]').first().click(); await page.locator('[role=dialog] button:has-text("Desfazer")').click(); await page.waitForTimeout(300)
  ok((await qtdPronto()) === (antes ?? 0), 'desfazer não tirou as peças de Produtos prontos')
  // Consignação: canais sugeridos gravados, remessa sai de Produtos prontos, acerto devolve e vira pedido entregue.
  const ls = (k) => page.evaluate((k) => JSON.parse(localStorage.getItem(k) ?? '[]'), k)
  await page.goto(base + '#/canais'); await page.waitForTimeout(200)
  await page.click('[role=tab]:has-text("Meus canais")')
  await page.click('button:has-text("Adicionar os sugeridos")'); await page.waitForTimeout(300)
  ok((await ls('makercusto:canais')).length === 5, `canais sugeridos não ficaram todos gravados (${(await ls('makercusto:canais')).length})`)
  await page.goto(base + '#/prontos'); await page.waitForTimeout(200)
  await page.fill('#pronto-nome', 'Vaso Lua'); await page.fill('#pronto-qtd', '10'); await page.fill('#pronto-custo', '12'); await page.fill('#pronto-preco', '50')
  await page.click('button:has-text("Salvar produto pronto")'); await page.waitForTimeout(200)
  await page.goto(base + '#/consignacao'); await page.waitForTimeout(200)
  await page.selectOption('#cons-loja', { index: 1 })
  await page.selectOption('#cons-item-0-nome', { label: 'Vaso Lua (10 prontos)' })
  await page.fill('#cons-item-0-qtd', '6')
  await page.click('button:has-text("Salvar remessa")'); await page.waitForTimeout(300)
  const qVaso = async () => (await ls('makercusto:prontos')).find((p) => p.nome === 'Vaso Lua')?.qtd
  ok((await qVaso()) === 4, `remessa não tirou do estoque (${await qVaso()})`)
  ok(await page.locator('.lateral li.pisca').count() === 1, 'remessa salva não ficou em destaque na lista')
  await page.locator('.lateral-item').first().click(); await page.waitForTimeout(200)
  await page.click('button:has-text("Fazer acerto")'); await page.waitForSelector('[role=dialog]')
  await page.locator('[role=dialog] input').nth(0).fill('3'); await page.locator('[role=dialog] input').nth(1).fill('1')
  ok(/Você recebe\s*R\$\s?90,00/.test(await page.locator('[role=dialog]').textContent()), 'acerto não calculou R$ 90 (3 × R$ 50 menos 40%)')
  await page.screenshot({ path: `${OUT}/${s.n}-fluxo-13-acerto.png` })
  await page.click('[role=dialog] button:has-text("Confirmar acerto")'); await page.waitForTimeout(400)
  ok((await qVaso()) === 5, `devolução não voltou ao estoque (${await qVaso()})`)
  const pedAcerto = (await ls('makercusto:pedidos')).find((p) => p.obs.startsWith('Acerto da consignação'))
  ok(pedAcerto && pedAcerto.status === 'entregue' && pedAcerto.taxaCents === 6000, 'acerto não virou pedido entregue com a comissão da loja')
  await page.screenshot({ path: `${OUT}/${s.n}-fluxo-14-consignacao.png`, fullPage: true })
  ok((await overflow()) <= 1, 'consignação com rolagem horizontal')
  // Sem conta: só a calculadora (sem salvar, sem importar); as outras telas mostram um exemplo e o botão de entrar.
  await page.evaluate(() => { localStorage.setItem('makercusto:simular-sem-conta', '1'); localStorage.removeItem('makercusto:rascunho-calculadora') })
  await page.goto(base + '#/pedidos'); await page.reload(); await page.waitForTimeout(250)
  ok(await page.locator('.bloqueada').count() === 1 && /Exemplo/.test(await page.locator('.bloqueada').textContent()), 'sem conta: pedidos não mostrou a tela de exemplo')
  ok(!(await page.locator('.bloqueada').textContent()).includes('Chaveiro Azul'), 'sem conta: a tela de exemplo mostrou dados da pessoa')
  await page.screenshot({ path: `${OUT}/${s.n}-fluxo-15-sem-conta-pedidos.png`, fullPage: true })
  await page.goto(base + '#/canais'); await page.waitForTimeout(200)
  ok(/Shopee/.test(await page.locator('.bloqueada').textContent()), 'sem conta: canais não mostrou o exemplo calculado')
  await page.goto(base + '#/calculadora'); await page.waitForTimeout(250)
  ok(await page.locator('button:has-text("Importar G-code")').count() === 0, 'sem conta: a calculadora ainda mostra Importar G-code')
  ok(await page.locator('button:has-text("Salvar como")').count() === 0, 'sem conta: a calculadora ainda deixa salvar')
  ok(await page.locator('.chamadaconta').count() >= 1, 'sem conta: faltou o convite para entrar no lugar do salvar')
  // O cálculo feito sem conta continua depois de recarregar (volta do login do Google).
  await page.fill('#calc-grams', '77'); await page.reload(); await page.waitForTimeout(250)
  ok(await page.inputValue('#calc-grams') === '77', 'o cálculo sem conta se perdeu ao recarregar')
  await page.click('[role=tab]:has-text("Básico")'); await page.waitForTimeout(150)
  ok(await page.locator('.chamadaavancado').count() === 1, 'básico: faltou o quadro do que o Avançado traz')
  await page.screenshot({ path: `${OUT}/${s.n}-fluxo-25-basico-chamada-avancado.png`, fullPage: true })
  await page.screenshot({ path: `${OUT}/${s.n}-fluxo-16-sem-conta-calculadora.png`, fullPage: true })
  ok((await overflow()) <= 1, 'sem conta com rolagem horizontal')
  await page.evaluate(() => localStorage.removeItem('makercusto:simular-sem-conta'))
  // Plano Grátis (simulado): pedidos travados com o plano que libera, painel só no resumo, calculadora sem G-code.
  await page.evaluate(() => localStorage.setItem('makercusto:simular-plano', 'gratis'))
  await page.goto(base + '#/pedidos'); await page.reload(); await page.waitForTimeout(250)
  ok(/Disponível no plano Pro/.test(await page.locator('main').textContent()), 'plano Grátis: pedidos não mostrou "Disponível no plano Pro"')
  await page.goto(base + '#/estoque'); await page.waitForTimeout(200)
  ok(/Disponível no plano Comunidade/.test(await page.locator('main').textContent()), 'plano Grátis: estoque não travou')
  await page.goto(base + '#/calculadora'); await page.waitForTimeout(200)
  ok(await page.locator('button:has-text("Importar G-code")').count() === 0 && /plano Comunidade/.test(await page.locator('.start').textContent()), 'plano Grátis: calculadora ainda importa G-code')
  await page.goto(base + '#/painel'); await page.waitForTimeout(200)
  await page.click('[role=tab]:has-text("Produção")')
  ok(/Disponível no plano Comunidade/.test(await page.locator('#painel-producao').textContent()), 'plano Grátis: painel Produção não travou')
  await page.goto(base + '#/planos'); await page.waitForTimeout(200)
  ok(/Seu plano: Grátis/.test(await page.locator('main').textContent()), 'tela Planos não mostrou o plano atual')
  await page.screenshot({ path: `${OUT}/${s.n}-fluxo-17-planos.png`, fullPage: true })
  ok((await overflow()) <= 1, 'planos com rolagem horizontal')
  await page.evaluate(() => localStorage.removeItem('makercusto:simular-plano'))
  // Avisos da cobrança (simulados): teste acabando, vence em 2 dias (Pix), atrasada e cancelada.
  for (const [sim, esperado, n] of [['teste', 'Comunidade: faltam 3 dias', 18], ['vence', 'vence em 2 dias', 19], ['atrasada', 'Pagamento pendente', 20], ['cancelada', 'Assinatura cancelada', 21]]) {
    await page.evaluate((v) => localStorage.setItem('makercusto:simular-cobranca', v), sim)
    await page.goto(base + '#/planos'); await page.reload(); await page.waitForTimeout(250)
    ok(new RegExp(esperado).test((await page.locator('.avisoplano').textContent().catch(() => '')) ?? ''), `cobrança ${sim}: aviso do topo não mostrou "${esperado}"`)
    if (sim !== 'teste') ok(await page.locator('.minhaassinatura').count() === 1, `cobrança ${sim}: faltou Minha assinatura`)
    await page.screenshot({ path: `${OUT}/${s.n}-fluxo-${n}-cobranca-${sim}.png`, fullPage: true })
    ok((await overflow()) <= 1, `cobrança ${sim} com rolagem horizontal`)
  }
  await page.evaluate(() => localStorage.removeItem('makercusto:simular-cobranca'))
  // Fundadores (simulados): vagas livres, na lista de espera e já fundador (selo).
  for (const [sim, esperado, n] of [['livre', 'Restam 37 vagas', 22], ['lista', 'posição 3', 23], ['fundador', 'Você é Fundador', 24]]) {
    await page.evaluate((v) => localStorage.setItem('makercusto:simular-fundador', v), sim)
    await page.goto(base + '#/planos'); await page.reload(); await page.waitForTimeout(250)
    ok(new RegExp(esperado).test((await page.locator('.fundadores').textContent()) ?? ''), `fundadores ${sim}: não mostrou "${esperado}"`)
    await page.locator('.fundadores').screenshot({ path: `${OUT}/${s.n}-fluxo-${n}-fundadores-${sim}.png` })
    ok((await overflow()) <= 1, `fundadores ${sim} com rolagem horizontal`)
  }
  await page.evaluate(() => localStorage.removeItem('makercusto:simular-fundador'))
  await ctx.close()
}
await browser.close(); server.kill()
if (problems.length) { console.log('PROBLEMAS:\n' + problems.join('\n')); process.exit(1) }
console.log(`OK: ${sizes.length * routes.length} capturas em ${OUT}/, sem rolagem horizontal nem erros de console.`)
