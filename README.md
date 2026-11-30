# 🦊 Raposa de Pedra

**Uma raposinha curiosa. Uma clareira de blocos. Uma rotina que ela mesma inventa.**

Raposa de Pedra é um protótipo de bichinho virtual em primeira pessoa. Você explora a clareira, planta uma horta e monta um abrigo. A raposinha aprende onde encontrar comida, fareja sementes e pode vir te cumprimentar por conta própria.

**[Jogar no navegador do PC](https://iedahirari.github.io/raposinha/)** · [Versão privada no ChatGPT Sites](https://raposa-de-pedra.spunkystrawberry5.chatgpt.site)

![Captura da clareira em primeira pessoa, com árvores de blocos e o painel da raposinha](docs/clareira.jpg)

## A vida na clareira

- **Autonomia.** Fome, energia, curiosidade e afinidade influenciam o que a raposinha decide fazer.
- **Memória.** Ela lembra dos lugares onde comeu e descansou. Usa rotas A* para contornar árvores e construções.
- **Companhia.** Alimentar e brincar fortalece o vínculo. Ela pode se aproximar por iniciativa própria.
- **Diário.** Ao voltar, veja quantas vezes ela comeu, dormiu e encontrou sementes. A simulação cobre até 24 horas de ausência, e o progresso fica salvo no mesmo navegador.

## Controles no PC

| Controle | Ação |
| --- | --- |
| WASD e mouse | Andar e olhar |
| 1 / 2 | Colocar toca / horta à frente |
| E / F | Alimentar / brincar perto da raposinha |
| Esc | Liberar o cursor |

## Rodar localmente

Clone o repositório e inicie um servidor HTTP na pasta do projeto.

```sh
git clone https://github.com/iedahirari/raposinha.git
cd raposinha
python3 -m http.server 8000
```

Abra [localhost:8000](http://localhost:8000) e clique em **Entrar na clareira**.

## Como funciona

**JavaScript**, **HTML** e **CSS**. O Canvas desenha a clareira, a IA por utilidade escolhe ações e o Web Worker calcula o tempo de ausência. O jogo roda no navegador, com salvamento local. Para hospedar no GitHub Pages, use a branch `main` e a pasta `/ (root)`.
