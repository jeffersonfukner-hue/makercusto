# Tarefas do dono

Coisas que só você pode fazer para terminar o que já foi implementado. Aparecem no app em Área do dono > aba Tarefas.
Marque "Feito" quando terminar. Onde pedir link ou código, cole na anotação: o Claude lê daqui e aplica.
Para criar uma tarefa nova: um item "- [ ]" dentro de uma seção "##". Mudar o texto de uma tarefa cria outra (a resposta antiga fica guardada).

## 1. Ganhar dinheiro: afiliados
Os links entram nas dicas e em Sites úteis, sempre com aviso de que é link de afiliado.
- [ ] Mercado Livre Afiliados: cole o seu link de afiliado ou o seu ID (o Claude pesquisa como gerar os links de produto)
- [ ] Amazon Associados: cole a sua tag de afiliado (formato parecido com seunome-20)
- [ ] Meshy: cadastre-se em meshy.ai/affiliates e cole o seu link quando for aprovado (20% por 12 meses)
- [ ] Tripo AI: cadastre-se em tripo3d.ai/affiliate e cole o seu link (30% por 12 meses)
- [ ] remove.bg: cadastre-se em remove.bg/affiliate e cole o seu link (15% por venda)

## 2. Aparecer no Google
- [ ] Publicar as primeiras 5 a 10 dicas testadas (tela Dicas, botão Publicar). Só as publicadas viram página no Google
- [ ] Depois de publicar, fazer um deploy novo: as páginas das dicas são geradas no build
- [ ] Abrir uma página pública de dica (endereço /dicas/nome-da-dica/) numa aba anônima e conferir se aparece
- [ ] Google Search Console (search.google.com/search-console): adicionar o site e colar aqui o código da tag HTML de verificação
- [ ] No Search Console, enviar o sitemap: endereço do site + /sitemap.xml
- [x] Domínio makercusto.com.br: registrar no registro.br, ligar no Cloudflare Pages (Custom domains) e avisar aqui quando abrir. O Claude troca o endereço do site (VITE_SITE_URL) e as dicas passam a ser makercusto.com.br/dicas/
- [ ] Cloudflare: Add a site > makercusto.com.br > plano Free. Anotar os 2 nameservers que aparecerem
- [ ] Registro.br: no domínio, trocar os servidores DNS pelos 2 nameservers da Cloudflare (pode levar algumas horas)
- [ ] Cloudflare Pages > projeto do MakerCusto > Custom domains: adicionar makercusto.com.br e www.makercusto.com.br (www redireciona para o principal)
- [ ] Supabase > Authentication > URL Configuration: Site URL https://makercusto.com.br e incluir https://makercusto.com.br/** nas Redirect URLs (manter o .pages.dev enquanto testa)
- [ ] Google Cloud > credencial OAuth do login: incluir https://makercusto.com.br nas origens autorizadas
- [ ] Abrir makercusto.com.br, entrar com o Google e avisar aqui. Depois o Claude liga o redirecionamento do .pages.dev para o domínio

## 3. Conferir o que foi feito
- [ ] Tela Dicas com a sua conta: aparece a barra "Só você vê esta barra"? Publicar e Tirar do ar funcionam?
- [ ] Sites úteis: abrir cada fatiador e publicar os que abrirem certo
- [ ] Dentro de uma dica, o convite "Calcule grátis" leva para a calculadora?
