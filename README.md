# 🦊 Raposa de Pedra

**Uma raposinha curiosa. Uma clareira de blocos. Uma rotina que ela mesma inventa.**

Raposa de Pedra é um protótipo de bichinho virtual com câmera de observação. Você explora a clareira, planta uma horta e monta um abrigo. A raposinha aprende onde encontrar comida, fareja sementes e pode vir te cumprimentar por conta própria.

**[Jogar no navegador do PC](https://iedahirari.github.io/raposinha/)** · [Versão privada no ChatGPT Sites](https://raposa-de-pedra.spunkystrawberry5.chatgpt.site)

![Captura da clareira com câmera de observação, com árvores de blocos e o painel da raposinha](docs/clareira.jpg)

## A vida na clareira

- **Autonomia.** Fome, energia, curiosidade e afinidade influenciam o que a raposinha decide fazer.
- **Memória.** Ela lembra dos lugares onde comeu e descansou. Usa rotas A* para contornar árvores e construções.
- **Companhia.** Alimentar e brincar fortalece o vínculo. Ela pode se aproximar por iniciativa própria.
- **Caderninho.** Abra o menu separado para ler pensamentos, descobertas, aprendizados e as atividades das últimas cinco ausências registradas. A simulação cobre até 24 horas de ausência, e o progresso fica salvo no mesmo navegador.

## Controles no PC

| Controle | Ação |
| --- | --- |
| Clique no chão, WASD ou setas | Mover a câmera |
| C | Alternar entre vista de cima e vista baixa |
| Roda do mouse | Aproximar ou afastar a câmera |
| 1 / 2 ou botões na tela | Selecionar toca / horta e clicar no chão |
| E / F ou botões de cuidado | Alimentar / brincar perto da raposinha |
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
