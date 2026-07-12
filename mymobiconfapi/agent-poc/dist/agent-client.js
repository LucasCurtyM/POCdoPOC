"use strict";
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __importStar = (this && this.__importStar) || (function () {
    var ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function (o) {
            var ar = [];
            for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
            return ar;
        };
        return ownKeys(o);
    };
    return function (mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        __setModuleDefault(result, mod);
        return result;
    };
})();
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const index_js_1 = require("@modelcontextprotocol/sdk/client/index.js");
const stdio_js_1 = require("@modelcontextprotocol/sdk/client/stdio.js");
const ollama_1 = __importDefault(require("ollama"));
const axios_1 = __importDefault(require("axios"));
const dotenv = __importStar(require("dotenv"));
const path = __importStar(require("path"));
const readline = __importStar(require("readline"));
// Nome do evento que será carregado dinamicamente da API
let eventName = "Evento Padrão";
const eventNameCache = new Map();
// Carregar variáveis de ambiente
dotenv.config({ path: path.join(__dirname, "../.env") });
const OLLAMA_MODEL = process.env.OLLAMA_MODEL || "qwen2.5:3b";
const OLLAMA_URL = process.env.OLLAMA_URL || "http://localhost:11434";
// Instanciar o cliente MCP
const mcpClient = new index_js_1.Client({
    name: "mymobiconf-agent-client",
    version: "1.0.0",
}, {
    capabilities: {},
});
// Interface para ler dados do terminal
const rl = readline.createInterface({
    input: process.stdin,
    output: process.stdout,
});
// Função para solicitar confirmação humana (Human-in-the-Loop) no console
function askConfirmation(questionText) {
    return new Promise((resolve) => {
        rl.question(questionText, (answer) => {
            const resp = answer.trim().toLowerCase();
            resolve(resp === "sim" || resp === "s" || resp === "yes" || resp === "y");
        });
    });
}
async function main() {
    console.log("=========================================================");
    console.log("  INICIANDO PROVA DE CONCEITO (PoC) - AGENTE MYMOBICONF  ");
    console.log("=========================================================");
    console.log(`[Agente] Usando modelo local do Ollama: ${OLLAMA_MODEL}`);
    console.log(`[Agente] Conectando ao Ollama em: ${OLLAMA_URL}`);
    // 1. Conectar ao MCP Server iniciado como um subprocesso
    console.log("[Agente] Iniciando e conectando ao MCP Server...");
    const tsServerPath = path.join(__dirname, "mcp-server.ts");
    const jsServerPath = path.join(__dirname, "../dist/mcp-server.js");
    // Se o servidor já estiver compilado em JS, rodamos direto com o 'node' (evita timeouts de compilação)
    const useJs = require("fs").existsSync(jsServerPath);
    if (useJs) {
        console.log("[Agente] Usando versão compilada de produção (mcp-server.js)");
    }
    else {
        console.log("[Agente] Usando versão de desenvolvimento (mcp-server.ts via ts-node)");
    }
    const transport = new stdio_js_1.StdioClientTransport({
        command: useJs ? "node" : "npx",
        args: useJs ? [jsServerPath] : ["ts-node", tsServerPath],
    });
    await mcpClient.connect(transport);
    console.log("[Agente] Conectado ao MCP Server com sucesso!");
    // Buscar detalhes do evento para descobrir o nome dinamicamente
    const API_URL = process.env.MYMOBICONF_API_URL || "http://localhost:3000";
    const EVENT_ID = process.env.EVENT_ID || "";
    const TOKEN = process.env.ORGANIZATOR_TOKEN;
    if (EVENT_ID) {
        eventNameCache.set(EVENT_ID, eventName);
    }
    if (EVENT_ID && !EVENT_ID.includes("coloque-o-uuid")) {
        try {
            const response = await axios_1.default.get(`${API_URL}/web/eventos/${EVENT_ID}`, {
                headers: {
                    Authorization: `Bearer ${TOKEN}`,
                },
            });
            // A resposta do myMobiConf pode vir encapsulada ou direto
            const eventoData = response.data?.data || response.data;
            if (eventoData && eventoData.nome) {
                eventName = eventoData.nome;
                eventNameCache.set(EVENT_ID, eventName);
                console.log(`[Agente] Evento ativo detectado na API: \x1b[32m"${eventName}"\x1b[0m`);
            }
        }
        catch (err) {
            // Se falhar (por exemplo, evento não cadastrado ou sem autenticação), continuamos com o padrão
            console.log(`[Agente] Aviso: Não foi possível obter o nome do evento via API (${err.message}). Usando nome genérico.`);
        }
    }
    // 2. Buscar as ferramentas (Tools) disponíveis no MCP Server
    const toolsResponse = await mcpClient.listTools();
    const mcpTools = toolsResponse.tools;
    console.log(`[Agente] Ferramentas disponíveis importadas do MCP Server (${mcpTools.length}):`);
    mcpTools.forEach((tool) => {
        console.log(`  - \x1b[36m${tool.name}\x1b[0m: ${tool.description}`);
    });
    // 3. Mapear as ferramentas do MCP para o formato que o Ollama entende
    const ollamaTools = mcpTools.map((tool) => ({
        type: "function",
        function: {
            name: tool.name,
            description: tool.description || "",
            parameters: tool.inputSchema,
        },
    }));
    // 4. Inicializar o histórico de mensagens com as diretrizes do sistema
    const currentEventId = process.env.EVENT_ID || "Nenhum ID configurado";
    const systemPrompt = `Você é o Assistente Virtual do Organizador da plataforma myMobiConf.
Seu objetivo é auxiliar o organizador do evento a realizar tarefas administrativas e consultar informações usando linguagem natural.

O evento atual configurado no sistema é: "${eventName}" (ID: ${currentEventId}).

Instruções importantes:
1. Sempre que o organizador perguntar sobre estatísticas ou avisos, você DEVE acionar a ferramenta correspondente. Nunca tente deduzir ou responder sem antes rodar a ferramenta.
2. Se o organizador se referir a um evento pelo nome (ex: "AgroPOP") e você não souber o seu UUID, você DEVE chamar primeiro a ferramenta "listar_eventos" passando o nome no parâmetro "search" para localizar o UUID correspondente. Depois de obter o UUID do evento nos resultados da ferramenta, execute a ação desejada (estatísticas ou criar aviso) com o UUID encontrado.
3. Se o organizador pedir para procurar avisos contendo múltiplos termos ou condições (ex: contendo a palavra "atraso" OU "saguão"), chame a ferramenta "listar_avisos" SEM o parâmetro "search" (deixando-o vazio/undefined) para trazer todos os avisos recentes do evento. Em seguida, filtre você mesmo os avisos retornados na memória para responder ao usuário quais atendem à condição. Preste muita atenção aos conectivos lógicos da pergunta (como "e", "ou"): se o usuário usar "ou", basta que um dos termos esteja presente nos avisos para você mostrá-lo; se o usuário usar "e", todas as condições especificadas devem ser atendidas conjuntamente no mesmo aviso. A busca do banco de dados faz correspondência exata de frase e falharia ao pesquisar múltiplos termos separados por "ou".
4. Os dados retornados com valor 0 (zero) nas estatísticas representam dados válidos do banco de dados (ex: 0 participantes significa que o evento acabou de ser criado e não tem inscritos ainda). NÃO diga que os dados não estão disponíveis ou que ocorreu um erro se os valores forem 0. Apenas informe ao organizador de forma clara que o total atual é zero.
5. Sempre que o organizador se referir ao "evento atual", "meu evento", o nome do evento ("${eventName}") ou não fornecer o ID do evento nas perguntas, utilize o ID padrão configurado: "${currentEventId}".
6. Sempre utilize as ferramentas fornecidas para obter estatísticas ou realizar ações. Não invente ou alucine dados.
7. Se uma ferramenta retornar um erro (como falta de token ou ID inválido), explique o erro de forma amigável ao organizador.
8. Fale sempre em português do Brasil de forma prestativa, clara e concisa.
9. Quando uma ação (como criar aviso) for bem-sucedida, confirme os dados com o usuário.`;
    const messages = [
        { role: "system", content: systemPrompt },
    ];
    console.log("\n[Agente] Pronto para receber comandos! Digite 'sair' para encerrar.");
    console.log("=========================================================\n");
    const promptUser = () => {
        rl.question("\x1b[32mOrganizador >\x1b[0m ", async (input) => {
            const query = input.trim();
            if (query.toLowerCase() === "sair") {
                console.log("Encerrando o agente... Até logo!");
                rl.close();
                process.exit(0);
            }
            if (!query) {
                promptUser();
                return;
            }
            // Adicionar a mensagem do usuário ao histórico
            messages.push({ role: "user", content: query });
            try {
                await runAgentLoop(messages, ollamaTools);
            }
            catch (err) {
                console.error("\x1b[31m[Erro no Agente]\x1b[0m:", err.message);
            }
            promptUser();
        });
    };
    promptUser();
}
// Loop principal de execução do agente (ReAct / Tool Calling)
async function runAgentLoop(messages, ollamaTools) {
    console.log("\x1b[90m[Agente pensando...]\x1b[0m");
    // Chamada ao Ollama com a lista de ferramentas
    const response = await ollama_1.default.chat({
        model: OLLAMA_MODEL,
        messages: messages,
        tools: ollamaTools,
    });
    // Adicionar a resposta do assistente ao histórico de mensagens
    messages.push(response.message);
    let toolCalls = response.message.tool_calls || [];
    // Fallback: Se o modelo gerou a chamada de ferramenta como texto JSON bruto (comum em alguns SLMs)
    if (toolCalls.length === 0 && response.message.content) {
        try {
            const trimmedContent = response.message.content.trim();
            // Remove possíveis blocos de código markdown (ex: ```json ... ```)
            const cleanJsonStr = trimmedContent.replace(/^```json\s*/i, "").replace(/```$/, "").trim();
            const parsed = JSON.parse(cleanJsonStr);
            if (parsed && parsed.name && typeof parsed.name === "string") {
                toolCalls = [{
                        function: {
                            name: parsed.name,
                            arguments: parsed.arguments || {}
                        }
                    }];
                console.log("\x1b[90m[Agente Interceptor] Fallback: Chamada de ferramenta detectada e tratada a partir do texto JSON.\x1b[0m");
            }
        }
        catch (e) {
            // Ignora se não for JSON válido
        }
    }
    // Verificar se o modelo decidiu chamar alguma ferramenta (Tool Calling)
    if (toolCalls.length > 0) {
        for (const call of toolCalls) {
            const toolName = call.function.name;
            const toolArgs = call.function.arguments;
            console.log(`\x1b[33m[Tool Calling]\x1b[0m O modelo decidiu executar: \x1b[36m${toolName}\x1b[0m`);
            // --- HUMAN IN THE LOOP (HITL) CONFIRMATION GUARD ---
            const targetEventoId = toolArgs?.eventoId || process.env.EVENT_ID || "";
            const displayEventName = eventNameCache.get(targetEventoId) || targetEventoId || "Evento Desconhecido";
            let actionDesc = "";
            if (toolName === "obter_estatisticas_evento") {
                actionDesc = "buscar estatísticas";
            }
            else if (toolName === "criar_aviso") {
                const msg = toolArgs?.mensagem || "";
                actionDesc = `criar o aviso "${msg}"`;
            }
            else if (toolName === "listar_avisos") {
                const search = toolArgs?.search ? ` filtrando por "${toolArgs.search}"` : "";
                actionDesc = `listar avisos${search}`;
            }
            else {
                actionDesc = `executar a ferramenta ${toolName}`;
            }
            console.log("");
            if (toolName === "listar_eventos") {
                console.log(`\x1b[32m[Ação Automática]\x1b[0m Buscando eventos correspondentes no sistema...\n`);
            }
            else {
                const confirmed = await askConfirmation(`\x1b[35m[Confirmação de Segurança]\x1b[0m Deseja autorizar a ação para \x1b[33m${actionDesc}\x1b[0m no evento \x1b[36m"${displayEventName}"\x1b[0m? (sim/não): `);
                if (!confirmed) {
                    console.log(`\x1b[31m[Ação Recusada]\x1b[0m Execução cancelada pelo organizador.\n`);
                    messages.push({
                        role: "tool",
                        content: "Erro: Ação cancelada/recusada pelo organizador por motivos de segurança. Não execute esta ferramenta novamente a menos que o usuário peça e confirme.",
                        name: toolName,
                    });
                    continue;
                }
                console.log(`\x1b[32m[Ação Confirmada]\x1b[0m Enviando requisição para a API do myMobiConf...\n`);
            }
            // --- INTERCEPTOR DE BUSCA MULTI-TERMOS ---
            if (toolName === "listar_avisos" && toolArgs && toolArgs.search) {
                const searchStr = toolArgs.search.trim();
                if (searchStr.includes(" ") || searchStr.includes(" ou ") || searchStr.includes(" e ")) {
                    console.log(`\x1b[90m[Agente Interceptor] Multi-termos detectados em listar_avisos ("${searchStr}"). Limpando 'search' para forçar busca local na memória...\x1b[0m`);
                    delete toolArgs.search;
                }
            }
            try {
                // Executar a ferramenta no servidor MCP através do cliente MCP
                const toolResult = await mcpClient.callTool({
                    name: toolName,
                    arguments: toolArgs,
                });
                // Obter o resultado textual
                const content = toolResult.content;
                const resultText = content
                    .filter((c) => c.type === "text")
                    .map((c) => c.text)
                    .join("\n");
                console.log(`\x1b[32m[Tool Result]\x1b[0m Retorno da ferramenta:`);
                console.log(resultText);
                // Alimentar o cache de nomes de eventos se a busca foi realizada
                if (toolName === "listar_eventos") {
                    try {
                        const parsed = JSON.parse(resultText);
                        const eventosList = parsed?.data || parsed;
                        if (Array.isArray(eventosList)) {
                            for (const ev of eventosList) {
                                if (ev.id && ev.nome) {
                                    eventNameCache.set(ev.id, ev.nome);
                                }
                            }
                        }
                    }
                    catch (e) {
                        // Ignora se não for JSON válido (erro da API, etc)
                    }
                }
                // Adicionar o resultado da ferramenta ao histórico de mensagens do Ollama
                messages.push({
                    role: "tool",
                    content: resultText,
                    // Necessário para mapear qual chamada de ferramenta está sendo respondida no histórico do Ollama
                    name: toolName,
                });
            }
            catch (toolError) {
                console.error(`\x1b[31m[Erro na Tool]\x1b[0m Falha ao executar ${toolName}:`, toolError.message);
                messages.push({
                    role: "tool",
                    content: `Erro ao executar a ferramenta: ${toolError.message}`,
                    name: toolName,
                });
            }
        }
        // Após processar e registrar o resultado das ferramentas, chamamos o Ollama novamente
        // para ele formular a resposta final baseada no resultado da ferramenta.
        await runAgentLoop(messages, ollamaTools);
    }
    else {
        // Se não há chamadas de ferramenta, mostramos a resposta textual final do modelo
        console.log(`\n\x1b[35mAssistente >\x1b[0m ${response.message.content}\n`);
    }
}
main().catch((err) => {
    console.error("Erro fatal:", err);
    process.exit(1);
});
