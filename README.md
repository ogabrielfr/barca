# Quem fica para 2027?

Jogo interativo em que o torcedor escolhe um dos 20 clubes do Brasileirão 2026 e decide o futuro de cada jogador para 2027: **Fica**, **Empresta**, **Vende** ou **Dispensa**. No fim, baixa uma imagem com o resumo para compartilhar.

O jogo segue a skill `uol-interactive-standard`, perfil **jogos editoriais**: quadro de até 600px, borda `#cccccc`, raio 4px, fonte UOLtext, recuo de 15px e contrato de iframe UOL.

## Telas

1. **Capa**: fundo escuro com a faixa das 4 cores, espaço da imagem, título, legenda das decisões e botão **Começar**.
2. **Times**: grade com os 20 clubes; mostra o progresso salvo de cada um.
3. **Elenco**: faixa nas cores do clube, resumo com barra de distribuição, atalhos por posição e um cartão por jogador (foto, idade e as quatro opções); o cartão ganha a cor da decisão. Se faltarem jogadores na confirmação, o jogo oferece três saídas: ver os pendentes, marcar todos como "Fica" ou seguir assim.
4. **Resultado**: placar das quatro decisões, prévia da imagem (1080×1350 px), **Baixar imagem**, compartilhamento (WhatsApp, Facebook e X) e o elenco em detalhes.

Nas telas internas, uma barra superior mostra o nome do jogo, o botão de voltar e a etapa (1 a 3).

As escolhas ficam salvas no próprio aparelho (`localStorage`, chave `UOLGames-quem-fica-2027`). Com `?reset` na URL, ou com `window.isReset`, o estado é apagado e nada é regravado.

## Ver online (GitHub Pages)

O workflow `.github/workflows/pages.yml` publica o build de produção a cada push no branch padrão. Basta ativar uma vez em **Settings → Pages → Source: GitHub Actions**. Endereço: https://ogabrielfr.github.io/barca/

## Rodar e publicar

```bash
npm install
```

```bash
npm run dev
```

```bash
npm run validate:data
```

```bash
npm run build
```

Para gerar a prévia publicada como artifact do Claude:

```bash
npm run build:artifact
```

Essa versão sai em `dist-artifact/`. O quadro do artifact bloqueia fontes e imagens externas, então a prévia usa Arial e mostra as iniciais no lugar das fotos. O download passa pelo recurso de downloads do Claude, e os botões de compartilhar abrem como links. O build de produção não leva nada disso.

O build de produção gera `dist/assets/index.js` e `dist/assets/index.css`, com os nomes fixos que o carregador UOL espera. O app monta em `#app`. No host, `window.GAME_DATA` substitui o JSON do pacote, se vier com times válidos.

## Dados: `src/data/elenco-2027.json`

Elencos levantados na Wikipedia em inglês (as páginas foram atualizadas entre setembro e dezembro de 2026). As idades foram calculadas pela data de nascimento em 04/12/2026. O campo `fonte_elenco` de cada time registra a data da fonte. **Revise os elencos antes de publicar**: pode haver saídas e chegadas recentes.

| Campo | Para que serve |
|---|---|
| `texts.*` | Textos das telas. `{time}` vira o nome do clube; em `shareMessage`, `{fica}`, `{empresta}`, `{vende}`, `{dispensa}` viram as contagens e `[link]` vira a URL. |
| `assets.coverImage` | Imagem de capa, no espaço acima do título: **1200 × 750 px (16:10)**, PNG ou JPG, pensada para fundo escuro `#09121f`. Vazio mostra a ilustração provisória dos cartões. |
| `assets.uolLogo` | Logo do rodapé da imagem exportada (veja CORS abaixo). |
| `shareUrl` | URL pública da matéria/página do jogo. Sem ela, o botão do Facebook some e as mensagens vão sem link. |
| `decisoes` | As 4 opções: `id`, `label` e `cor`. Mantenha o texto branco legível (contraste mínimo de 4.5:1). |
| `posicoes` | Ordem e nomes dos grupos de posição. |
| `times[].id`, `nome`, `sigla` | Identificação. A `sigla` aparece quando não há escudo. |
| `times[].url_escudo` | Escudo do clube. Preenchido com os escudos 100×100 do UOL (`e.imguol.com/futebol/brasoes/100x100/<time>.png`). |
| `times[].cores` | `primaria` e `secundaria` em `#rrggbb`: cabeçalho da imagem e selo da sigla. |
| `times[].elenco.<posicao>[]` | Um jogador por linha: `nome`, `idade` (número ou `null`), `url_imagem` e `obs` (opcional, ex.: "Emprestado pelo Palmeiras"). |
| `obs` "Emprestado pelo …" | Marca quem está emprestado ao time. O time não é dono desses jogadores, então "Empresta" e "Vende" aparecem riscados e só valem "Fica" e "Dispensa" (que devolve o jogador). Também dá para marcar com `"emprestado": true` (ou `false`, para liberar as 4 opções). |

Os 43 jogadores que já tinham foto UOL no JSON da "Seleção do Brasileirão 2026" estão preenchidos. Os outros têm `url_imagem` vazio e aparecem com as iniciais em um círculo nas cores do clube. Ainda faltam 21 idades (`null`), quase todas de goleiros jovens sem página na Wikipedia.

A escolha salva de cada jogador fica ligada ao nome dele. Se você corrigir um nome depois da publicação, só a escolha daquele jogador se perde.

## Dados: `src/data/retornos-emprestimo-2027.json`

Lista editorial dos emprestados que voltam aos clubes de origem no início de 2027. Quem volta só no meio de 2027 ficou de fora. No jogo, esses jogadores aparecem numa seção própria, **Voltam de empréstimo**, depois dos atacantes, com as mesmas 4 decisões. Eles entram no placar, no resumo e na imagem de compartilhamento como os demais. Times sem ninguém na lista (hoje Chapecoense, Internacional e Remo) não mostram a seção.

| Campo | Para que serve |
|---|---|
| `times[].id` | Precisa ser igual ao `id` do time em `elenco-2027.json`. `nome` e `sigla` servem só para leitura. |
| `times[]["voltam-de-emprestimo"][]` | Um jogador por linha. Deixe a lista vazia (`[]`) se ninguém volta. |
| `nome`, `idade`, `url_imagem` | Como no elenco. O nome não pode repetir um jogador do elenco do mesmo time. |
| `posicao` | `Goleiro`, `Lateral`, `Zagueiro`, `Meio-campista` ou `Atacante`. Aparece no cartão e ordena a seção. |
| `emprestado_a` | Clube onde o jogador passou 2026. Aparece no cartão como "Em 2026: Santos". |

Um jogador emprestado a outro clube da Série A aparece duas vezes no jogo, uma em cada time. `npm run validate:data` confere os dois arquivos.

### Imagens e CORS na imagem exportada

A imagem de compartilhamento é desenhada em `<canvas>`, sem bibliotecas. Hoje o `imguol.com` não envia `Access-Control-Allow-Origin`, e o navegador não deixa exportar um canvas com imagens de outro domínio sem essa permissão. Por isso, escudos e logo só entram na imagem exportada se forem servidos com CORS liberado, ou se estiverem no mesmo domínio do jogo. Sem isso, a imagem sai com a sigla do clube e sem o logo, e o download funciona normalmente. Na tela do jogo, as fotos e os escudos aparecem de qualquer forma.

## Votação coletiva (como no ge)

Para mostrar "X% dos torcedores querem vender fulano", é preciso um **servidor**. O ge usa a API de enquetes da Globo (`votes.ge.globo.com`): cada escolha é enviada por `POST` e os percentuais voltam por outra chamada. O `localStorage` guarda apenas as escolhas de quem está jogando, no aparelho dele.

Essa parte ficou de fora, como combinado. Se o UOL tiver um serviço de enquetes, a integração entra em `decide()` em `src/App.vue` (registrar o voto) e em `src/components/PlayerRow.vue` (mostrar os percentuais).

## Pendências

- Imagem de capa, fotos e `shareUrl` de produção.
- Confirmar a variante de logo aprovada para a data de publicação: o asset atual é comemorativo dos 30 anos.
- Testar no host UOL real a liberação do iframe (`window.syncHeight(null, true)` no boot e a cada mudança de altura), o download dentro do iframe (exige `allow-downloads` se houver sandbox) e a métrica `onStart`.
- Confirmar o `utm_source` do X (hoje `twitter-network`).
