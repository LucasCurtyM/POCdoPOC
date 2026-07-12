# Usar uma imagem leve do Node.js
FROM node:20-alpine

# Definir o diretório de trabalho
WORKDIR /usr/src/app

# Copiar os arquivos de definição de dependências
COPY package.json tsconfig.json ./

# Instalar dependências
RUN npm install

# Copiar os arquivos de código
COPY src/ ./src/

# Comando padrão (pode ser sobrescrito pelo docker-compose)
CMD ["npx", "ts-node", "src/agent-client.ts"]
