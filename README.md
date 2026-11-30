# Raposa de Pedra

Protótipo de um jogo de bichinho virtual em primeira pessoa. A raposinha de pedra explora a clareira, fareja sementes, procura comida, dorme e às vezes segue o jogador. Tocas e hortas podem ser posicionadas no mundo.

## Jogar no PC

Na pasta do projeto, rode `python3 -m http.server 8000` e abra http://localhost:8000 no navegador.

| Controle | Ação |
| --- | --- |
| WASD e mouse | Andar e olhar |
| 1 / 2 | Colocar toca / horta à frente |
| E / F | Alimentar / brincar perto da raposinha |
| Esc | Liberar o cursor |

A raposinha decide o que fazer com base nas necessidades, nas descobertas e na afinidade. Ela aprende onde encontrar comida e descanso e usa A* para contornar obstáculos. A clareira e o diário ficam salvos no navegador. Ao voltar, o jogo simula até 24 horas de ausência. O projeto é estático e pode ser hospedado pelo GitHub Pages a partir da raiz da branch principal.

O jogo usa JavaScript com módulos ES, HTML e CSS. A simulação roda localmente e o retorno após um período de ausência pode usar um Web Worker.
