# Contas do Mês — notas para o Claude

App (PWA) de contas mensais de um casal, em português do Brasil. Publicado no GitHub Pages
a partir da branch `main` (raiz). Não há etapa de build: os arquivos são servidos como estão.

## Arquivos
- `index.html` — estrutura das telas (abas Início, Contas [com Entradas e Calendário], Compras, Ajustes; login). O Início é em
  blocos ("Bento"): o bloco preto `#car` desliza entre 4 páginas (falta pagar → entradas → categorias → gráfico, com bolinhas
  `#dots`); `#tsob` (sobra, abre o balanço) e `#thj` (atrasadas / vence hoje com check / próxima / tudo pago); "Recebeu?" em
  linha (`#rcb`); 3 próximas contas (`#up`). Balanço, categorias e gráfico completos abrem numa janela a partir de `#extras` (oculto).
  O + abre um menu (Conta, Entrada, Compra). Na aba Contas, os blocos `#tri` filtram (falta pagar, pagas, atrasadas).
- `styles.css` — visual "Bento" (Bricolage Grotesque; bege #efeae0, preto #1a1a1a, laranja #ff7a45, verde #c9e4a7; escuro
  #121110 com blocos grafite #262320; claro/escuro via `light-dark()`; barra de abas flutuante escura).
  `--pri` é cor de fundo dos botões (preto no claro, laranja no escuro) com texto `--onpri`; `--prit` é cor de texto de destaque.
- `app.js` — toda a lógica (módulo ES). Dois modos:
  - **local**: `firebaseConfig` nulo → dados no `localStorage` (`contas-local`); começa vazio (exemplos antigos s1…s6 são removidos).
  - **nuvem**: Firebase Auth (e-mail/senha) + Firestore, documento único `casas/{CASA}`.
  - **demo** (`?demo` na URL): dados fictícios de `dadosDemo()` (Ana e Bruno, 4 meses), em `sessionStorage`, sem login
    e sem tocar em `contas-local` nem no Firebase. Faixa amarela no Início.
- `firebase-config.js` — configuração pública do Firebase e nome do documento (`CASA`).
- `vendor/firebase.js` — Firebase 10.14.1 empacotado (auth + firestore). Para regenerar:
  `npm i firebase@10.14.1 esbuild` e `esbuild entry.js --bundle --format=esm --minify` com um
  `entry.js` que reexporta as funções importadas em `app.js` (ver `iniciarNuvem`).
- `sw.js` — service worker (offline e atualização). **Aumente `VERSAO` em `sw.js` e `VERSAO`
  em `app.js` a cada mudança publicada**, para os celulares pegarem a versão nova.
- `manifest.webmanifest`, `icons/` — instalação na tela inicial (ícone em `icons/icon.svg`: moeda preta com cifrão laranja e anel de progresso, fundo bege; PNGs gerados do SVG, maskable com escala .8 no grupo `#arte`; ao trocar, aumente o `?v=` em index.html, manifest e app.js).
- `firestore.rules` — modelo das regras do Firestore (os e-mails reais ficam só no Console).

## Modelo de dados (casas/{CASA})
```
bills:   [{ id, name, amount, day (1–31), cat, note, quem?, rec, start?, end?, ym?, parc?, from?, vals? }]
         // vals: { "AAAA-MM": valor } — valor diferente só naquele mês (doMes/entMes já aplicam; b.base = valor normal)
         // rec !== false: repete todo mês de start até end (AAAA-MM, opcionais; sem rec = recorrente)
         // rec === false: conta avulsa, aparece só no mês ym
         // parc: parcelado em N vezes (start = mês da parcela 1, end = start+N-1);
         //   from: mês em que a conta entrou no app — parcelas anteriores não aparecem
paid:    { "AAAA-MM": { <billId>: { d: "AAAA-MM-DD", by: <uid> } } }
incomes: [{ id, name, amount, day, note, quem?, rec, start?, end?, ym?, vals?, rcb?, adiado?, rcbm? }]   // entradas (salário, extra); mesma regra de repetição
         // só contam no balanço quando recebidas (`recebida`): as que repetem, a partir do dia; as pontuais (rec false)
         // depois de confirmadas (rcb = data). Card "Recebeu?" no Início e na notificação; "Ainda não" grava adiado = hoje.
         // rcbm: { "AAAA-MM": "AAAA-MM-DD" } marca uma entrada fixa como recebida antes do dia (botão de check na lista).
compras: [{ id, name, amount (0 = sem valor), prio: urg|logo|dia, quem, note, criado: AAAA-MM-DD, done?: AAAA-MM-DD }]  // lembretes, fora do balanço
pessoas: ["Nome", …]   // pessoas da casa (Ajustes); quem = um desses nomes, vazio = da casa (dos dois)
membros: { <uid>: "Nome" }
vapid:   { pub, priv }   // chaves Web Push, criadas pelo app na 1ª ativação (base64url: ponto público bruto, JWK d)
push:    { <aparelho>: { sub, uid, nome, aparelho, aviso, desde, ult? } }   // inscrições; ult = último dia avisado
sample:  boolean (contas de exemplo)
```
Pagamentos são gravados campo a campo (`FieldPath('paid', ym, id)`) para duas pessoas não se
atropelarem; edições de contas regravam o array `bills`. A antecedência do lembrete é
preferência de cada aparelho (`localStorage` `contas-pref`), assim como o tema (`tema`: sistema/claro/escuro,
aplicado via `data-theme` no `<html>`; um script no `<head>` aplica antes de desenhar).
Bloqueio (Ajustes → Bloqueio): Face ID/digital via WebAuthn (`navigator.credentials`), só no aparelho; `PREF.trava` guarda o id
da credencial. O `<head>` põe a classe `travado` no `<html>` (esconde tudo) e o app pede a biometria ao abrir e ao voltar
depois de 1 min em segundo plano. É uma trava de tela (sem servidor): os dados continuam protegidos pelo login; "Entrar com a
senha" faz logout. Desligado no modo demo.

Importar (Ajustes): backup completo substitui tudo; JSON com `"modo": "adicionar"` só acrescenta contas/entradas
com ids novos (usado para cadastrar contas em lote sem colocar dados pessoais no repositório público).

## Lembretes
Notificações (Web Push): Ajustes → Notificações inscreve o aparelho (no iPhone só com o app na Tela de Início).
`.github/workflows/lembretes.yml` roda `scripts/lembretes.mjs` todo dia às 8h47 de Brasília: lê o documento com a
conta de serviço (segredo `FIREBASE_SA` no GitHub) e avisa contas não pagas que vencem hoje e daqui a `aviso` dias.
Rodar manualmente (Actions → Run workflow) manda uma notificação de teste. Inscrições mortas (404/410) são removidas.

O app não envia notificações próprias. No iPhone (detectado pelo navegador) gera um `.ics` com eventos mensais (RRULE) e alarmes
(VALARM) para o calendário do iPhone; no Android mostra links da Google Agenda; no computador, os dois.

## Testar localmente
`python3 -m http.server` na raiz e abrir `http://localhost:8000` (módulos ES exigem http).
