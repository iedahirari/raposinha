# 🦊 Raposa de Pedra

**Um projeto experimental de inteligência artificial para uma raposinha que aprende a viver por conta própria.**

A clareira é um ambiente interativo para observar e testar a autonomia da Raposa de Pedra. O objetivo do projeto é investigar como ela pode aprender com o que vive, formar preferências, criar novas rotinas e tomar decisões próprias, como uma raposinha aprendendo a viver na floresta. Você pode cuidar dela e mudar o ambiente para observar como ela reage.

**[Abrir o protótipo no navegador](https://iedahirari.github.io/raposinha/)**

## O que a raposinha já faz

- **Decide por conta própria.** Fome, energia, curiosidade e afinidade influenciam sua rotina. Ela procura abrigo, fareja sementes e pode voltar à margem do lago que descobriu.
- **Aprende com a experiência.** Um grafo de memória registra onde ela encontrou frutas, onde descansou e quais hortas estavam vazias. Essas lembranças influenciam a próxima decisão. Ela usa rotas A* para contornar obstáculos.
- **Percebe o ambiente.** A raposinha distingue a claridade da noite, reconhece rastros recentes que ela mesma deixou e enxerga a fauna a distâncias menores no escuro. O grafo associa observações confirmadas ao período do dia, e essas lembranças podem motivar uma volta à margem.
- **Faz previsões.** Uma rede neural pequena por horta estima a disponibilidade de frutas usando o período e as visitas recentes. Ela aprende ao chegar a um lugar e encontrar frutas ou vê-lo vazio. A estimativa entra na escolha junto com fome, distância e memória. Se o erro continuar alto e parar de cair em duas janelas de 12 visitas, a camada intermediária ganha um neurônio. Cada rede começa com seis e cresce sem um teto fixo. O novo neurônio começa com contribuição zero e aprende nas visitas seguintes. A estrutura e os pesos ficam no salvamento do Supabase.
- **Registra o motivo das escolhas.** Os pensamentos no caderninho são escritos a partir das decisões e experiências da simulação. Você também pode consultar descobertas, aprendizados e atividades de até 24 horas de ausência, simuladas ao reabrir o protótipo.

## O que queremos investigar

Queremos ampliar o grafo de memória e ligá-lo à IA de decisão para relacionar lugares, necessidades e experiências. A ideia é que a raposinha consiga combinar lembranças, formular novas intenções e agir por conta própria. Por exemplo, se a horta habitual ficar vazia várias vezes, ela pode decidir explorar outro canto da floresta e incorporar o que descobrir à sua rotina. O caderninho permitirá acompanhar esse desenvolvimento e entender quais experiências influenciaram cada escolha.

## Controles no PC

| Controle | Ação |
| --- | --- |
| Clique no chão, WASD ou setas | Mover a câmera |
| C | Alternar entre vista de cima e vista baixa |
| Roda do mouse | Aproximar ou afastar a câmera |
| 1 / 2 ou botões na tela | Selecionar toca / horta e clicar no chão |
| E / F ou botões de cuidado | Alimentar / brincar com a raposinha |
| Esc | Fechar o menu de atalhos ou cancelar construção |

## Rodar localmente

Clone o repositório e inicie um servidor HTTP na pasta do projeto.

```sh
git clone https://github.com/iedahirari/raposinha.git
cd raposinha
python3 -m http.server 8000
```

Abra [localhost:8000](http://localhost:8000) e use as setas ou clique no chão para explorar.

## Como funciona

**JavaScript**, **HTML** e **CSS**. O Three.js mostra a clareira e a raposinha modeladas no Blender e exportadas em GLB. A IA por utilidade escolhe ações e o Web Worker calcula o tempo de ausência. O jogo roda no navegador e publica o progresso compartilhado no Supabase. Para hospedar no GitHub Pages, use a branch `main` e a pasta `/ (root)`.

## Avaliar a memória da raposinha

Durante a chuva, a raposinha pode investigar uma toca ou a copa de uma árvore próxima. Quando chega, registra se ficou seca. Os resultados recentes influenciam as próximas escolhas. Quando segue uma pista de um pássaro, registra se ainda havia frutas no destino. A idade da pista e os resultados das visitas anteriores influenciam quanto peso ela dá ao próximo aviso daquele pássaro.

No servidor, o `advance-fox` pode usar a API da OpenAI para escrever uma pergunta de acompanhamento a partir de uma conversa que aconteceu na simulação. O segredo `OPENAI_API_KEY` fica em Edge Functions → Secrets. O intervalo entre tentativas é de 30 minutos, ou cinco minutos após um timeout. Se a API estiver indisponível, a simulação continua e conserva o diálogo original. [OpenAI — Structured Outputs](https://developers.openai.com/api/docs/guides/structured-outputs?api-mode=responses)

Com `GEMINI_API_KEY` em Edge Functions → Secrets, o `advance-fox` usa o Gemini para transformar um cumprimento ou uma pergunta registrados em fala direta no chat. A resposta do animal e o relato original ficam preservados. Quando a chave do Gemini está ausente, a função usa a integração de reflexões da OpenAI. [Gemini — Respostas estruturadas](https://ai.google.dev/gemini-api/docs/structured-output)

Com `INWORLD_API_KEY` no mesmo painel, a função `fox-speech` narra uma conversa quando a pessoa responsável toca em **Ouvir**. Use a chave Standard Base64 do Inworld Portal. O segredo opcional `INWORLD_VOICE_ID` muda a voz de narração. [Inworld — Síntese de voz](https://docs.inworld.ai/quickstart-tts)

Com Python 3 e Node.js, rode `python3 tools/evaluate-memory.py` na raiz do projeto. O script usa a mesma simulação do navegador para verificar a escolha entre duas hortas, a memória após recarregar a percepção em diferentes horários, os rastros próprios e a simulação de 24 horas de ausência.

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
4. No navegador onde a raposinha já está salva, abra o jogo publicado e use **Entrar como responsável → Publicar salvamento deste navegador**. Abra o link em uma janela anônima para conferir a visão de visitante.

A conta responsável envia o progresso a cada 15 segundos com o jogo aberto. A revisão no banco evita que uma aba desatualizada sobrescreva uma versão mais nova. Quando a pessoa responsável volta, o navegador simula a ausência. O navegador mantém a sessão em memória e lê salvamentos locais antigos apenas para a importação inicial. Novas gravações vão ao Supabase.

### Continuar a simulação com o jogo fechado

A Edge Function `advance-fox` usa a mesma simulação do navegador. Ela avança as decisões, memórias e o treino da rede neural e reúne as atividades do servidor no diário. A função aguarda o primeiro salvamento público e pula a atualização quando a conta responsável acabou de salvar. Se outra atualização vencer a corrida pela mesma revisão, esse ciclo do servidor é descartado.

1. Com o projeto Supabase configurado, crie o segredo `FOX_CRON_SECRET` em **Edge Functions → Secrets**. Use um valor aleatório forte e compartilhe-o somente com o agendador.
2. Na raiz do repositório, publique com a CLI do Supabase. A função autentica o agendador pelo próprio segredo.

   ```sh
   supabase functions deploy advance-fox --project-ref SEU_PROJECT_REF --no-verify-jwt
   ```

3. Em **Integrations → Cron**, crie uma tarefa de HTTP POST a cada cinco minutos (`*/5 * * * *`). Aponte para `https://SEU_PROJECT_REF.supabase.co/functions/v1/advance-fox` e envie o cabeçalho `Authorization: Bearer SEU_FOX_CRON_SECRET`. A chave de serviço fica no ambiente da função.
4. Depois de publicar o primeiro salvamento, feche o jogo e confira se a revisão e as atividades avançam ao longo dos próximos ciclos. O agendamento depende de o projeto Supabase estar ativo.

Cada execução simula até dez minutos. Após uma interrupção do agendamento, os ciclos seguintes podem recuperar o atraso gradualmente.

### Voz da raposinha (OpenAI)

A Edge Function `fox-voice` dá voz à raposinha: quando chega um evento novo de `clima` ou `encontro`, ela faz uma pergunta, uma fala ou uma hipótese curta, usando só o que percebeu e o que lembra. A resposta segue um formato fixo (Structured Outputs) e é validada antes de aparecer nos pensamentos. Só a conta responsável faz esse pedido, então ninguém mais gasta seus créditos.

1. Crie o segredo da OpenAI no projeto (o valor fica só no Supabase, nunca no navegador):

   ```sh
   supabase secrets set OPENAI_API_KEY=SUA_CHAVE --project-ref SEU_PROJECT_REF
   ```

   Opcional: `OPENAI_MODEL` troca o modelo (padrão `gpt-5-mini`).
2. Publique a função mantendo a verificação de JWT ligada:

   ```sh
   supabase functions deploy fox-voice --project-ref SEU_PROJECT_REF
   ```

Sem o segredo, a função responde 503 e o jogo segue normalmente, só que sem a voz.

## Horário e clima da clareira

O horário exibido usa o fuso de Suzano, São Paulo (`America/Sao_Paulo`). A claridade segue uma estimativa da posição do sol na cidade. Temperatura, condições atuais, nuvens e precipitação vêm do modelo meteorológico do [Open-Meteo](https://open-meteo.com/).
