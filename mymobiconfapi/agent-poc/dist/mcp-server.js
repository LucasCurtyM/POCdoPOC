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
const index_js_1 = require("@modelcontextprotocol/sdk/server/index.js");
const stdio_js_1 = require("@modelcontextprotocol/sdk/server/stdio.js");
const types_js_1 = require("@modelcontextprotocol/sdk/types.js");
const axios_1 = __importDefault(require("axios"));
const dotenv = __importStar(require("dotenv"));
const path = __importStar(require("path"));
// Carregar variáveis de ambiente do arquivo .env
dotenv.config({ path: path.join(__dirname, "../.env") });
const API_URL = process.env.MYMOBICONF_API_URL || "http://localhost:3000";
const DEFAULT_EVENT_ID = process.env.EVENT_ID;
const TOKEN = process.env.ORGANIZATOR_TOKEN;
// Validar se o token foi configurado para guiar o estudante
if (!TOKEN || TOKEN.includes("coloque-o-token")) {
    console.warn("\x1b[33m%s\x1b[0m", "AVISO: O token ORGANIZATOR_TOKEN não foi configurado no arquivo .env. As requisições à API podem falhar com erro 401 Unauthorized.");
}
// Inicializar o servidor MCP
const server = new index_js_1.Server({
    name: "mymobiconf-agent-server",
    version: "1.0.0",
}, {
    capabilities: {
        tools: {},
    },
});
// Definir a lista de ferramentas disponíveis
server.setRequestHandler(types_js_1.ListToolsRequestSchema, async () => {
    return {
        tools: [
            {
                name: "obter_estatisticas_evento",
                description: "Obtém estatísticas gerais e métricas de um evento específico do myMobiConf (ex: total de inscrições, check-ins, etc).",
                inputSchema: {
                    type: "object",
                    properties: {
                        eventoId: {
                            type: "string",
                            description: "O UUID do evento. Se omitido, usará o ID de evento padrão configurado.",
                        },
                    },
                },
            },
            {
                name: "criar_aviso",
                description: "Cria e dispara um novo aviso/anúncio para os participantes de um evento específico.",
                inputSchema: {
                    type: "object",
                    properties: {
                        mensagem: {
                            type: "string",
                            description: "A mensagem do aviso a ser enviada aos participantes.",
                        },
                        eventoId: {
                            type: "string",
                            description: "O UUID do evento. Se omitido, usará o ID de evento padrão configurado.",
                        },
                    },
                    required: ["mensagem"],
                },
            },
            {
                name: "listar_avisos",
                description: "Lista todos os avisos cadastrados e enviados para um evento específico.",
                inputSchema: {
                    type: "object",
                    properties: {
                        eventoId: {
                            type: "string",
                            description: "O UUID do evento para listar os avisos. Se omitido, usará o ID padrão.",
                        },
                        search: {
                            type: "string",
                            description: "Termo opcional de busca para filtrar mensagens de avisos.",
                        },
                    },
                },
            },
            {
                name: "listar_eventos",
                description: "Lista os eventos cadastrados do organizador. Pode ser usado para buscar o UUID de um evento a partir de seu nome usando o parâmetro 'search'.",
                inputSchema: {
                    type: "object",
                    properties: {
                        search: {
                            type: "string",
                            description: "Termo de busca opcional (ex: nome do evento) para filtrar os resultados.",
                        },
                    },
                },
            },
        ],
    };
});
// Manipulador para executar as chamadas de ferramentas
server.setRequestHandler(types_js_1.CallToolRequestSchema, async (request) => {
    const { name, arguments: args } = request.params;
    const eventoId = args?.eventoId || DEFAULT_EVENT_ID;
    const toolsRequiringEventId = ["obter_estatisticas_evento", "criar_aviso", "listar_avisos"];
    if (toolsRequiringEventId.includes(name)) {
        if (!eventoId || eventoId.includes("coloque-o-uuid")) {
            return {
                content: [
                    {
                        type: "text",
                        text: "Erro: Nenhum EVENT_ID válido foi fornecido nos argumentos ou configurado no arquivo .env.",
                    },
                ],
                isError: true,
            };
        }
    }
    // Configuração padrão de headers de autorização para consumir a API do myMobiConf
    const apiConfig = {
        headers: {
            Authorization: `Bearer ${TOKEN}`,
            "Content-Type": "application/json",
        },
    };
    try {
        switch (name) {
            case "obter_estatisticas_evento": {
                console.error(`[MCP Server] Buscando estatísticas para o evento: ${eventoId}`);
                const response = await axios_1.default.get(`${API_URL}/web/estatisticas/eventos/${eventoId}`, apiConfig);
                return {
                    content: [
                        {
                            type: "text",
                            text: JSON.stringify(response.data, null, 2),
                        },
                    ],
                };
            }
            case "criar_aviso": {
                const mensagem = args?.mensagem;
                if (!mensagem) {
                    return {
                        content: [{ type: "text", text: "Erro: O argumento 'mensagem' é obrigatório." }],
                        isError: true,
                    };
                }
                console.error(`[MCP Server] Criando aviso para o evento ${eventoId}: "${mensagem}"`);
                const response = await axios_1.default.post(`${API_URL}/web/avisos`, { mensagem, eventoId }, apiConfig);
                return {
                    content: [
                        {
                            type: "text",
                            text: `Aviso criado com sucesso! Resposta do servidor: ${JSON.stringify(response.data)}`,
                        },
                    ],
                };
            }
            case "listar_avisos": {
                const search = args?.search;
                console.error(`[MCP Server] Listando avisos do evento ${eventoId} (Busca: ${search || "Nenhuma"})`);
                const response = await axios_1.default.get(`${API_URL}/web/avisos`, {
                    ...apiConfig,
                    params: {
                        eventoId,
                        search,
                        limit: 10,
                        page: 1,
                    },
                });
                return {
                    content: [
                        {
                            type: "text",
                            text: JSON.stringify(response.data, null, 2),
                        },
                    ],
                };
            }
            case "listar_eventos": {
                const search = args?.search;
                console.error(`[MCP Server] Listando eventos (Busca: ${search || "Nenhuma"})`);
                const response = await axios_1.default.get(`${API_URL}/web/eventos`, {
                    ...apiConfig,
                    params: {
                        search,
                        limit: 10,
                        page: 1,
                    },
                });
                return {
                    content: [
                        {
                            type: "text",
                            text: JSON.stringify(response.data, null, 2),
                        },
                    ],
                };
            }
            default:
                throw new Error(`Ferramenta não encontrada: ${name}`);
        }
    }
    catch (error) {
        console.error(`[MCP Server] Erro ao executar a ferramenta ${name}:`, error.message);
        const apiErrorDetail = error.response?.data
            ? JSON.stringify(error.response.data)
            : error.message;
        return {
            content: [
                {
                    type: "text",
                    text: `Erro ao fazer requisição para a API do myMobiConf (${name}): ${apiErrorDetail}`,
                },
            ],
            isError: true,
        };
    }
});
// Rodar o servidor usando o transporte de Stdio (Entrada e Saída padrão)
async function main() {
    const transport = new stdio_js_1.StdioServerTransport();
    await server.connect(transport);
    console.error("[MCP Server] Servidor MCP do myMobiConf iniciado via Stdio!");
}
main().catch((err) => {
    console.error("[MCP Server] Erro ao iniciar servidor:", err);
    process.exit(1);
});
