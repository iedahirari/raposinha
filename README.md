# 🦊 Raposa de Pedra

**Um projeto experimental de inteligência artificial para uma raposinha que aprende a viver por conta própria.**

A clareira é um ambiente interativo para observar e testar a autonomia da Raposa de Pedra. O objetivo do projeto é investigar como ela pode aprender com o que vive, formar preferências, criar novas rotinas e tomar decisões próprias, como uma raposinha aprendendo a viver na floresta. Você pode cuidar dela e mudar o ambiente para observar como ela reage.

**[Abrir o protótipo no navegador](https://iedahirari.github.io/raposinha/)**

## O que a raposinha já faz

- **Decide por conta própria.** Fome, energia, curiosidade e afinidade influenciam sua rotina. Ela procura abrigo, fareja sementes e pode voltar à margem do lago que descobriu.
- **Aprende com a experiência.** Um grafo de memória registra onde ela encontrou frutas, onde descansou e quais hortas estavam vazias. Essas lembranças influenciam a próxima decisão. Ela usa rotas A* para contornar obstáculos.
- **Percebe o ambiente.** A raposinha distingue a claridade da noite, reconhece rastros recentes que ela mesma deixou e enxerga a fauna a distâncias menores no escuro. O grafo associa observações confirmadas ao período do dia, e essas lembranças podem motivar uma volta à margem.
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

**JavaScript**, **HTML** e **CSS**. O Three.js mostra a clareira e a raposinha modeladas no Blender e exportadas em GLB. A IA por utilidade escolhe ações e o Web Worker calcula o tempo de ausência. O jogo roda no navegador, com salvamento local. Para hospedar no GitHub Pages, use a branch `main` e a pasta `/ (root)`.

## Avaliar a memória da raposinha

Com Python 3 e Node.js, rode `python3 tools/evaluate-memory.py` na raiz do projeto. O script usa a mesma simulação do navegador para verificar a escolha entre duas hortas, a memória após recarregar a percepção em diferentes horários, os rastros próprios e a simulação de 24 horas de ausência.

## Fontes de pesquisa

O projeto simula percepção, memória e decisão. Os testes verificam como esses mecanismos mudam o comportamento da raposinha. A experiência subjetiva permanece uma questão de pesquisa.

- **Indicadores de consciência em IA.** Proposta de avaliar mecanismos internos, com incertezas sobre o que cada indicador implica. [Butlin e colegas](https://doi.org/10.1016/j.tics.2025.10.011)
- **Modelo de si.** Referência para ligar as ações de um agente às consequências percebidas no próprio corpo. [Bongard, Zykov e Lipson](https://pubmed.ncbi.nlm.nih.gov/17110570/)
- **Reconhecimento olfativo.** Inspiração para rastros próprios, junto da discussão sobre o que o teste em cães permite inferir. [Horowitz](https://pubmed.ncbi.nlm.nih.gov/28797909/) · [Limites do teste](https://pubmed.ncbi.nlm.nih.gov/29274762/)
- **Aprendizado de horário e lugar.** Inspiração para associar experiências ao período do dia. [Van der Zee e colegas](https://pubmed.ncbi.nlm.nih.gov/18514517/)
- **Atividade de raposas-vermelhas.** Referência para a atividade ao entardecer e à noite e sua variação conforme o ambiente. [Estudo no *Journal of Zoology*](https://doi.org/10.1111/jzo.12294)
- **Curiosidade e aprendizado.** Referência para orientar a exploração pela oportunidade de aprender. [Oudeyer, Kaplan e Hafner](https://infoscience.epfl.ch/entities/publication/35c38488-2f5f-47c8-b02d-6955cde0fa43/articledetails)
