# 🦊 Raposa de Pedra

**Um projeto experimental de inteligência artificial para uma raposinha que aprende a viver por conta própria.**

A clareira é um ambiente interativo para observar e testar a autonomia da Raposa de Pedra. O objetivo do projeto é investigar como ela pode aprender com o que vive, formar preferências, criar novas rotinas e tomar decisões próprias, como uma raposinha aprendendo a viver na floresta. Você pode cuidar dela e mudar o ambiente para observar como ela reage.

**[Abrir o protótipo no navegador](https://iedahirari.github.io/raposinha/)**

## Sumário

- [O que a raposinha já faz](#o-que-a-raposinha-já-faz)
- [Como jogar](#como-jogar)
- [Ferramentas e tecnologias](#ferramentas-e-tecnologias)
- [Estrutura do projeto](#estrutura-do-projeto)
- [Rodar localmente](#rodar-localmente)
- [Testes e integração contínua](#testes-e-integração-contínua)
- [Progresso público no Supabase](#progresso-público-no-supabase)
- [Inteligência artificial nas Edge Functions](#inteligência-artificial-nas-edge-functions)
- [Avaliar a memória da raposinha](#avaliar-a-memória-da-raposinha)
- [Modelos 3D](#modelos-3d)
- [Horário e clima da clareira](#horário-e-clima-da-clareira)
- [O que queremos investigar](#o-que-queremos-investigar)
- [Investigações e mudanças de ideia](#investigações-e-mudanças-de-ideia)
- [Fontes de pesquisa](#fontes-de-pesquisa)

## O que a raposinha já faz

- **Decide por conta própria.** Fome, energia, curiosidade e afinidade influenciam sua rotina. Ela procura abrigo, fareja sementes e pode voltar à margem do lago que descobriu.
- **Aprende com a experiência.** Um grafo de memória registra onde ela encontrou frutas, onde descansou e quais hortas estavam vazias. Essas lembranças influenciam a próxima decisão. Ela usa rotas A* para contornar obstáculos.
- **Percebe o ambiente.** A raposinha distingue a claridade da noite, reconhece rastros recentes que ela mesma deixou e enxerga a fauna a distâncias menores no escuro. O grafo associa observações confirmadas ao período do dia, e essas lembranças podem motivar uma volta à margem.
- **Encontra frutas pela clareira.** O arbusto original, cinco plantas silvestres em outros pontos e as hortas plantadas fornecem alimento. Depois de comer, a planta passa um tempo sem frutas e volta a produzir. Quando está com fome, a raposinha pode farejar plantas próximas e memorizar onde encontrou alimento.
- **Segue o ritmo de Suzano.** A fome sobe aos poucos, e ela só vai atrás de frutas ou pede uma pista quando sente fome. Do amanhecer ao dia, é mais provável que procure a toca para dormir. Ao entardecer e à noite, costuma se manter ativa e dorme se estiver muito cansada.
- **Faz previsões.** Uma rede neural pequena por horta estima a disponibilidade de frutas usando o período e as visitas recentes. Ela aprende ao chegar a um lugar e encontrar frutas ou vê-lo vazio. A estimativa entra na escolha junto com fome, distância e memória. Se o erro continuar alto e parar de cair em duas janelas de 12 visitas, a camada intermediária ganha um neurônio. Cada rede começa com seis e cresce sem um teto fixo. O novo neurônio começa com contribuição zero e aprende nas visitas seguintes. A estrutura e os pesos ficam no salvamento do Supabase.
- **Convive com a fauna.** Pássaros e outros animais da clareira também aprendem com os sentidos e a exploração. A raposinha pode seguir a pista de um pássaro até uma horta e conversar com os animais que encontra.
- **Registra o motivo das escolhas.** Os pensamentos no caderninho são escritos a partir das decisões e experiências da simulação. Você também pode consultar descobertas, aprendizados e atividades de até 24 horas de ausência, simuladas ao reabrir o protótipo.
- **Faz amizades e retoma conversas.** Encontros em lugares, horários ou climas diferentes ajudam a criar confiança. O caderno mostra quem ela está conhecendo e com quem gosta de passar tempo.
- **Ouve o que cada animal descobriu.** Os animais têm redes próprias para escolher destinos e descansar, e memórias individuais do que observaram. Nos encontros, podem comparar duas visitas, perguntar o que muda com a luz ou a chuva e voltar ao lugar antes de contar o resultado. As leituras compartilhadas têm relação com o animal.
- **Encontra rato-do-mato, caxinguelê e gambá.** O rato-do-mato usa capim e raízes, o caxinguelê guarda sementes e o gambá fareja frutos ao escurecer. Cada um treina uma rede adaptativa e mantém sua própria árvore de observações. Nos encontros com a raposinha, os três usam a mesma integração de conversa com Gemini e OpenAI.
- **Segue rastros no capim.** Com fome ao entardecer ou à noite, a raposinha pode espreitar o rato-do-mato e tentar um bote. O rato-do-mato pode escapar, e ela registra o resultado e continua se alimentando de frutas.
- **Aprende com as condições de cada lugar.** Cada animal tem uma árvore de investigação com ramos por lugar e registros por horário e clima. A árvore ajuda a escolher o que conferir novamente. O resultado observado também treina a rede individual, que começa com seis neurônios e pode crescer quando o erro permanece alto. Os pesos aprendidos acompanham o salvamento.
- **Pesquisa no computador da toca.** Ela leva dúvidas sobre sapos, ninhos e chuva à toca. O servidor consulta a Wikipédia em português e guarda a fonte no caderno. Há poleiros cobertos em diferentes pontos da clareira. Os pássaros podem pousar neles e aprender onde ficam secos. A raposinha ainda pode descobrir uma toca de pedra para descansar longe do computador.
- **Continua vivendo com o jogo fechado.** Uma Edge Function no Supabase avança a simulação a cada cinco minutos, mesmo sem ninguém olhando.

## Como jogar

Ao abrir o link, uma tela de abertura mostra a clareira ao vivo. Um toque em **Visitar a raposinha** entra no jogo, e dicas curtas ensinam os primeiros comandos. Elas somem quando o comando é usado.

Existem dois papéis:

- **Visitante:** move a câmera, acompanha a raposinha e lê o caderninho e as conversas da clareira.
- **Responsável:** depois de entrar com a conta configurada no Supabase, também pode alimentar, brincar, chamar a raposinha e construir. Uma horta nova custa uma semente quando instalada em um lugar válido. Construir uma toca é gratuito.

Abra **Caderno → Pesquisas** para conferir as perguntas, as fontes e as observações posteriores. No **Menu**, você pode localizar a toca com o computador e a toca de pedra. O botão **Próximo abrigo dos pássaros** percorre os abrigos espalhados pela clareira.
No mesmo menu, **Onde encontrar os animais** mostra quais mamíferos estão em atividade. Ao escolher um deles, a câmera enquadra a área onde ele está ou mostra seu habitat se estiver recolhido.

Cada leitura concluída pode despertar uma nova dúvida. O caderno registra essa pergunta junto da fonte. Se há um link relacionado, ela pode levá-lo ao computador. Se a pergunta depende de observar ou comparar, ela fica no caderno. Novas experiências na clareira também geram dúvidas em **Aprendizados**, e descobertas do mundo têm prioridade sobre links de artigos. Uma pausa entre pesquisas do mesmo assunto dá espaço para outros interesses.

A [pesquisa de UX do caderninho](docs/ux-caderninho.md) explica como as informações foram distribuídas entre as cinco abas e traz um roteiro de validação com pessoas.

### Controles no computador

| Controle | Ação |
| --- | --- |
| Clique no chão, WASD ou setas | Mover a câmera |
| C | Alternar entre vista de cima e vista baixa |
| Roda do mouse | Aproximar ou afastar a câmera |
| 1 / 2 ou botões na tela | Selecionar toca / horta e clicar no chão |
| E / F ou botões de cuidado | Alimentar / brincar com a raposinha |
| Esc | Fechar o menu de atalhos ou cancelar construção |

### Controles no celular e no tablet

| Gesto | Ação |
| --- | --- |
| Arrastar com um dedo | Mover a câmera |
| Pinça com dois dedos | Aproximar ou afastar a câmera |
| Tocar no chão | Centralizar a câmera ou instalar a construção escolhida |
| Botões na tela | Alimentar, brincar, construir e abrir o caderninho |

Com o celular em pé, o jogo gira para o modo paisagem automaticamente. No Android, o primeiro toque também pede tela cheia e trava a tela em paisagem. O Safari do iPhone não permite travar a orientação, então nele vale só o giro feito pelo CSS. O layout se adapta ao tamanho da tela e respeita o recorte da câmera (notch).

O jogo também pode ser instalado na tela inicial como aplicativo (PWA), com ícone próprio e abertura em tela cheia na horizontal.

## Ferramentas e tecnologias

### No navegador

| Ferramenta | Versão | Para que serve |
| --- | --- | --- |
| HTML, CSS e JavaScript (módulos ES) | — | Todo o jogo, sem framework e sem etapa de build |
| [Three.js](https://threejs.org/) | 0.179.1 (via jsDelivr) | Renderização 3D da clareira e da raposinha |
| Canvas 2D | — | Desenho do terreno e reserva enquanto o modelo 3D carrega |
| [supabase-js](https://supabase.com/docs/reference/javascript) | 2.98.0 (via jsDelivr) | Login da conta responsável e leitura/gravação do progresso |
| Web Worker | — | Cálculo do tempo de ausência sem travar a tela |
| Pointer Events, Screen Orientation e Fullscreen API | — | Gestos de toque, giro para paisagem e tela cheia |
| Container queries e `env(safe-area-inset-*)` | — | Layout responsivo e margens do notch |
| Web App Manifest | — | Instalação como aplicativo (PWA) |

### Servidor e serviços

| Ferramenta | Para que serve |
| --- | --- |
| [Supabase](https://supabase.com/) (Postgres + Auth) | Progresso público, conta responsável e controle de revisão |
| Supabase Edge Functions (Deno + TypeScript) | `advance-fox`, `fox-voice` e `fox-speech` |
| Supabase Cron | Chama o `advance-fox` a cada cinco minutos |
| [OpenAI API](https://platform.openai.com/docs) (Responses + Structured Outputs) | Voz da raposinha (`gpt-5-mini`) e perguntas de acompanhamento (`gpt-4.1-mini`) |
| [Google Gemini API](https://ai.google.dev/gemini-api/docs) | Transforma cumprimentos e perguntas em falas do chat (`gemini-3.5-flash-lite`) |
| [Inworld TTS](https://docs.inworld.ai/quickstart-tts) | Narração das conversas em áudio (`inworld-tts-2-flash`) |
| [Open-Meteo](https://open-meteo.com/) | Temperatura, nuvens e chuva de Suzano em tempo real |
| [Wikipédia em português](https://pt.wikipedia.org/) | Resumos e links das pesquisas iniciadas pela raposinha na toca |
| [GitHub Pages](https://pages.github.com/) | Hospedagem do site estático |

### Desenvolvimento

| Ferramenta | Para que serve |
| --- | --- |
| [Node.js](https://nodejs.org/) 20+ (`node --test`) | Testes automatizados |
| [Python](https://www.python.org/) 3 | Avaliação da memória e servidor local |
| [Blender](https://www.blender.org/) (`bpy`) | Gera a clareira e exporta o modelo em GLB |
| [GitHub Actions](https://docs.github.com/actions) | Roda os testes a cada push e pull request |
| [Supabase CLI](https://supabase.com/docs/guides/cli) | Publicação das Edge Functions e dos segredos |

## Estrutura do projeto

```text
raposinha/
├── index.html               Página do jogo
├── manifest.webmanifest     Manifesto do aplicativo (PWA)
├── assets/                  Modelo da clareira (GLB) e ícones
├── src/
│   ├── sim/                 Simulação: decisão, memória, percepção, navegação A*,
│   │                        redes de previsão, fauna, conversas e clima de Suzano
│   ├── ui/                  Interface: jogo, renderização 3D, caderninho, conversas,
│   │                        tela de abertura e estilos
│   ├── cloud/               Conexão e configuração do Supabase
│   └── workers/             Web Worker do tempo de ausência
├── supabase/
│   ├── schema.sql           Tabelas, permissões e funções do banco
│   └── functions/           Edge Functions advance-fox, fox-voice e fox-speech
├── tests/                   Testes automatizados (node --test)
├── tools/                   Avaliação da memória e gerador da clareira no Blender
├── preview-3d/              Prévia 3D da margem do lago com a raposinha
├── docs/                    Imagens de referência
└── .github/workflows/       Integração contínua
```

## Rodar localmente

Clone o repositório e inicie um servidor HTTP na pasta do projeto. Abrir o `index.html` direto do disco não funciona, porque os módulos JavaScript precisam ser servidos por HTTP.

```sh
git clone https://github.com/iedahirari/raposinha.git
cd raposinha
python3 -m http.server 8000
```

Abra [localhost:8000](http://localhost:8000). Para testar no celular, conecte-o na mesma rede Wi-Fi e abra `http://IP-DO-COMPUTADOR:8000`. No computador, o modo de dispositivo das ferramentas de desenvolvedor do navegador (F12) simula telas de celular.

Sem um salvamento público disponível no Supabase, o jogo mostra a clareira enquanto aguarda o progresso. A raposinha e o caderno aparecem depois que o salvamento é carregado.

## Testes e integração contínua

```sh
npm test                          # testes automatizados com node --test
python3 tools/evaluate-memory.py  # avaliação da memória dos animais
```

Os testes cobrem a simulação, a navegação, as previsões, a memória dos encontros, as conversas, o progresso salvo, a interface da clareira e a validação das respostas das APIs de IA. O workflow [`.github/workflows/ci.yml`](.github/workflows/ci.yml) roda os dois comandos com Node.js 22 e Python 3.12 a cada push e pull request.

## Progresso público no Supabase

Com a nuvem configurada, o GitHub Pages exibe um único progresso. Visitantes podem mover a câmera e ler o caderninho. A conta responsável pode cuidar da raposinha e publicar atualizações. O salvamento público inclui o grafo, o diário, o estado do mundo e os pesos das redes. O login fica separado do progresso.

1. No Supabase, execute [o esquema](supabase/schema.sql) no SQL Editor. Em **Authentication → Users**, crie a conta responsável. Mantenha o cadastro público desativado se só essa conta for necessária.
2. Copie o UUID da conta responsável e execute no SQL Editor:

   ```sql
   insert into private.fox_owner (user_id)
   values ('00000000-0000-0000-0000-000000000000');
   ```

   Substitua o UUID de exemplo pelo UUID da conta.

3. Em [src/cloud/supabase-config.mjs](src/cloud/supabase-config.mjs), preencha a URL do projeto e a chave pública **Publishable** disponíveis em **Connect**. Use somente a chave pública no repositório. Publique a configuração no GitHub Pages.
4. No navegador onde a raposinha já está salva, abra o jogo publicado e use **Menu → Sou responsável → Publicar salvamento deste navegador**. Abra o link em uma janela anônima para conferir a visão de visitante.

A conta responsável envia o progresso a cada 15 segundos com o jogo aberto. A revisão no banco evita que uma aba desatualizada sobrescreva uma versão mais nova. Se o servidor tiver avançado a revisão nesse meio-tempo, o navegador carrega o estado mais recente, reaplica as ações de cuidado ainda pendentes e tenta salvar novamente. Quando a pessoa responsável volta, o navegador simula a ausência. O navegador mantém a sessão em memória e lê salvamentos locais antigos apenas para a importação inicial. Novas gravações vão ao Supabase.

### Continuar a simulação com o jogo fechado

A Edge Function `advance-fox` usa a mesma simulação do navegador. Ela avança as decisões, memórias e o treino da rede neural e reúne as atividades do servidor no diário. A função aguarda o primeiro salvamento público. Quando a conta responsável acabou de salvar, a função pode concluir uma pesquisa que já chegou ao computador. Se outra atualização vencer a corrida pela mesma revisão, esse ciclo do servidor é descartado.

1. Com o projeto Supabase configurado, crie o segredo `FOX_CRON_SECRET` em **Edge Functions → Secrets**. Use um valor aleatório forte e compartilhe-o somente com o agendador.
2. Na raiz do repositório, publique com a CLI do Supabase. A função autentica o agendador pelo próprio segredo.

   ```sh
   supabase functions deploy advance-fox --project-ref SEU_PROJECT_REF --no-verify-jwt
   ```

3. Em **Integrations → Cron**, crie uma tarefa de HTTP POST a cada cinco minutos (`*/5 * * * *`). Aponte para `https://SEU_PROJECT_REF.supabase.co/functions/v1/advance-fox` e envie o cabeçalho `Authorization: Bearer SEU_FOX_CRON_SECRET`. A chave de serviço fica no ambiente da função.
4. Depois de publicar o primeiro salvamento, feche o jogo e confira se a revisão e as atividades avançam ao longo dos próximos ciclos. O agendamento depende de o projeto Supabase estar ativo.

Cada execução pode simular até 30 minutos, em blocos de cinco minutos e dentro de um limite de tempo de processamento. Após uma interrupção do agendamento, os ciclos seguintes podem recuperar o atraso gradualmente.

## Inteligência artificial nas Edge Functions

As chaves de API ficam só no Supabase, em **Edge Functions → Secrets** (ou com `supabase secrets set`), nunca no navegador. Sem uma chave, a função correspondente desliga aquela parte e o jogo segue normalmente.

| Função | Segredos | O que faz |
| --- | --- | --- |
| `advance-fox` | `FOX_CRON_SECRET` (obrigatório), `GEMINI_API_KEY`, `OPENAI_API_KEY` | Avança a simulação e consulta a Wikipédia. Usa o Gemini para falas do chat ou a OpenAI para perguntas de acompanhamento. |
| `fox-voice` | `OPENAI_API_KEY`, `OPENAI_MODEL` (opcional) | Gera falas e pensamentos curtos da raposinha em eventos de clima e encontro |
| `fox-speech` | `INWORLD_API_KEY`, `INWORLD_VOICE_ID` (opcional) | Narra uma conversa em áudio quando a responsável toca em **Ouvir** |

### Falas do chat (Gemini) e perguntas de acompanhamento (OpenAI)

Com `GEMINI_API_KEY`, o `advance-fox` usa o Gemini para transformar um cumprimento ou uma pergunta registrados em fala direta no chat. A resposta do animal e o relato original ficam preservados. Quando a chave do Gemini está ausente, a função usa a integração de reflexões da OpenAI. [Gemini — Respostas estruturadas](https://ai.google.dev/gemini-api/docs/structured-output)

Com `OPENAI_API_KEY`, o `advance-fox` pode escrever uma pergunta de acompanhamento a partir de uma conversa que aconteceu na simulação. O intervalo entre tentativas é de 30 minutos, ou cinco minutos após um timeout. Se a API estiver indisponível, a simulação continua e conserva o diálogo original. [OpenAI — Structured Outputs](https://developers.openai.com/api/docs/guides/structured-outputs?api-mode=responses)

Nas conversas em que o animal compartilha uma observação ou uma dúvida, o servidor pode acrescentar uma pergunta curta ao chat usando o Gemini. Se a resposta falhar ou repetir a conversa, a integração tenta a OpenAI quando a chave está disponível. As falas originais ficam no histórico. As observações e escolhas de habitat são calculadas pela simulação.

### Voz da raposinha (OpenAI)

A Edge Function `fox-voice` dá voz à raposinha. Quando chega um evento novo de `clima` ou `encontro`, ela faz uma pergunta, uma fala ou uma hipótese curta, usando só o que percebeu e o que lembra. A resposta segue um formato fixo (Structured Outputs) e é validada antes de aparecer nos pensamentos. Só a conta responsável faz esse pedido, então ninguém mais gasta seus créditos.

1. Crie o segredo da OpenAI no projeto:

   ```sh
   supabase secrets set OPENAI_API_KEY=SUA_CHAVE --project-ref SEU_PROJECT_REF
   ```

   Opcional: `OPENAI_MODEL` troca o modelo (padrão `gpt-5-mini`).
2. Publique a função mantendo a verificação de JWT ligada:

   ```sh
   supabase functions deploy fox-voice --project-ref SEU_PROJECT_REF
   ```

Sem o segredo, a função responde 503 e o jogo segue sem a voz.

### Narração das conversas (Inworld)

Com `INWORLD_API_KEY`, a função `fox-speech` narra uma conversa quando a pessoa responsável toca em **Ouvir**. Use a chave Standard Base64 do Inworld Portal. O segredo opcional `INWORLD_VOICE_ID` muda a voz de narração. [Inworld — Síntese de voz](https://docs.inworld.ai/quickstart-tts)

```sh
supabase functions deploy fox-speech --project-ref SEU_PROJECT_REF
```

## Avaliar a memória da raposinha

Durante a chuva, a raposinha pode investigar uma toca ou a copa de uma árvore próxima. Quando chega, registra se ficou seca. Os resultados recentes influenciam as próximas escolhas. Quando segue uma pista de um pássaro, registra se ainda havia frutas no destino. A idade da pista e os resultados das visitas anteriores influenciam quanto peso ela dá ao próximo aviso daquele pássaro.

Com Python 3 e Node.js, rode `python3 tools/evaluate-memory.py` na raiz do projeto (ou `npm run evaluate`). O script usa a mesma simulação do navegador para verificar a escolha entre duas hortas, a memória após recarregar a percepção em diferentes horários, os rastros próprios e a simulação de 24 horas de ausência.

## Modelos 3D

A clareira e a raposinha foram modeladas no Blender e exportadas em GLB. O script [`tools/build-clearing.py`](tools/build-clearing.py) gera a clareira editável e exporta o arquivo usado pelo jogo:

```sh
blender --background --python tools/build-clearing.py                       # gera assets/clareira.glb
blender --background --python tools/build-clearing.py -- saida.glb cena.blend  # escolhe a saída e salva o .blend
```

A pasta [`preview-3d/`](preview-3d/) tem uma prévia 3D da margem do lago com o modelo da raposinha, útil para conferir os modelos fora do jogo.

## Horário e clima da clareira

O horário exibido usa o fuso de Suzano, São Paulo (`America/Sao_Paulo`). A claridade segue uma estimativa da posição do sol na cidade. Temperatura, condições atuais, nuvens e precipitação vêm do modelo meteorológico do [Open-Meteo](https://open-meteo.com/). Quando chove em Suzano, chove na clareira.

## O que queremos investigar

Queremos ampliar o grafo de memória e ligá-lo à IA de decisão para relacionar lugares, necessidades e experiências. A ideia é que a raposinha consiga combinar lembranças, formular novas intenções e agir por conta própria. Por exemplo, se a horta habitual ficar vazia várias vezes, ela pode decidir explorar outro canto da floresta e incorporar o que descobrir à sua rotina. O caderninho permitirá acompanhar esse desenvolvimento e entender quais experiências influenciaram cada escolha.

## Investigações e mudanças de ideia

No **Caderno → Pensamentos → Investigações**, a raposinha liga perguntas às observações feitas em locais da clareira e ao que os pássaros contam. A primeira investigação acompanha os abrigos durante a chuva. Ela compara o que observou em diferentes condições, revê uma conclusão quando a experiência muda e usa essas lembranças na próxima escolha de abrigo. O sapinho compara cantos de água calma, os peixes procuram sombra e os pássaros investigam onde pousar. O caderno da raposinha continua mostrando as próprias experiências e as conversas em que ela ouviu os outros animais. Quando um animal compartilha uma pergunta, ela pode relacionar a dúvida a uma pesquisa anterior e anotar o que ouviu no próximo encontro.

## Fontes de pesquisa

O projeto simula percepção, memória e decisão. Os testes verificam como esses mecanismos mudam o comportamento da raposinha. A experiência subjetiva permanece uma questão de pesquisa.

- **Indicadores de consciência em IA.** Proposta de avaliar mecanismos internos, com incertezas sobre o que cada indicador implica. [Butlin e colegas](https://doi.org/10.1016/j.tics.2025.10.011)
- **Modelo de si.** Referência para ligar as ações de um agente às consequências percebidas no próprio corpo. [Bongard, Zykov e Lipson](https://pubmed.ncbi.nlm.nih.gov/17110570/)
- **Reconhecimento olfativo.** Inspiração para rastros próprios, junto da discussão sobre o que o teste em cães permite inferir. [Horowitz](https://pubmed.ncbi.nlm.nih.gov/28797909/) · [Limites do teste](https://pubmed.ncbi.nlm.nih.gov/29274762/)
- **Aprendizado de horário e lugar.** Inspiração para associar experiências ao período do dia. [Van der Zee e colegas](https://pubmed.ncbi.nlm.nih.gov/18514517/)
- **Atividade de raposas-vermelhas.** Referência para a atividade ao entardecer e à noite e sua variação conforme o ambiente. [Estudo no *Journal of Zoology*](https://doi.org/10.1111/jzo.12294)
- **Curiosidade e aprendizado.** Referência para orientar a exploração pela oportunidade de aprender. [Oudeyer, Kaplan e Hafner](https://infoscience.epfl.ch/entities/publication/35c38488-2f5f-47c8-b02d-6955cde0fa43/articledetails)

### Redes neurais e previsão

- **Modelos aprendidos do ambiente.** Inspiração para prever consequências de uma ação. Na clareira, a primeira previsão é a disponibilidade de frutas ao visitar uma horta. [Ha e Schmidhuber, *World Models*](https://arxiv.org/abs/1803.10122) · [Hafner e colegas, *Mastering diverse control tasks through world models*](https://doi.org/10.1038/s41586-025-08744-2)
- **Escolha com contexto.** Referência para comparar alternativas pelo que se sabe da situação e pelo que se aprende após escolher. [Li e colegas, *A Contextual-Bandit Approach to Personalized News Article Recommendation*](https://arxiv.org/abs/1004.4008)
- **Confiança nas previsões.** Referência para tratar a saída da rede como estimativa. O caderninho usa linguagem de expectativa e o teste verifica se a previsão se adapta a uma mudança de horário. [Guo e colegas, *On Calibration of Modern Neural Networks*](https://proceedings.mlr.press/v70/guo17a.html)
- **Treino e armazenamento no navegador.** Referência de ferramentas para fases futuras. A rede atual roda em JavaScript e salva junto com o jogo. [TensorFlow.js](https://www.tensorflow.org/js/guide/save_load)
