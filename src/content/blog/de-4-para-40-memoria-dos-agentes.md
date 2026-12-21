---
title: 'De 4 para 40: o que aprendi trocando o modelo de embedding da memória dos meus agentes'
description: 'Troquei o nomic-embed-text pelo embeddinggemma na memória semântica do meu Claude Code. A busca passou a acertar três vezes mais, mas o maior ganho veio de outro lugar.'
pubDate: '2026-12-20'
---

Trabalho todo dia com o Claude Code, em vários projetos. Para não precisar explicar a mesma decisão toda semana, montei uma memória para os agentes. Ao fim de cada sessão, as decisões, os aprendizados e as pendências viram registros. Esses registros passam por consolidação e curadoria e entram num banco vetorial local, um por projeto, com embeddings gerados pelo Ollama na própria máquina. A cada mensagem que eu mando, um hook busca nesse banco o que tem a ver com a pergunta e entrega ao assistente antes da resposta.

Na teoria, funcionava. Na prática, o registro certo quase sempre existia e quase nunca chegava. Este texto conta como medi isso, o que mudou ao trocar o modelo de embedding e por que a troca de modelo não foi o ganho maior.

## O problema: o registro existia, mas não aparecia

O modelo era o `nomic-embed-text`, uma escolha comum para embeddings locais. Escrevi 40 perguntas cuja resposta estava num registro conhecido. Algumas eram curtas. Outras ficavam no meio de uma mensagem longa, como acontece no uso real. Para cada uma, conferi se o registro certo voltava na busca.

Com a configuração da época, a memória certa chegava ao assistente em 30% das perguntas curtas e em 23% das longas. E o pior: sem nenhum corte de distância, o `nomic-embed-text` empatava com uma busca por palavras (BM25). O banco vetorial não estava acrescentando quase nada.

## Quatro modelos e uma busca por palavras

Rodei as mesmas 40 perguntas contra quatro modelos locais, todos via Ollama, e contra o BM25. A tabela mostra a chance de a memória certa estar entre os cinco primeiros resultados e o MRR, que vai de 0 a 1 e sobe quando ela aparece mais perto do topo.

| Modelo | Curta: entre os 5 | Curta: MRR | Longa: entre os 5 | Longa: MRR |
| --- | --- | --- | --- | --- |
| `nomic-embed-text` (antes) | 43% | 0,33 | 23% | 0,20 |
| **`embeddinggemma`** | **93%** | **0,78** | **73%** | **0,60** |
| `bge-m3` | 85% | 0,71 | 75% | 0,50 |
| `qwen3-embedding:0.6b` | 75% | 0,63 | 58% | 0,47 |
| Busca por palavras (BM25) | 45% | 0,30 | 30% | 0,19 |

O `embeddinggemma` venceu com folga nas perguntas curtas. Nas longas, ele e o `bge-m3` ficaram próximos, e com 40 perguntas uma diferença de poucos pontos não é conclusiva. Usar os prefixos oficiais do `nomic-embed-text` não o salvou: ficou em 30% nas curtas e 25% nas longas. Também testei o `qwen2.5:7b`, que já estava instalado, mas ele é modelo de conversa e o Ollama recusa gerar vetores com ele.

## A configuração mudou junto

Trocar só o modelo não bastava. Junto com ele vieram:

- prefixos próprios para documento e para consulta, como o `embeddinggemma` espera;
- 8 resultados por consulta, em vez de 5;
- um corte de distância recalibrado para a escala do modelo novo;
- mais espaço para o texto das memórias em cada mensagem;
- mensagens acima do limite do modelo passaram a ser cortadas. Antes, a busca simplesmente falhava.

Com o modelo e a configuração novos, a memória certa passou a chegar em 93% das perguntas curtas e em 70% das longas. É cerca de três vezes mais. Depois da instalação, repeti o teste pelo hook real, com as 40 perguntas e mais 32 novas: 92% de acerto nas curtas e 69% nas longas, em 144 consultas sem nenhum erro.

## O maior ganho não foi o modelo

Perguntas escritas por mim, sabendo onde estava a resposta, medem o melhor caso. Eu queria saber o efeito no uso real. Sorteei 150 mensagens reais minhas, entre 354 de agosto a dezembro, em quatro projetos. Rodei cada uma no sistema antigo e no novo, sobre o mesmo banco. Cada mensagem só podia receber memórias registradas antes dela.

Para julgar o que era útil, usei dois modelos, Sonnet e Haiku. Eles não sabiam de qual sistema vinha cada memória. Só contei como útil a memória que os dois marcaram, e falar do mesmo assunto não bastava.

| A cada 100 mensagens | Antes | Agora |
| --- | --- | --- |
| Mensagens em que o hook consultava o banco | 13 | 100 |
| Com memória útil, quando o banco é consultado | 29 | 40 |
| **Com memória útil, no total** | **cerca de 4** | **cerca de 40** |

O salto de 4 para 40 tem duas causas, e a maior não é o modelo.

**Alcance, de 13 para 100.** O hook antigo só agia se a mensagem citasse o nome do projeto ou se a sessão estivesse aberta na pasta de planejamento. Quando eu trabalhava direto no repositório, ele quase nunca consultava o banco. Agora ele reconhece o projeto pela pasta. Essa mudança, que não tem nada de embedding, multiplicou o efeito por quase oito.

**Modelo e configuração, de 29 para 40.** São 36% a mais, com as mesmas mensagens e as mesmas memórias. A margem de erro dessa diferença vai de 3 a 18 pontos. O valor absoluto depende do rigor do avaliador: só com o Haiku, por exemplo, iria de 55% para 75%. Mas o ganho relativo ficou parecido nas três leituras, entre 33% e 36%.

## O que não melhorou

A simulação também mostrou o que a troca não resolveu.

**A precisão continuou baixa.** Só 1 em cada 10 memórias entregues era útil, antes e depois. O sistema novo achava mais porque buscava melhor e entregava mais: 5,9 memórias por mensagem, contra 3,3. E isso tinha custo, porque o texto de memória por consulta subiu de cerca de 900 para 1.630 caracteres.

Ataquei a precisão com duas mudanças. A primeira: uma memória já entregue não volta na mesma sessão. A segunda é um corte relativo: além do limite absoluto de distância, só entra memória que esteja até 0,06 da mais próxima. Para não calibrar e avaliar com os mesmos dados, ajustei com metade das 354 mensagens e medi na outra metade:

| A cada mensagem | Antes do ajuste | Depois |
| --- | --- | --- |
| Memórias entregues | 6,4 | 1,5 |
| Caracteres de memória | 1.885 | 425 |
| Precisão | 8% | 11% |
| Mensagens com memória útil disponível | 31% | 33% |
| Perguntas fora do domínio que trazem memória | 3% | 0% |

A precisão quase não subiu, porque a maioria das mensagens ("pode aplicar", "merge feito") não precisa de memória nenhuma. O que mudou foi o volume: o assistente passou a receber um quarto do texto, com o mesmo alcance. Também testei um filtro com um modelo local de conversa decidindo o que era relevante. Ele levava mais de 5 segundos por mensagem, acima do limite de 3 segundos que dou ao hook, e ficou de fora.

## Ruído e custo

Para medir ruído, fiz quinze perguntas absurdas, como receita de pão e copa do mundo, contra o banco de cada projeto. Com o modelo antigo, toda pergunta absurda escondida numa mensagem longa trazia alguma memória: 100%. Com o novo, 10%. Nas perguntas curtas, o ruído ficou entre 0% e 1%.

O custo local subiu, mas pouco:

| | `nomic-embed-text` | `embeddinggemma` |
| --- | --- | --- |
| Modelo em disco | 274 MB | 621 MB |
| Memória com o modelo carregado | 323 MB | 679 MB |
| Tempo por consulta | 7 ms | 9 ms |

## Limites desta medição

- As 40 perguntas foram escritas por quem via as memórias, então o acerto no uso real pode ser menor.
- A resposta certa foi conferida por um trecho esperado no texto, não por avaliação humana de cada resultado.
- Tudo aqui mede se a memória aparece, não se a resposta final do assistente melhora. Também não medi tempo economizado.
- O "cerca de 4" é uma conta (13% de 29%), não uma contagem direta.
- Os bancos no modelo antigo foram apagados depois da migração. Estes números são o registro final da comparação, e ela não pode mais ser refeita.

## O que levo disso

**Meça antes de trocar.** Eu achava que o problema era o modelo. Ele era parte do problema, mas sem as 40 perguntas eu nunca teria visto que meu banco vetorial empatava com uma busca por palavras.

**Olhe o caminho inteiro, não só o componente.** O melhor modelo do teste valeria pouco se o hook continuasse consultando o banco em 13 de cada 100 mensagens. O maior ganho veio de uma regra de roteamento, não de embedding.

**Achar mais não é achar melhor.** O modelo novo trouxe mais memórias certas, e também mais memórias inúteis. Foi preciso um segundo ajuste, medido em dados separados, para entregar menos texto sem perder alcance.

**Separe quem decide de quem avalia.** Dois avaliadores às cegas, com a regra de só contar o que os dois concordam, deram números mais baixos e mais honestos do que qualquer um deles sozinho.

O próximo passo é medir com o uso: pegar uma amostra de mensagens reais, ver se a memória entregue ajudava e se o assistente de fato a usou.
