// 11/12/2026 (autorizado pelo dono): o endereço antigo makercusto-preview.pages.dev leva ao domínio, na mesma página.
// Só o endereço exato; os previews de branch (xxx.makercusto-preview.pages.dev) continuam abrindo para teste.
// O mesmo texto vai no <head> do index.html (o teste confere que é igual) e das páginas públicas (seo/paginas.tsx).
export const REDIRECIONA = `if(location.hostname==='makercusto-preview.pages.dev')location.replace('https://makercusto.com.br'+location.pathname+location.search+location.hash)`
