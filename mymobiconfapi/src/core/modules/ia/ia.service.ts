import { Injectable, Logger } from '@nestjs/common';
import OpenAI from 'openai';
import {
  BadRequestException,
  InternalServerErrorException,
} from '@nestjs/common/exceptions';
import { prompts } from './prompts';
import { ConfigService } from '@nestjs/config';
import { AppI18nService } from '../../i18n/app-i18n.service';

@Injectable()
export class IaService {
  private readonly logger = new Logger(IaService.name);
  private readonly client: OpenAI;
  private readonly model: string;

  constructor(private readonly appI18n: AppI18nService) {
    const baseURL = process.env.IA_API_ENDPOINT;
    const apiKey = process.env.IA_TOKEN;
    this.model = process.env.IA_MODELO;

    this.logger.log(
      `Inicializando IaService: model=${this.model}, endpoint=${baseURL}`
    );

    if (!baseURL || !apiKey || !this.model) {
      const missing = [];
      if (!baseURL) missing.push('IA_API_ENDPOINT');
      if (!apiKey) missing.push('IA_TOKEN');
      if (!this.model) missing.push('IA_MODELO');
      this.logger.error(
        `Configuração de IA incompleta. Faltando: ${missing.join(', ')}`
      );
      throw new InternalServerErrorException(
        'Configuração indevida do modelo de IA.'
      );
    }

    this.client = new OpenAI({
      baseURL,
      apiKey,
    });
    this.logger.log('Cliente OpenAI inicializado com sucesso.');
  }

  private async callOpenAI(
    fn: () => Promise<OpenAI.Chat.Completions.ChatCompletion>,
    retries = 3
  ): Promise<OpenAI.Chat.Completions.ChatCompletion> {
    const start = Date.now();
    try {
      this.logger.debug(
        `[callOpenAI] Chamando API... (tentativa ${4 - retries})`
      );
      const result = await fn();
      const duration = Date.now() - start;
      this.logger.log(
        `[callOpenAI] Sucesso em ${duration}ms. Tokens: ${result.usage?.total_tokens || 'N/A'}`
      );
      return result;
    } catch (error: any) {
      const duration = Date.now() - start;
      this.logger.error(
        `[callOpenAI] Erro após ${duration}ms. Status: ${error.status}. Mensagem: ${error.message}`
      );
      if (error.response) {
        this.logger.error(
          `[callOpenAI] Detalhes do erro: ${JSON.stringify(error.response.data || error.response)}`
        );
      }

      if (retries > 0 && (error.status === 429 || error.status >= 500)) {
        const delay = 1000 * Math.pow(2, 4 - retries); // 2s, 4s, 8s
        this.logger.warn(`[callOpenAI] Retentando em ${delay}ms...`);
        await new Promise((resolve) => setTimeout(resolve, delay));
        return this.callOpenAI(fn, retries - 1);
      }
      throw error;
    }
  }

  async resumirComentarios(content: string[]): Promise<string> {
    this.logger.log(
      `[resumirComentarios] Iniciando com ${content.length} comentários.`
    );
    if (!content || content.length === 0) {
      this.logger.warn('[resumirComentarios] Conteúdo vazio recebido.');
      throw new BadRequestException(
        this.appI18n.t('core.IA.LISTA_COMENTARIOS_VAZIA')
      );
    }

    const prompt = prompts.resumirComentarios.replace(
      '{{content}}',
      content.join('\n')
    );

    this.logger.log(
      `[resumirComentarios] Prompt enviado: ${prompt.substring(0, 500)}...`
    );

    const resposta = await this.callOpenAI(() =>
      this.client.chat.completions.create({
        messages: [
          {
            role: 'system',
            content:
              'Você é um analista especializado em sintetizar feedback sobre eventos de forma clara e direta.',
          },
          { role: 'user', content: prompt },
        ],
        model: this.model,
        temperature: 0.7,
        max_tokens: 500,
      })
    );

    const result = resposta.choices[0]?.message?.content?.trim();
    if (!result) {
      this.logger.warn('[resumirComentarios] IA retornou conteúdo vazio.');
      return '';
    }

    this.logger.log(
      `[resumirComentarios] Sucesso. Resumo (parcial): ${result.substring(0, 100)}...`
    );
    return result;
  }

  async resumirRespostasAbertas(
    pergunta: string,
    respostas: string[]
  ): Promise<string> {
    this.logger.log(
      `[resumirRespostasAbertas] Iniciando para pergunta: "${pergunta}" com ${respostas.length} respostas.`
    );
    if (!pergunta || !respostas || respostas.length === 0) {
      this.logger.warn('[resumirRespostasAbertas] Dados incompletos recebidos.');
      throw new BadRequestException(
        this.appI18n.t('core.IA.PERGUNTA_E_RESPOSTAS_OBRIGATORIAS')
      );
    }

    try {
      const prompt = `Você é um analista especializado em gerar resumos detalhados de respostas abertas de questionários.

Analise cuidadosamente as respostas abaixo para a pergunta: "${pergunta}".

Crie um texto narrativo, coeso e fluido, que contenha:

- Um parágrafo inicial curto que resuma o sentimento geral, o tema central e a impressão geral das respostas.
- Parágrafos subsequentes curtos, focados em momentos ou pontos mais citados, com exemplos específicos e menções frequentes.
- Quando houver muitos destaques diferentes, apresente-os em uma lista de tópicos clara e objetiva.
- Finalize com uma frase breve que sintetize a atmosfera geral e o impacto da experiência.
- Nunca ultrapasse 5 parágrafos no total (5 partes).
- Não utilize caracteres com negrito ou itálico.

Evite parágrafos longos: escreva frases claras e diretas, usando parágrafos curtos (2 a 4 frases cada).

Exemplo de tom e detalhamento (não copie o texto, apenas siga o estilo):

As respostas revelaram uma forte conexão emocional das participantes com o evento. Os momentos mais marcantes foram relacionados à interação humana, representatividade e inspiração.

O destaque absoluto foi a palestra da Embraer, especialmente o relato de vida da colaboradora Marinalva, considerado emocionante e motivador. Essa fala representou a presença feminina na tecnologia.

A foto oficial com as camisetas do Meninas Digitais foi mencionada como um momento simbólico de união e orgulho coletivo.

Outros momentos de impacto incluíram:
- Apresentações de projetos parceiros, que promoveram troca de experiências;
- Mesas redondas e palestras, elogiadas pela profundidade;
- Dinâmicas de gamificação, que incentivaram a participação.

Por fim, algumas respostas afirmaram que “tudo foi marcante”, mostrando o impacto geral do evento.

Respostas:
${respostas.join('\n')}

Resumo detalhado:`;

      this.logger.log(
        `[resumirRespostasAbertas] Prompt enviado (parcial): ${prompt.substring(0, 500)}...`
      );

      const resposta = await this.callOpenAI(() =>
        this.client.chat.completions.create({
          model: this.model,
          messages: [
            {
              role: 'system',
              content:
                'Você é um assistente especializado em analisar respostas abertas de questionários e criar resumos objetivos, narrativos e ricos em detalhes.',
            },
            {
              role: 'user',
              content: prompt,
            },
          ],
          temperature: 0.7,
          max_tokens: 500,
        })
      );

      const result = resposta.choices[0]?.message?.content?.trim();
      if (!result) {
        this.logger.warn('[resumirRespostasAbertas] IA retornou conteúdo vazio.');
        return '';
      }

      this.logger.log(
        `[resumirRespostasAbertas] Sucesso. Resumo (parcial): ${result.substring(0, 100)}...`
      );
      return result;
    } catch (error) {
      this.logger.error(
        `[resumirRespostasAbertas] Erro ao processar: ${error.message}`
      );
      throw new InternalServerErrorException(
        `Erro ao resumir respostas abertas: ${error.message}`
      );
    }
  }

  async resumirRespostasFechadas(
    pergunta: string,
    opcoes: { [opcao: string]: number }[]
  ): Promise<string> {
    this.logger.log(`[resumirRespostasFechadas] Iniciando para: "${pergunta}".`);
    const prompt = prompts.resumirRespostasFechadas
      .replace('{{pergunta}}', pergunta)
      .replace('{{opcoes}}', JSON.stringify(opcoes));

    this.logger.log(`[resumirRespostasFechadas] Prompt: ${prompt}`);

    const resposta = await this.callOpenAI(() =>
      this.client.chat.completions.create({
        model: this.model,
        messages: [
          {
            role: 'system',
            content:
              'Você é especialista em análise de estatísticas de questionários.',
          },
          { role: 'user', content: prompt },
        ],
        temperature: 0.6,
        max_tokens: 300,
      })
    );

    const result = resposta.choices[0]?.message?.content?.trim();
    if (!result) {
      this.logger.warn('[resumirRespostasFechadas] IA retornou conteúdo vazio.');
      return '';
    }

    this.logger.log(`[resumirRespostasFechadas] Sucesso: ${result.substring(0, 100)}...`);
    return result;
  }

  // As 2 funções a baixo foram foitas pelo chat estao em teste
  async gerarDiagnosticoGeralEstatisticas(dados: {
    totalParticipantes: number;
    totalAtividades: number;
    totalCheckins: number;
    totalPerguntas: number;
    totalComentarios: number;
  }): Promise<string> {
    this.logger.log('[gerarDiagnosticoGeralEstatisticas] Gerando diagnóstico.');
    // 🔹 Cálculos auxiliares (seguros e não afirmativos)
    const mediaCheckinsPorParticipante =
      dados.totalParticipantes > 0
        ? (dados.totalCheckins / dados.totalParticipantes).toFixed(2)
        : '0';

    const mediaCheckinsPorAtividade =
      dados.totalAtividades > 0
        ? (dados.totalCheckins / dados.totalAtividades).toFixed(2)
        : '0';

    const mediaPerguntasPorAtividade =
      dados.totalAtividades > 0
        ? (dados.totalPerguntas / dados.totalAtividades).toFixed(2)
        : '0';

    const totalInteracoes = dados.totalPerguntas + dados.totalComentarios;

    const prompt = `
Com base nos dados abaixo, redija um parágrafo analítico,
com linguagem profissional, institucional e cautelosa,
como se fosse escrito por um analista humano.

Diretrizes obrigatórias:
- NÃO faça afirmações absolutas ou conclusivas
- Utilize termos como "indica", "sugere", "observa-se", "pode estar associado"
- Não presuma presença física, intenção ou satisfação dos participantes
- Trate check-ins, perguntas e comentários como sinais de interação
- Máximo de 4 frases

Dados gerais do evento:
- Participantes cadastrados: ${dados.totalParticipantes}
- Atividades realizadas: ${dados.totalAtividades}
- Total de check-ins registrados: ${dados.totalCheckins}
- Total de perguntas: ${dados.totalPerguntas}
- Total de comentários: ${dados.totalComentarios}

Indicadores derivados:
- Média de check-ins por participante: ${mediaCheckinsPorParticipante}
- Média de check-ins por atividade: ${mediaCheckinsPorAtividade}
- Média de perguntas por atividade: ${mediaPerguntasPorAtividade}
- Total de interações (perguntas + comentários): ${totalInteracoes}
`;

    const resposta = await this.callOpenAI(() =>
      this.client.chat.completions.create({
        model: this.model,
        messages: [
          {
            role: 'system',
            content:
              'Você é um analista de eventos que interpreta dados com cautela e neutralidade.',
          },
          { role: 'user', content: prompt },
        ],
        temperature: 0.5,
        max_tokens: 180,
      })
    );

    const result = resposta.choices[0]?.message?.content?.trim();
    if (!result) {
      this.logger.warn('[gerarDiagnosticoGeralEstatisticas] Conteúdo vazio.');
      return '';
    }
    this.logger.log(`[gerarDiagnosticoGeralEstatisticas] Sucesso.`);
    return result;
  }

  async gerarDiagnosticoRankingCheckinsPorAtividade(dados: {
    totalCheckinsEvento: number;
    atividades: {
      totalCheckins: number;
    }[];
  }): Promise<string> {
    this.logger.log(
      '[gerarDiagnosticoRankingCheckinsPorAtividade] Iniciando análise de ranking.'
    );
    if (!dados.atividades?.length || dados.totalCheckinsEvento === 0) {
      this.logger.warn(
        '[gerarDiagnosticoRankingCheckinsPorAtividade] Dados insuficientes.'
      );
      return 'Os dados disponíveis não permitem uma análise consistente do ranking de check-ins por atividade.';
    }

    /* =========================
     ORDENAÇÃO E RECORTE
     ========================= */
    const ranking = [...dados.atividades]
      .sort((a, b) => (b.totalCheckins || 0) - (a.totalCheckins || 0))
      .slice(0, 10);

    const totalRanking = ranking.reduce(
      (acc, item) => acc + (item.totalCheckins || 0),
      0
    );

    /* =========================
     INDICADORES DERIVADOS
     ========================= */
    const top1 = ranking[0]?.totalCheckins || 0;

    const top3 = ranking
      .slice(0, 3)
      .reduce((acc, item) => acc + item.totalCheckins, 0);

    const top5 = ranking
      .slice(0, 5)
      .reduce((acc, item) => acc + item.totalCheckins, 0);

    const mediaPorAtividade =
      ranking.length > 0 ? Math.round(totalRanking / ranking.length) : 0;

    const percentualEvento = (valor: number) =>
      dados.totalCheckinsEvento > 0
        ? ((valor / dados.totalCheckinsEvento) * 100).toFixed(1)
        : '0';

    /* =========================
     PROMPT ANALÍTICO
     ========================= */
    const prompt = `
Com base nos dados a seguir, redija um parágrafo analítico,
com linguagem profissional, institucional e cautelosa,
como se fosse elaborado por um analista humano.

Diretrizes obrigatórias:
- NÃO faça afirmações absolutas ou causais
- Utilize termos como "observa-se", "indica", "sugere", "pode estar associado"
- Não presuma presença, interesse, adesão ou satisfação dos participantes
- Trate check-ins como sinais de interação registrados no sistema
- Reconheça que o ranking representa apenas um recorte das atividades
- Máximo de 4 frases

Dados consolidados do evento:
- Total de check-ins registrados: ${dados.totalCheckinsEvento}

Recorte analisado (Top 10 atividades):
- Check-ins considerados no ranking: ${totalRanking}
- Média de check-ins por atividade no ranking: ${mediaPorAtividade}

Indicadores de distribuição:
- Atividade com maior volume relativo: ${percentualEvento(top1)}% dos check-ins do evento
- Conjunto das 3 atividades mais recorrentes: ${percentualEvento(top3)}%
- Conjunto das 5 atividades mais recorrentes: ${percentualEvento(top5)}%
`;

    const resposta = await this.callOpenAI(() =>
      this.client.chat.completions.create({
        model: this.model,
        messages: [
          {
            role: 'system',
            content:
              'Você é um analista de eventos que interpreta dados de forma cautelosa, abstrata e não conclusiva, evitando inferências diretas sobre comportamento humano.',
          },
          { role: 'user', content: prompt },
        ],
        temperature: 0.5,
        max_tokens: 180,
      })
    );

    const result = resposta.choices[0]?.message?.content?.trim();
    if (!result) {
      this.logger.warn(
        '[gerarDiagnosticoRankingCheckinsPorAtividade] Conteúdo vazio.'
      );
      return '';
    }
    this.logger.log('[gerarDiagnosticoRankingCheckinsPorAtividade] Sucesso.');
    return result;
  }

  async gerarDiagnosticoMovimentacaoPorDia(
    dados: {
      data: string;
      totalCheckins: number;
      totalAtividades: number;
    }[]
  ): Promise<string> {
    this.logger.log(
      `[gerarDiagnosticoMovimentacaoPorDia] Analisando ${dados.length} dias.`
    );
    if (!dados?.length) {
      this.logger.warn('[gerarDiagnosticoMovimentacaoPorDia] Sem dados.');
      return 'Os dados disponíveis não permitem uma análise consistente da movimentação diária do evento.';
    }

    /* =========================
     ORDENAÇÃO TEMPORAL
     ========================= */
    const diasOrdenados = [...dados].sort(
      (a, b) => new Date(a.data).getTime() - new Date(b.data).getTime()
    );

    /* =========================
     CÁLCULOS AUXILIARES
     ========================= */
    const totalCheckinsPeriodo = diasOrdenados.reduce(
      (acc, d) => acc + d.totalCheckins,
      0
    );

    const totalAtividadesPeriodo = diasOrdenados.reduce(
      (acc, d) => acc + d.totalAtividades,
      0
    );

    const mediaCheckinsPorDia =
      diasOrdenados.length > 0
        ? Math.round(totalCheckinsPeriodo / diasOrdenados.length)
        : 0;

    const mediaAtividadesPorDia =
      diasOrdenados.length > 0
        ? Math.round(totalAtividadesPeriodo / diasOrdenados.length)
        : 0;

    const diaMaiorCheckins = diasOrdenados.reduce((prev, curr) =>
      curr.totalCheckins > prev.totalCheckins ? curr : prev
    );

    const diaMenorCheckins = diasOrdenados.reduce((prev, curr) =>
      curr.totalCheckins < prev.totalCheckins ? curr : prev
    );

    /* =========================
     PROMPT ANALÍTICO
     ========================= */
    const prompt = `
Com base nos dados a seguir, elabore uma análise narrativa e analítica
sobre a movimentação diária do evento, com linguagem profissional,
institucional e cautelosa, como se fosse escrita por um analista humano.

Diretrizes obrigatórias:
- NÃO faça afirmações absolutas ou causais
- Utilize termos como "observa-se", "indica", "sugere", "pode estar associado"
- Não presuma presença física, interesse ou engajamento dos participantes
- Trate check-ins como sinais de interação registrados no sistema
- Reconheça variações naturais entre os dias do evento
- Máximo de 4 frases

Contexto geral do período analisado:
- Total de dias analisados: ${diasOrdenados.length}
- Total de check-ins no período: ${totalCheckinsPeriodo}
- Média aproximada de check-ins por dia: ${mediaCheckinsPorDia}
- Média aproximada de atividades por dia: ${mediaAtividadesPorDia}

Indicadores de variação diária:
- Dia com maior volume relativo de check-ins: ${diaMaiorCheckins.data} (${diaMaiorCheckins.totalCheckins} registros)
- Dia com menor volume relativo de check-ins: ${diaMenorCheckins.data} (${diaMenorCheckins.totalCheckins} registros)

Dados detalhados por dia:
${diasOrdenados
  .map(
    (d) =>
      `- ${d.data}: ${d.totalCheckins} check-ins distribuídos em ${d.totalAtividades} atividades`
  )
  .join('\n')}
`;

    const resposta = await this.callOpenAI(() =>
      this.client.chat.completions.create({
        model: this.model,
        messages: [
          {
            role: 'system',
            content:
              'Você é um analista de eventos que interpreta dados de forma neutra, cautelosa e não conclusiva, evitando inferências diretas sobre comportamento humano.',
          },
          { role: 'user', content: prompt },
        ],
        temperature: 0.55,
        max_tokens: 300,
      })
    );

    const result = resposta.choices[0]?.message?.content?.trim();
    if (!result) {
      this.logger.warn('[gerarDiagnosticoMovimentacaoPorDia] Conteúdo vazio.');
      return '';
    }
    this.logger.log('[gerarDiagnosticoMovimentacaoPorDia] Sucesso.');
    return result;
  }

  async gerarResumoAnaliticoMovimentacaoDiaria(dados: {
    data: string;
    atividades: {
      nome: string;
      totalCheckins: number;
      totalParticipacoes: number;
      totalPerguntas: number;
    }[];
  }): Promise<string> {
    this.logger.log(
      `[gerarResumoAnaliticoMovimentacaoDiaria] Analisando dia ${dados.data}.`
    );
    if (!dados.atividades || dados.atividades.length === 0) {
      this.logger.warn(
        `[gerarResumoAnaliticoMovimentacaoDiaria] Sem atividades para o dia ${dados.data}.`
      );
      return `No dia ${dados.data}, não foram registradas atividades com movimentação mensurável no sistema.`;
    }

    const totalCheckins = dados.atividades.reduce(
      (soma, a) => soma + (a.totalCheckins || 0),
      0
    );

    const totalParticipacoes = dados.atividades.reduce(
      (soma, a) => soma + (a.totalParticipacoes || 0),
      0
    );

    const totalPerguntas = dados.atividades.reduce(
      (soma, a) => soma + (a.totalPerguntas || 0),
      0
    );

    const quantidadeAtividades = dados.atividades.length;

    const prompt = `
Com base nos dados abaixo, elabore um resumo analítico e narrativo
sobre a movimentação do evento no dia ${dados.data}, utilizando
linguagem profissional, institucional e cautelosa, como se fosse
escrito por um analista humano.

Diretrizes obrigatórias:
- NÃO faça afirmações absolutas ou causais
- NÃO cite os dias
- Utilize termos como "observa-se", "indica", "sugere", "pode estar associado"
- Não presuma presença física, interesse ou engajamento dos participantes
- Trate check-ins, adições à agenda e perguntas como registros de interação no sistema
- Reconheça variações naturais de comportamento entre atividades
- MÁXIMO de 2 frases curtas e objetivas (aprox. 30 palavras). SEJA CONCISO.

Resumo quantitativo do dia:
- Atividades realizadas: ${quantidadeAtividades}
- Total de check-ins registrados: ${totalCheckins}
- Total de adições à agenda: ${totalParticipacoes}
- Total de perguntas registradas: ${totalPerguntas}

Distribuição por atividade:
${dados.atividades
  .map(
    (a) =>
      `- ${a.nome}: ${a.totalCheckins} check-ins, ${a.totalParticipacoes} adições à agenda e ${a.totalPerguntas} perguntas`
  )
  .join('\n')}
`;

    const resposta = await this.callOpenAI(() =>
      this.client.chat.completions.create({
        model: this.model,
        messages: [
          {
            role: 'system',
            content:
              'Você é um analista de eventos. Responda APENAS com um único parágrafo contínuo. NUNCA use quebras de linha.',
          },
          { role: 'user', content: prompt },
        ],
        temperature: 0.5,
        max_tokens: 180,
      })
    );

    const result = resposta.choices[0]?.message?.content?.trim();
    if (!result) {
      this.logger.warn(
        '[gerarResumoAnaliticoMovimentacaoDiaria] Conteúdo vazio.'
      );
      return '';
    }
    this.logger.log('[gerarResumoAnaliticoMovimentacaoDiaria] Sucesso.');
    return result;
  }

  async gerarResumoArtigoBaseline(comentarios: string[]): Promise<string> {
    this.logger.log(`[gerarResumoArtigoBaseline] Iniciando com ${comentarios.length} comentários.`);
    if (!comentarios || comentarios.length === 0) {
      throw new BadRequestException('A lista de comentários está vazia.');
    }

    const prompt = prompts.resumirComentarios.replace(
      '{{content}}',
      comentarios.join('\n')
    );

    const resposta = await this.callOpenAI(() =>
      this.client.chat.completions.create({
        messages: [
          {
            role: 'system',
            content: 'Você é um analista especializado em sintetizar feedback sobre eventos de forma clara e direta.',
          },
          { role: 'user', content: prompt },
        ],
        model: this.model,
        temperature: 0.7,
        max_tokens: 500,
      })
    );

    return resposta.choices[0]?.message?.content?.trim() || '';
  }

  async gerarResumoArtigoPadrao(comentarios: string[]): Promise<string> {
    this.logger.log(`[gerarResumoArtigoPadrao] Iniciando com ${comentarios.length} comentários.`);
    if (!comentarios || comentarios.length === 0) {
      throw new BadRequestException('A lista de comentários está vazia.');
    }

    const prompt = prompts.resumirComentariosArtigo.replace(
      '{{content}}',
      comentarios.join('\n')
    );

    const resposta = await this.callOpenAI(() =>
      this.client.chat.completions.create({
        messages: [
          {
            role: 'system',
            content: 'Você é um assistente de IA focado em análise qualitativa rigorosa.',
          },
          { role: 'user', content: prompt },
        ],
        model: this.model,
        temperature: 0.7,
      })
    );

    return resposta.choices[0]?.message?.content?.trim() || '';
  }

  async gerarResumoArtigoModificado(comentarios: string[]): Promise<string> {
    this.logger.log(`[gerarResumoArtigoModificado] Iniciando com ${comentarios.length} comentários.`);
    if (!comentarios || comentarios.length === 0) {
      throw new BadRequestException('A lista de comentários está vazia.');
    }

    const prompt = prompts.resumirComentariosArtigoModificado.replace(
      '{{content}}',
      comentarios.join('\n')
    );

    const resposta = await this.callOpenAI(() =>
      this.client.chat.completions.create({
        messages: [
          {
            role: 'system',
            content: 'Você é um assistente de IA focado em análise qualitativa rigorosa e em garantir que problemas e críticas não sejam higienizados.',
          },
          { role: 'user', content: prompt },
        ],
        model: this.model,
        temperature: 0.7,
      })
    );

    return resposta.choices[0]?.message?.content?.trim() || '';
  }

  async gerarResumoArtigoBaselineDetalhado(comentarios: string[]): Promise<string> {
    this.logger.log(`[gerarResumoArtigoBaselineDetalhado] Iniciando com ${comentarios.length} comentários.`);
    if (!comentarios || comentarios.length === 0) {
      throw new BadRequestException('A lista de comentários está vazia.');
    }

    const prompt = prompts.resumirComentariosDetalhado.replace(
      '{{content}}',
      comentarios.join('\n')
    );

    const resposta = await this.callOpenAI(() =>
      this.client.chat.completions.create({
        messages: [
          {
            role: 'system',
            content: 'Você é um assistente de IA focado em gerar relatórios detalhados e abrangentes sobre feedback.',
          },
          { role: 'user', content: prompt },
        ],
        model: this.model,
        temperature: 0.7,
        max_tokens: 500,
      })
    );

    return resposta.choices[0]?.message?.content?.trim() || '';
  }
}
