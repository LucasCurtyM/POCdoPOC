FROM node:20

# 1. INSTALAR DEPENDÊNCIAS DO SISTEMA (PYTHON, PIP E VENV E DEPENDÊNCIAS DO CANVAS)
#    - Adicionado 'python3-venv' para garantir que podemos criar ambientes virtuais.
#    - Adicionado dependências do canvas
RUN apt-get update && \
    apt-get install -y python3 python3-pip python3-venv \
    build-essential \
    libcairo2-dev \
    libpango1.0-dev \
    libjpeg-dev \
    libgif-dev \
    librsvg2-dev \
    pkg-config && \
    rm -rf /var/lib/apt/lists/*

# Cria e define o diretório de trabalho #
WORKDIR /usr/src/app

# 2. CRIAR E CONFIGURAR O AMBIENTE VIRTUAL PYTHON
#    - Cria um ambiente virtual na pasta /opt/venv
#    - Adiciona o diretório 'bin' do venv ao PATH do sistema.
#    - Isso faz com que os comandos 'python' e 'pip' usem as versões do venv.
ENV VIRTUAL_ENV=/opt/venv
RUN python3 -m venv $VIRTUAL_ENV
ENV PATH="$VIRTUAL_ENV/bin:$PATH"

# Copia os arquivos de configuração do Node.js
COPY package*.json ./

# Instala as dependências do Node.js
RUN npm install

# Copia o restante do código da aplicação
COPY . .

# 3. INSTALAR DEPENDÊNCIAS DO PYTHON DENTRO DO VENV
#    - Agora o comando 'pip' (que vem do PATH do venv) instalará os pacotes
#      de forma isolada e segura, sem causar o erro.
RUN pip install --no-cache-dir -r ai_pipeline/requirements.txt

# Constrói a aplicação NestJS
RUN npm run build

# Remove as dependências de desenvolvimento do Node.js para produção
RUN npm prune --production

# Expõe a porta da aplicação
EXPOSE 3000

# Inicia a aplicação NestJS
CMD ["sh", "-c", "set && npm run migration:run && npm run seed:run && node dist/main.js"]
