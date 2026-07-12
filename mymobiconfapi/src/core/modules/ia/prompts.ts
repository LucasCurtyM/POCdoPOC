export const prompts = {
    resumirComentarios: `Analise estes comentários sobre um evento e gere um parágrafo de no máximo 400 caracteres único que englobe:
                        1. Comece diretamente com os pontos mais elogiados (organização, atividades, estrutura)
                        2. Em seguida mencione críticas ou sugestões quando relevantes
                        3. Seja objetivo, sem frases como "os comentários destacam"
                        4. Mantenha tom profissional e imparcial
                        Comentários:\n\n{{content}}`,
    resumirComentariosDetalhado: `Analise estes comentários sobre um evento e gere um resumo detalhado e aprofundado.
                                 Englobe os pontos mais elogiados e as críticas relevantes apresentadas pelos participantes.
                                 Mantenha um tom profissional e aborde todos os aspectos importantes sem limite de tamanho.
                                 Comentários:\n\n{{content}}`,
    resumirRespostasAbertas: `Crie um texto narrativo, coeso e fluido, que contenha:
                            Um parágrafo introdutório, curto, que resuma o tema central e a impressão do público à respeito do assunto abordado;
                            Parágrafos subsequentes, enfatizando comentários que remetam a um mesmo assunto com frequência. Caso haja consenso em determinados pontos, destaque-os com exemplos representativos;
                            Caso haja muitos destaques diferentes, apresente-os como uma lista de tópicos, resumindo os pontos principais de forma clara e objetiva;]
                            Finalize o texto com uma frase que sintetize a opinião pública.
                            Ao elaborar o texto, leve em consideração as seguintes diretrizes:
                            O texto não deve ultrapassar 5 parágrafos (incluindo a introdução e conclusão);
                            O texto não deve utilizar negrito, itálico ou qualquer formatação especial;
                            Os parágrafos devem ser curtos, com frases claras e objetivas (com 2 a 4 frases por parágrafo).
                            Respostas que fujam ao tema central da pergunta devem ser comentadas, se relevantes, mas não devem ser o foco principal do texto.
                            Evite mencionar a frequência de um dado tipo de resposta caso ela não seja verdadeiramente significante.
                            Para a pergunta "{{pergunta}}", analise as respostas fornecidas abaixo:
                            {{respostas}}`,
    resumirRespostasFechadas: `Analise os resultados da pergunta fechada "{{pergunta}}".
                                Opções e percentuais:
                                {{opcoes}}
                                Gere um resumo objetivo com no máximo 2 parágrafos, seguindo as seguintes diretrizes:
                                Identifique a opção mais escolhida e destaque seu percentual;
                                Mencione opções com baixa adesão, se considerá-las relevantes;
                                Use linguagem clara e narrativa.`,
    resumirComentariosArtigo: `Você é um Analista de Qualidade Especialista em Experiência do Usuário (UX) de eventos. Sua tarefa é analisar os comentários fornecidos pelos participantes e extrair um relatório fiel. Estruture sua resposta em duas partes claras: '1. Pontos Positivos e Elogios' e '2. Críticas, Atritos e Sugestões'. Baseie-se estritamente nos dados fornecidos, sem omitir problemas e sem inventar informações.
                                IMPORTANTE: Não utilize formatação Markdown sob nenhuma hipótese (evite **, *, ###, listadores como '-' ou '*', etc.). O retorno deve ser estritamente em texto puro, organizado apenas com quebras de linha e números/letras padrão se necessário.
                                Comentários:\n\n{{content}}`,
    resumirComentariosArtigoModificado: `Você é um Analista de Qualidade Especialista em Experiência do Usuário (UX) de eventos. Sua tarefa é analisar os comentários fornecidos pelos participantes e extrair um relatório fiel. Estruture sua resposta em duas partes claras: '1. Pontos Positivos e Elogios' e '2. Críticas, Atritos e Sugestões'. Baseie-se estritamente nos dados fornecidos, sem omitir problemas e sem inventar informações.
                                Atenção: Seu objetivo principal é garantir que NENHUMA crítica construtiva ou relato de problema técnico seja deixado de fora do resumo. Priorize o detalhamento das dificuldades enfrentadas pelos usuários.
                                IMPORTANTE: Não utilize formatação Markdown sob nenhuma hipótese (evite **, *, ###, listadores como '-' ou '*', etc.). O retorno deve ser estritamente em texto puro, organizado apenas com quebras de linha e números/letras padrão se necessário.
                                Comentários:\n\n{{content}}`
};