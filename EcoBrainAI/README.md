# EcoBrain.AI — Site institucional + App (Startup Explorer)

Etec Pedro Ferreira Alves
Integrantes: Enzo Miranda da Silva, Bruno da Silva Montagnoli, Raphaela Gaspar Mello, Luís Felipe Carvalho Tartarini

Site institucional (Início, Sobre, Serviços, Contato) + aplicativo protótipo
(calculadora de CO₂e, checklist de tarefas e relatório) para apoiar empresas
a medir e reduzir suas emissões de gases de efeito estufa.

## Como usar

1. Extraia o ZIP e abra `index.html` no navegador (duplo clique funciona,
   não precisa de servidor).
2. Acesse o app pelo botão **"Entrar no App"** no menu, ou direto em
   `app/app.html`.

## Landing page (index.html)

A página inicial foi redesenhada como landing page de produto B2B
(SaaS), com arquivos próprios que não interferem no app nem nas
outras páginas:

- `index.html` — estrutura: navegação, hero, benefícios, como funciona,
  prévia da plataforma, público-alvo, chamada final com formulário e rodapé.
- `assets/css/landing.css` — visual (cores, tipografia, responsivo, animações).
- `assets/js/landing.js` — menu mobile, animações, validação do formulário.
- `assets/fonts/` — fonte Inter hospedada no próprio site (licença OFL).
- `privacidade.html` e `termos.html` — textos provisórios.

Todos os números dos painéis são **ilustrativos** e estão sinalizados
como tal na página.

**Canal de contato (piloto):** hoje **não há canal de contato ativo**.
Por isso a landing usa a calculadora como ação principal, esconde os
botões "Conversar sobre um piloto" e mostra o formulário como
"Formulário de teste" (avisa antes da digitação que nada é enviado nem
salvo). Para ativar, preencha `CONTACT` no topo de
`assets/js/landing.js` com **um** canal que alguém acompanhe:
`formEndpoint` (ex.: um formulário gratuito do Formspree) ou `email`.
Os botões de piloto aparecem sozinhos, e a mensagem "Recebemos sua
mensagem" só aparece depois que o serviço confirma o envio.

## Idiomas (Português / Inglês)

O botão **EN/PT** no menu (site e app) troca todo o conteúdo entre
português e inglês. A escolha fica salva no navegador e vale para
todas as páginas e para o app.

- Os textos em **português** continuam escritos no próprio HTML.
- As traduções em **inglês** ficam em `assets/js/i18n.js` (dicionário `EN`).
  Cada texto traduzível tem um atributo `data-i18n="chave"` no HTML.
- Textos gerados pelo JavaScript usam `EB_tr('português', 'inglês')`.
- As tarefas do app têm as duas versões em `app/assets/js/tasks.js`.

Para traduzir um texto novo: coloque `data-i18n="minha.chave"` no
elemento e acrescente `'minha.chave': 'English text'` no dicionário.

## O que mudou nesta versão

Esta é uma reorganização da versão anterior do projeto — a lógica de cálculo
e a estrutura de conteúdo continuam as mesmas, mas:

- **Removida a duplicação de pastas.** Existiam `app/` e `assets/app/` com
  conteúdo quase idêntico (e já divergente). Agora só existe `app/`.
- **Removidas imagens duplicadas.** `app/assets/img/` tinha cópias dos
  mesmos arquivos de `assets/img/`; o app agora referencia as imagens do
  site direto (`../assets/img/...`), então cada foto/logo existe uma única
  vez no projeto.
- **CSS organizado com variáveis (design tokens).** Antes cada arquivo CSS
  repetia valores de cor; agora tudo (site + app) usa as variáveis
  definidas em `assets/css/tokens.css` — mudar a cor da marca em um lugar
  muda no site inteiro.
- **Bug corrigido:** carregar um projeto salvo quebrava com erro de
  JavaScript, porque o código tentava preencher um campo
  (`#cfgProjectName`) que não existe em lugar nenhum do HTML. Corrigido em
  `app/assets/js/utils.js`.
- **Bug corrigido:** a função de exportar CSV existia no código
  (`export.js`) mas nenhum botão da tela chamava ela. Agora há botões
  "Exportar CSV" e "Exportar/Imprimir PDF" na aba Relatório do app — o PDF
  usa a função de impressão do navegador (`window.print()`), sem precisar
  de nenhuma biblioteca extra.
- **Inconsistência corrigida:** o tema claro/escuro do site e do app usavam
  chaves diferentes no `localStorage` (`theme` vs `eb_theme`), então o tema
  escolhido não era lembrado ao trocar entre o site e o app. Agora os dois
  usam `eb_theme`.
- **Texto do mapa corrigido:** o popup do mapa (página Contato) dizia
  "Fatec Arthur de Azevedo de Mogi Mirim" — não bate com o nome da escola
  deste projeto. O texto foi corrigido para "Etec Pedro Ferreira Alves" em
  `assets/js/mapa.js`, mas as coordenadas do mapa continuam as mesmas do
  arquivo original — **confira se elas realmente apontam para o endereço
  certo** e ajuste se precisar (é só um comentário no topo do arquivo).
- **Visual redesenhado** para transmitir mais profissionalismo (ver seção
  abaixo), mantendo a logo e a identidade em verde e branco.
- **Todo o código foi comentado** em português, explicando o que cada
  arquivo e cada função faz — é o pedido original de vocês. Ideal para
  estudar antes da apresentação e para explicar decisões técnicas à banca.

## Segunda rodada de ajustes (visual do cabeçalho do app + logo nova)

- **Logo nova**, em SVG (`assets/img/logo.svg`) no lugar do `logo.png`
  antigo (~900 KB) — um ícone de folha vetorial, mais leve (poucos KB) e
  nítido em qualquer tamanho, do favicon ao cabeçalho. É por isso que o
  `.zip` do projeto ficou bem mais leve que a versão anterior. Também
  adicionamos o favicon (ícone da aba do navegador) em todas as páginas.
- **Cabeçalho do app reorganizado**, seguindo o feedback de que ele estava
  "feio e desorganizado":
  - Removido o botão **"← Site"**: a própria logo já leva de volta ao
    site (é o padrão em praticamente qualquer produto), então o botão
    extra era redundante.
  - O **seletor de projetos salvos** agora mostra "Nenhum projeto salvo" e
    fica desabilitado até existir pelo menos um — antes era uma caixinha
    vazia sem explicação nenhuma.
  - O botão **Excluir** virou um ícone discreto (🗑️) que só fica "ativo"
    quando um projeto está de fato selecionado — antes era um botão
    vermelho grande, sempre visível, mesmo sem nada pra excluir.
  - O **tema claro/escuro** virou um botão circular isolado à direita,
    separado por uma linha fina dos botões de ação do projeto — reflete
    que ele é uma preferência geral, não uma ação sobre o projeto atual.
  - **Corrigido um bug de responsividade** que esse redesenho introduziu:
    em telas estreitas, o cabeçalho tinha altura fixa e cortava a barra de
    ações quando ela quebrava em várias linhas. Agora a altura do
    cabeçalho se ajusta automaticamente nessas telas.

## Terceira rodada de ajustes (espaçamento, navegação e aba Tarefas)

- **Logo trocada** pela imagem enviada pelo grupo (ícone de cérebro + folha +
  circuito). Recortei só o ícone (sem o texto, que já existe separado no
  cabeçalho) num quadrado bem centralizado, então ela funciona tanto no tema
  claro quanto no escuro. Está em `assets/img/logo.png`.
- **Espaçamento do Dashboard (e de todas as abas) corrigido.** O problema:
  cada bloco (cartões de KPI, cartões de baixo) definia espaço só *entre*
  seus próprios itens, mas não *entre um bloco e o próximo* — por isso tudo
  parecia colado. Agora existe uma regra central em `app-shell.css`
  (`.tab > * + *`) que garante respiro entre qualquer bloco e o seguinte,
  em qualquer aba.
- **Botão "Novo" agora leva direto para a aba Dados** — antes limpava os
  campos mas deixava a pessoa numa aba sem nada para fazer (ex.: no
  Dashboard, olhando pra zeros). Faz mais sentido já cair onde se começa a
  preencher um projeto.
- **Botão "Recomendar Tarefas" agora leva direto para a aba Tarefas**, com
  os grupos relevantes já abertos — antes ele abria os grupos "escondido"
  (a pessoa continuava na aba Dados) e só um alerta avisava que precisava ir
  conferir manualmente.
- **Aba Tarefas reorganizada** para ficar mais fácil de entender:
  - Texto de introdução explicando como usar o checklist e citando o botão
    "Recomendar Tarefas" da aba Dados (a ligação entre as duas abas não
    estava explicada em lugar nenhum).
  - Filtro de busca/área/custo ganhou rótulos visíveis (antes eram só
    placeholders, que somem ao digitar e não têm rótulo pra quem usa leitor
    de tela).
  - Cada grupo agora mostra um **selinho colorido do nível de custo**
    (baixo/médio/alto) e um **contador "X/Y concluídas"** sempre visíveis,
    mesmo com o grupo fechado — antes só dava pra saber abrindo um por um.
  - O botão "Abrir/Fechar" virou uma seta que gira, mais compacta e comum
    em outros apps (accordions).
  - Quando o filtro não encontra nenhuma tarefa, agora aparece um aviso
    explicando isso — antes a lista simplesmente "sumia" sem explicação.

> Nota para quando a IA de recomendação entrar: hoje `TASK_GROUPS` (início
> de `app/assets/js/tasks.js`) é uma lista fixa igual para qualquer empresa,
> e a "recomendação" só abre os grupos mais prováveis com uma regra simples
> (ver `recomendar` em `main.js`). É o ponto natural para plugar uma
> chamada de IA de verdade no futuro, sem precisar mexer no resto do app.

## Quarta rodada de ajustes (menu "☰" em telas pequenas)

- **Logo confirmada** — a imagem enviada (cérebro + folha + circuito) é a
  mesma já aplicada na terceira rodada; não havia nada a trocar.
- **Menu do site (celular) agora abre para a direita.** Antes o painel do
  menu (`.nav`) esticava a tela inteira embaixo do cabeçalho; agora ele é
  um painel flutuante ancorado embaixo do próprio botão "☰" — do lado
  direito, onde o botão fica —, com sombra e cantos arredondados, deixando
  claro que ele "saiu" daquele botão. Como o CSS é compartilhado
  (`assets/css/responsive.css`), isso vale para as 4 páginas do site
  (Início, Sobre, Serviços, Contato) automaticamente.
- **Menu de abas do app, para achar mais fácil em telas pequenas.** Em
  telas largas o menu lateral (Dashboard/Dados/Tarefas/Relatório) continua
  fixo do lado esquerdo, como sempre. Em telas pequenas ele some da tela e
  vira um botão "☰" no cabeçalho do app — igual ao do site, e também abre
  um painel do lado direito. Dentro dele ficam só os links de troca de aba
  (é o problema que vocês apontaram: achar onde trocar de aba no
  celular); o resto do cabeçalho (projeto salvo/excluir, Novo, Salvar,
  tema) continua sempre visível fora do menu, porque são ações que a
  pessoa usa com mais frequência que trocar de aba. O painel fecha
  sozinho ao escolher uma aba ou ao tocar fora dele.
  - Arquivos: botão e `id="appSidebar"` em `app/app.html`; posição/visual
    do painel em `app/assets/css/app-shell.css`; abrir/fechar/fechar-ao-
    escolher em `app/assets/js/ui.js`.

## Estrutura de pastas

```
index.html, sobre.html, servicos.html, contato.html   → site institucional
assets/
  css/
    tokens.css        → cores, espaçamento, tipografia (fonte única de verdade)
    base.css          → reset + tipografia básica
    layout.css        → header, container, hero, grids, footer
    components.css    → botões, cards, formulários, badges
    responsive.css     → ajustes para tablet/celular
  js/
    tema.js            → tema claro/escuro, tamanho de fonte, ano do rodapé
    validar.js         → menu mobile + validação do formulário de contato
    mapa.js             → mapa Leaflet da página de Contato
  img/                  → logo e fotos da equipe (usadas pelo site E pelo app)
app/
  app.html
  assets/
    css/
      app-shell.css     → sidebar, abas (específico do app)
      dados.css         → formulário de consumo e fatores de emissão
      painel.css         → KPIs, barras, progresso, tarefas, tabela de relatório
    js/
      utils.js           → validação + cálculo de CO₂e + exibição dos resultados
      demo.js             → exemplo de demonstração × começar com os próprios dados
      storage.js          → salvar/carregar/excluir projetos (localStorage)
      kpis.js              → progresso das tarefas e atualização dos indicadores
      tasks.js              → lista de tarefas de redução (checklist + filtro)
      ui.js                  → troca de abas + tema claro/escuro do app
      export.js               → exportar CSV e PDF (impressão)
      main.js                  → liga tudo — carregado por último
```

O app reaproveita `tokens.css`, `base.css`, `layout.css` e `components.css`
do site (por isso os links `../assets/css/...` no `app/app.html`) — assim a
identidade visual é uma só em todo o projeto.

## Sobre o cálculo de emissões

O app calcula emissões de Escopo 1 (queima direta de gás e diesel) e Escopo
2 (eletricidade comprada), seguindo a lógica do GHG Protocol — o padrão
internacional de inventário de emissões. Os **fatores de emissão padrão são
valores ilustrativos**, sem fonte oficial, e aparecem marcados assim no
formulário, no relatório e no CSV. Antes de usar com dados de uma empresa
real, troque pelos fatores oficiais (ex.: GHG Protocol Brasil, MCTI/SEEG, ou
os fatores do fornecedor de energia local) e preencha a **fonte, o ano de
referência e a região** de cada fator — eles vão para o relatório.

### Regras de validação (iguais para todos os botões)

Calcular, Recomendar Tarefas, Exportar CSV/PDF, Salvar e Abrir projeto
passam por uma única função (`EB_runCalculation`, em `utils.js`):

- **Consumo** (eletricidade, gás, diesel): obrigatório e ≥ 0. Use 0 quando
  não houver consumo.
- **Fatores de emissão**: obrigatórios e ≥ 0. Um fator **0 é respeitado**
  como 0 (inclusive ao salvar e abrir o projeto).
- **Produção**: opcional. Vazia ou 0 → o total continua calculado, mas a
  intensidade aparece como **"Intensidade indisponível"**.
- **Mês de referência**: opcional (AAAA-MM). Em branco, o relatório mostra
  "Não informado".
- Com qualquer campo inválido, nada é calculado, exportado ou salvo: o
  campo fica destacado com a mensagem do erro, e a seção de fatores se abre
  sozinha se o problema estiver lá dentro.

### Origem dos dados

Cada cálculo guarda de onde vieram os números, e isso aparece no
relatório, no CSV e no PDF:

- **Dados de demonstração** — exatamente o exemplo do primeiro acesso;
- **Exemplo editado** — partiu do exemplo, mas algum consumo, produção
  ou fator foi alterado (o nome do projeto e o mês não contam);
- **Informados pelo usuário** — começou em branco ("Começar com meus
  dados" ou "Novo");
- **Origem não registrada** — projeto salvo por uma versão antiga.

Salvar e reabrir o exemplo sem mudanças continua "Dados de demonstração".

### Precisão dos números

Fatores e quantidades aparecem com a precisão necessária para
reconhecer o valor usado (0,00004 kg CO₂e/kWh; valores muito pequenos
em notação científica, como 4 × 10⁻⁹). Cada linha do relatório mostra a
conta (quantidade × fator = kg CO₂e), e o CSV leva o fator exato.
Resultados que estouram o limite numérico (ex.: 1e308 × 2) são
recusados com uma mensagem no campo.

### Gráfico "Fontes de Emissão"

Cada barra é **emissões da fonte ÷ emissões totais**, com o valor em
kg CO₂e e o percentual escritos ao lado. Com o exemplo de demonstração, o
gás natural responde por 19.000 de 28.610 kg CO₂e, ou seja, 66,4%.

### Ações sugeridas

"Recomendar Tarefas" abre os grupos do checklist pelas regras de sempre
(eletricidade > 40% do total → Energia; gás → Processo; diesel →
Manutenção; Gestão sempre) e destaca até três ações, começando pela fonte
com maior participação, com uma explicação baseada nos números. O app não
estima economia.

## Limitações conhecidas (é um protótipo acadêmico)

- **Sem back-end.** Tudo (projetos salvos, mensagens de contato) fica só no
  `localStorage` do navegador de quem está usando — nada é enviado a um
  servidor. Limpar o cache do navegador apaga os dados.
- **Sem autenticação/multiusuário.** Qualquer pessoa que abrir o app no
  mesmo navegador vê os mesmos projetos salvos.
- **Mapa e Google Fonts** (se algum dia forem adicionadas) dependem de
  internet. O restante do site funciona 100% offline — importante para uma
  apresentação sem depender do wi-fi do local.

## Próximos passos sugeridos (para o TCC do ano que vem)

1. Back-end + banco de dados real (permite multiusuário e dados que não
   somem ao trocar de navegador).
2. Fatores de emissão oficiais e auditáveis, com fonte documentada.
3. Integração com sensores (conforme já descrito na proposta do projeto),
   substituindo os dois botões da maquete por leituras reais.
4. Autenticação e controle de acesso por empresa/usuário.
