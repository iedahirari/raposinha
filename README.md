# 🦊 Raposa de Pedra

**Um projeto experimental de inteligência artificial para uma raposinha que aprende a viver por conta própria.**

A clareira é um ambiente interativo para observar e testar a autonomia da Raposa de Pedra. O objetivo do projeto é investigar como ela pode aprender com o que vive, formar preferências, criar novas rotinas e tomar decisões próprias dentro desse mundo. Você pode cuidar dela e mudar o ambiente para observar como ela reage.

**[Abrir o protótipo no navegador](https://iedahirari.github.io/raposinha/)**

## O que a raposinha já faz

- **Decide por conta própria.** Fome, energia, curiosidade e afinidade influenciam sua rotina. Ela procura abrigo, fareja sementes e pode voltar à margem do lago que descobriu.
- **Aprende com a experiência.** Um grafo de memória registra onde ela encontrou frutas, onde descansou e quais hortas estavam vazias. Essas lembranças influenciam a próxima decisão. Ela usa rotas A* para contornar obstáculos.
- **Registra o motivo das escolhas.** Os pensamentos no caderninho são escritos a partir das decisões e experiências da simulação. Você também pode consultar descobertas, aprendizados e atividades de até 24 horas de ausência, simuladas ao reabrir o protótipo.

## O que queremos investigar

Como a raposinha pode combinar experiências de lugares diferentes, desenvolver hábitos próprios e mudar de estratégia quando o mundo muda. Queremos que seja possível observar esse desenvolvimento ao longo do tempo e entender quais lembranças levaram a cada nova escolha.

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

**JavaScript**, **HTML** e **CSS**. O Canvas desenha a clareira, a IA por utilidade escolhe ações e o Web Worker calcula o tempo de ausência. O jogo roda no navegador, com salvamento local. Para hospedar no GitHub Pages, use a branch `main` e a pasta `/ (root)`.

## Avaliar a memória da raposinha

Com Python 3 e Node.js, rode `python3 tools/evaluate-memory.py` na raiz do projeto. O script usa a mesma simulação do navegador para verificar a escolha entre duas hortas, a memória após recarregar e a simulação de 24 horas de ausência.
