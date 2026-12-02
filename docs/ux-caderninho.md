# UX do caderninho da raposinha

O caderninho atende dois momentos. Quem acabou de chegar quer entender o que a raposinha está fazendo. Quem volta para acompanhar a evolução quer reencontrar uma pergunta, verificar o que ela aprendeu ou ler o que aconteceu durante a ausência. A revisão combinou a leitura da interface existente com referências de arquitetura da informação e acessibilidade. Os rótulos e a distribuição das abas são hipóteses de design a validar com pessoas.

## Onde encontrar cada coisa

| Aba | Pergunta de quem lê | Primeiro na página | Detalhes disponíveis |
| --- | --- | --- | --- |
| Pensamentos | O que ela pensa e faz agora? | Pensamento e atividade atual | Investigações da raposinha, dúvidas que ouviu dos animais, pensamentos anteriores e atividades recentes |
| Descobertas | O que ela encontrou? Com quem fez amizade? | Resumo das descobertas, sementes e amizades | Lugares, animais que ela conheceu e mudanças da natureza |
| Aprendizados | O que mudou com a experiência? | Total de neurônios de previsão e aprendizados vividos na clareira | Até três leituras recentes, com resumo e acesso ao arquivo de pesquisas |
| Pesquisas | O que ela investigou e onde encontrou a resposta? | Busca e situação da consulta pendente | Resultados recentes primeiro, pergunta, data e hora de Suzano, fonte e observações posteriores |
| Carta | O que aconteceu enquanto estive fora? | Carta mais recente | Diário completo, organizado por período de ausência |

Acompanhar a raposinha continua sendo o centro da experiência. As perguntas dos animais entram no caderno quando ela as ouve, e as conversas continuam no próprio painel da clareira. As abas **Descobertas**, **Aprendizados** e **Pesquisas** distinguem um encontro ou observação, uma lição que ficou e uma consulta a uma fonte.

## Como a pesquisa orientou a interface

- **Reconhecimento.** Os cinco rótulos ficam visíveis ao ler qualquer página. O atalho de **Aprendizados** leva ao arquivo de pesquisas, e a busca aceita palavras do título, da pergunta, do resumo ou da observação, inclusive sem acentos. [Nielsen Norman Group, Recognition Rather Than Recall](https://www.nngroup.com/articles/recognition-and-recall/)
- **Divulgação progressiva.** A leitura começa pelo pensamento atual, pela última pesquisa ou pela carta mais recente. Quem quer conferir o histórico abre o grupo correspondente. Cada pesquisa exibe a pergunta e a data na lista e abre os detalhes no próprio lugar. [Nielsen Norman Group, Progressive Disclosure](https://www.nngroup.com/articles/progressive-disclosure/) · [GOV.UK Design System, Accordion](https://design-system.service.gov.uk/components/accordion/)
- **Abas e teclado.** Cada aba identifica seu painel. As setas mudam de página, Home e End vão às extremidades, e Esc fecha o caderno. O foco retorna ao botão que abriu o diálogo. O cabeçalho fica disponível enquanto a página rola, e o estado selecionado tem indicação visual e semântica. [W3C, Tabs Pattern](https://www.w3.org/WAI/ARIA/apg/patterns/tabs/) · [W3C, Dialog (Modal) Pattern](https://www.w3.org/WAI/ARIA/apg/patterns/dialog-modal/) · [WCAG 2.2](https://www.w3.org/TR/WCAG22/)
- **Validação da arquitetura.** Testar a árvore de navegação antes de explicar a interface revela se os nomes das abas orientam a escolha. Depois, observar as mesmas tarefas no jogo ajuda a distinguir problemas de rótulo, visibilidade e interação. [Nielsen Norman Group, Tree Testing](https://www.nngroup.com/articles/tree-testing/) · [Nielsen Norman Group, Card Sorting and Tree Testing](https://www.nngroup.com/articles/card-sorting-tree-testing-differences/)

## Roteiro para teste com pessoas

1. Ao abrir o caderno, descubra o que a raposinha faz agora.
2. Ache uma dúvida que um animal contou à raposinha e confira se houve um retorno.
3. Encontre o total de neurônios e uma lição que ela tirou das próprias experiências.
4. Localize a pesquisa sobre nuvens e confira quando foi feita e qual fonte ela leu.
5. Leia uma atividade de uma ausência antiga e feche o caderno.

Anotar a primeira escolha de aba, se a pessoa completou cada tarefa, os retornos entre abas e onde precisou de ajuda. Repetir em tela pequena e navegando por teclado. O roteiro ainda não foi realizado com participantes.
