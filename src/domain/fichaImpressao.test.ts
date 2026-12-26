import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { diferencasFicha, lerFicha } from './fichaImpressao'
import { namesFromFile } from './gcode'

// Começo e fim de um G-code real do dono (Anycubic Slicer Next 2.0, Kobra X, PETG no slot 3), sem os movimentos.
const real = readFileSync(new URL('./__fixtures__/anycubic-kobra-x-petg.gcode', import.meta.url), 'utf8')

describe('ficha de impressão lida do G-code', () => {
  it('lê o arquivo real do Anycubic Slicer Next', () => {
    const f = lerFicha(real, 2)!
    expect(f.dados).toMatchObject({
      perfil: '0.20mm Standard @Anycubic Kobra X 0.4 nozzle', filamento: 'Masterprint PETG v2', impressora: 'Anycubic Kobra X 0.4 nozzle', bico: '0,4 mm', placa: 'PEI texturizada',
      camada: '0,2 mm', camada1: '0,2 mm', linha: '0,42 mm', gerador: 'Arachne', costura: 'Alinhada',
      paredes: '2', topo: '5', base: '3', preench: '15%', padrao: 'Grade',
      vExt: '200 mm/s', vInt: '300 mm/s', vPreench: '300 mm/s', vTopo: '200 mm/s', v1: '50 mm/s', vPonte: '30 mm/s',
      tBico: '230 °C', tBico1: '235 °C', tMesa: '75 °C', ventMin: '20 %', ventMax: '40 %',
      suporte: 'Desligado', tipoSuporte: 'Árvore (automático)', brim: 'Automático', retracao: '0,8 mm', zhop: '0,4 mm',
      tempoNormal: '3h 29m 57s', tempoSilencioso: '5h 37m 14s', tempoEsporte: '3h 5m 56s',
    })
    expect(f.ajustados).toEqual(expect.arrayContaining(['Largura da 1ª camada', 'Tipo de parede', 'Ventoinha máxima', 'Temperatura: bico na 1ª camada']))
  })
  it('vê o brim ligado só na peça, que a configuração geral não mostra', () => {
    const geral = '; CONFIG_BLOCK_START\n; layer_height = 0.28\n; brim_type = no_brim\n'
    expect(lerFicha(geral)!.dados.brim).toBe('Sem brim')
    expect(lerFicha(';TYPE:Brim\nG1 X1 E1\n' + geral)!.dados.brim).toBe('Com brim (ajustado na peça)')
  })
  it('sem bloco de configuração, não inventa ficha', () => {
    expect(lerFicha(';TIME:3600\nG1 X1 Y1\n')).toBeNull()
  })
  it('mostra o que mudou entre duas fichas', () => {
    const a = lerFicha(real, 2)!
    const b = { ...a, dados: { ...a.dados, preench: '20%', paredes: '3', tempoNormal: '4h' } }
    expect(diferencasFicha(a, b)).toEqual([{ rotulo: 'Número de paredes', antes: '2', depois: '3' }, { rotulo: 'Preenchimento', antes: '15%', depois: '20%' }])
  })
  it('tira do nome o tempo que o fatiador põe no arquivo', () => {
    expect(namesFromFile('1213-1213-Pinehead_Gnome_Tree_Multipart_3h29m57s.gcode').part).toBe('Pinehead Gnome Tree Multipart')
    expect(namesFromFile('Chaveiro 1d2h3m.gcode').part).toBe('Chaveiro')
    expect(namesFromFile('Suporte 45m12s.gcode').part).toBe('Suporte')
  })
})
