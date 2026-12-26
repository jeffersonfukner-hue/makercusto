// Ficha de impressão (13/12/2026, aprovada pelo dono): a configuração que o fatiador grava no fim do G-code
// (bloco CONFIG_BLOCK no Orca, Anycubic Slicer Next, Bambu Studio; "prusaslicer_config" no PrusaSlicer).
// Serve para repetir a impressão igual sem abrir o fatiador. Função pura, com teste (arquivo real do dono).
// Guardada dentro da parte do produto (produtos.entrada, jsonb): não precisa de coluna nova.

export interface FichaImpressao { v: 1; dados: Record<string, string>; ajustados: string[] }

type Campo = { chave: string; rotulo: string; de: string[]; un?: string; traduz?: Record<string, string>; porSlot?: boolean }

const SIM_NAO = { '0': 'Desligado', '1': 'Ligado', false: 'Desligado', true: 'Ligado' } as Record<string, string>
const CAMPOS: { titulo: string; campos: Campo[] }[] = [
  { titulo: 'Perfis', campos: [
    { chave: 'perfil', rotulo: 'Perfil de impressão', de: ['print_settings_id'] },
    { chave: 'filamento', rotulo: 'Perfil do filamento', de: ['filament_settings_id'], porSlot: true },
    { chave: 'impressora', rotulo: 'Impressora', de: ['printer_settings_id', 'printer_model'] },
    { chave: 'bico', rotulo: 'Bico', de: ['nozzle_diameter'], un: 'mm', porSlot: true },
    { chave: 'placa', rotulo: 'Mesa', de: ['curr_bed_type'], traduz: { 'Textured PEI Plate': 'PEI texturizada', 'Cool Plate': 'Fria (Cool Plate)', 'Engineering Plate': 'Engineering', 'High Temp Plate': 'Alta temperatura', 'Smooth PEI Plate': 'PEI lisa' } },
  ] },
  { titulo: 'Qualidade', campos: [
    { chave: 'camada', rotulo: 'Altura de camada', de: ['layer_height'], un: 'mm' },
    { chave: 'camada1', rotulo: 'Primeira camada', de: ['initial_layer_print_height', 'first_layer_height'], un: 'mm' },
    { chave: 'linha', rotulo: 'Largura de linha', de: ['line_width', 'extrusion_width'], un: 'mm' },
    { chave: 'gerador', rotulo: 'Tipo de parede', de: ['wall_generator', 'perimeter_generator'], traduz: { arachne: 'Arachne', classic: 'Clássico' } },
    { chave: 'costura', rotulo: 'Costura', de: ['seam_position'], traduz: { aligned: 'Alinhada', nearest: 'Mais próxima', random: 'Aleatória', back: 'Atrás', rear: 'Atrás' } },
    { chave: 'ferro', rotulo: 'Passar ferro', de: ['ironing_type'], traduz: { 'no ironing': 'Não', top: 'Só no topo', topmost: 'Só na última camada', solid: 'Todas as superfícies sólidas' } },
  ] },
  { titulo: 'Resistência', campos: [
    { chave: 'paredes', rotulo: 'Número de paredes', de: ['wall_loops', 'perimeters'] },
    { chave: 'topo', rotulo: 'Camadas de topo', de: ['top_shell_layers', 'top_solid_layers'] },
    { chave: 'base', rotulo: 'Camadas de base', de: ['bottom_shell_layers', 'bottom_solid_layers'] },
    { chave: 'preench', rotulo: 'Preenchimento', de: ['sparse_infill_density', 'fill_density'] },
    { chave: 'padrao', rotulo: 'Padrão do preenchimento', de: ['sparse_infill_pattern', 'fill_pattern'], traduz: { grid: 'Grade', gyroid: 'Giroide', rectilinear: 'Retilíneo', honeycomb: 'Colmeia', cubic: 'Cúbico', triangles: 'Triângulos', line: 'Linhas', zigzag: 'Zigue-zague', crosshatch: 'Cruzado', adaptivecubic: 'Cúbico adaptativo', lightning: 'Relâmpago' } },
  ] },
  { titulo: 'Velocidade', campos: [
    { chave: 'vExt', rotulo: 'Parede externa', de: ['outer_wall_speed', 'external_perimeter_speed'], un: 'mm/s' },
    { chave: 'vInt', rotulo: 'Parede interna', de: ['inner_wall_speed', 'perimeter_speed'], un: 'mm/s' },
    { chave: 'vPreench', rotulo: 'Preenchimento', de: ['sparse_infill_speed', 'infill_speed'], un: 'mm/s' },
    { chave: 'vTopo', rotulo: 'Superfície de topo', de: ['top_surface_speed', 'top_solid_infill_speed'], un: 'mm/s' },
    { chave: 'v1', rotulo: 'Primeira camada', de: ['initial_layer_speed', 'first_layer_speed'], un: 'mm/s' },
    { chave: 'vPonte', rotulo: 'Pontes', de: ['bridge_speed'], un: 'mm/s' },
  ] },
  { titulo: 'Temperatura', campos: [
    { chave: 'tBico', rotulo: 'Bico', de: ['nozzle_temperature', 'temperature'], un: '°C', porSlot: true },
    { chave: 'tBico1', rotulo: 'Bico na 1ª camada', de: ['nozzle_temperature_initial_layer', 'first_layer_temperature'], un: '°C', porSlot: true },
    { chave: 'tMesa', rotulo: 'Mesa', de: ['@mesa', 'bed_temperature'], un: '°C', porSlot: true },
    { chave: 'ventMin', rotulo: 'Ventoinha mínima', de: ['fan_min_speed', 'min_fan_speed'], un: '%', porSlot: true },
    { chave: 'ventMax', rotulo: 'Ventoinha máxima', de: ['fan_max_speed', 'max_fan_speed'], un: '%', porSlot: true },
  ] },
  { titulo: 'Suporte, aderência e retração', campos: [
    { chave: 'suporte', rotulo: 'Suporte', de: ['enable_support', 'support_material'], traduz: SIM_NAO },
    { chave: 'tipoSuporte', rotulo: 'Tipo de suporte', de: ['support_type'], traduz: { 'tree(auto)': 'Árvore (automático)', 'normal(auto)': 'Normal (automático)', 'tree(manual)': 'Árvore (manual)', 'normal(manual)': 'Normal (manual)' } },
    { chave: 'brim', rotulo: 'Brim', de: ['brim_type'], traduz: { auto_brim: 'Automático', no_brim: 'Sem brim', outer_only: 'Só por fora', inner_only: 'Só por dentro', outer_and_inner: 'Por fora e por dentro', brim_ears: 'Orelhas' } },
    { chave: 'retracao', rotulo: 'Retração', de: ['retraction_length', 'retract_length'], un: 'mm', porSlot: true },
    { chave: 'zhop', rotulo: 'Z-hop', de: ['z_hop', 'retract_lift'], un: 'mm', porSlot: true },
  ] },
  { titulo: 'Tempo estimado', campos: [
    { chave: 'tempoNormal', rotulo: 'Modo normal', de: ['@tempo normal'] },
    { chave: 'tempoSilencioso', rotulo: 'Modo silencioso', de: ['@tempo silent'] },
    { chave: 'tempoEsporte', rotulo: 'Modo esporte', de: ['@tempo sport'] },
  ] },
]
export const GRUPOS_FICHA = CAMPOS.map((g) => ({ titulo: g.titulo, campos: g.campos.map(({ chave, rotulo }) => ({ chave, rotulo })) }))
// Na lista do que foi ajustado, velocidade e temperatura levam o nome do grupo ("Bico" sozinho confunde).
const ROTULO_POR_CHAVE_FATIADOR = new Map(CAMPOS.flatMap((g) => g.campos.flatMap((c) => c.de.map((k) => [k, ['Velocidade', 'Temperatura'].includes(g.titulo) ? `${g.titulo}: ${c.rotulo.toLowerCase()}` : c.rotulo] as const))))
// Ajustes comuns que não estão na ficha, mas aparecem na lista do que foi mudado no perfil.
const OUTROS_ROTULOS: Record<string, string> = { initial_layer_line_width: 'Largura da 1ª camada', fan_max_speed_HS: 'Ventoinha máxima', fan_min_speed_HS: 'Ventoinha mínima',
  nozzle_temperature_HS: 'Temperatura: bico', nozzle_temperature_initial_layer_HS: 'Temperatura: bico na 1ª camada', filament_flow_ratio: 'Fluxo do filamento', filament_max_volumetric_speed: 'Fluxo máximo',
  reduce_crossing_wall: 'Evitar cruzar paredes', enable_overhang_speed: 'Velocidade em balanço', filament_retraction_length: 'Retração do filamento', filament_z_hop: 'Z-hop do filamento' }
const PLACA: Record<string, string> = { 'Textured PEI Plate': 'textured_plate_temp', 'Cool Plate': 'cool_plate_temp', 'Engineering Plate': 'eng_plate_temp', 'High Temp Plate': 'hot_plate_temp', 'Smooth PEI Plate': 'hot_plate_temp' }

/** Lê a ficha do fim do G-code. `slot`: índice do filamento usado (para os valores que vêm um por slot). */
export function lerFicha(texto: string, slot = 0): FichaImpressao | null {
  let i = texto.lastIndexOf('CONFIG_BLOCK_START')
  if (i < 0) i = texto.lastIndexOf('prusaslicer_config = begin')
  const trecho = i >= 0 ? texto.slice(i) : texto.slice(-120_000)
  const cfg = new Map<string, string>()
  for (const l of trecho.split('\n')) { const m = /^; ([A-Za-z0-9_]+) = (.*)$/.exec(l.trimEnd()); if (m) cfg.set(m[1], m[2].trim()) }
  // Tempos dos modos: ficam um pouco antes do bloco.
  const tempos = texto.slice(Math.max(0, (i >= 0 ? i : texto.length) - 6000), i >= 0 ? i : texto.length)
  for (const [modo] of [['normal'], ['silent'], ['sport']]) {
    const m = new RegExp(`^; estimated printing time \\(${modo} mode\\) = (.+)$`, 'm').exec(tempos)
    if (m) cfg.set(`@tempo ${modo}`, m[1].trim())
  }
  const placa = cfg.get('curr_bed_type')
  if (placa && PLACA[placa] && cfg.has(PLACA[placa])) cfg.set('@mesa', cfg.get(PLACA[placa])!)
  if (!cfg.has('layer_height') && !cfg.has('print_settings_id')) return null
  const dados: Record<string, string> = {}
  for (const g of CAMPOS) for (const c of g.campos) {
    const k = c.de.find((x) => cfg.has(x)); if (!k) continue
    let v = cfg.get(k)!
    if (c.porSlot) { const partes = v.split(/[;,]/).map((x) => x.trim()); v = partes[slot] ?? partes[0] }
    v = v.replace(/^"|"$/g, '').trim()
    if (!v) continue
    if (c.traduz) v = c.traduz[v] ?? v
    if (c.un && /^-?\d+(\.\d+)?$/.test(v)) v = `${v.replace('.', ',')} ${c.un}`
    dados[c.chave] = v
  }
  // O bloco de configuração é o geral do arquivo: ajuste feito só em uma peça não aparece nele. O brim dá para ver no próprio G-code.
  if (dados.brim === 'Sem brim' && /^;\s?(?:TYPE:|FEATURE: )Brim\s*$/m.test(texto)) dados.brim = 'Com brim (ajustado na peça)'
  const ajustados = [...new Set((cfg.get('different_settings_to_system') ?? '').split(';').map((x) => x.trim()).filter(Boolean)
    .map((k) => ROTULO_POR_CHAVE_FATIADOR.get(k) ?? OUTROS_ROTULOS[k] ?? '').filter(Boolean))]
  return { v: 1, dados, ajustados }
}

/** O que mudou de uma ficha para outra (para comparar versões). */
export function diferencasFicha(a: FichaImpressao, b: FichaImpressao): { rotulo: string; antes: string; depois: string }[] {
  return GRUPOS_FICHA.flatMap((g) => g.campos).filter((c) => !c.chave.startsWith('tempo') && (a.dados[c.chave] ?? '') !== (b.dados[c.chave] ?? ''))
    .map((c) => ({ rotulo: c.rotulo, antes: a.dados[c.chave] ?? '—', depois: b.dados[c.chave] ?? '—' }))
}
