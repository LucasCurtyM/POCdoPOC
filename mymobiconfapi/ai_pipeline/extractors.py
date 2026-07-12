# extractors.py
import base64
import requests
import fitz
import sys
from bs4 import BeautifulSoup 
from abc import ABC, abstractmethod
import pandas as pd

class BaseExtractor(ABC):
    @abstractmethod
    def extract(self, file_path: str) -> str:
        pass

# ---

class SpreadsheetExtractor(BaseExtractor):
    """
    Extrai dados de arquivos de planilha usando Pandas.
    A biblioteca Pandas gerencia internamente a codificação de arquivos .xlsx e .xls,
    sendo geralmente muito robusta para esses formatos.
    """
    def extract(self, file_path: str) -> str:
        print(f"-> Extraindo dados da planilha '{file_path}' com Pandas...", file=sys.stderr)
        try:
            df = pd.read_excel(file_path, sheet_name=0)
            df.dropna(how='all', inplace=True)
            
            # Converte colunas de data para string para evitar problemas de formatação
            for col in df.select_dtypes(include=['datetime', 'datetimetz']).columns:
                df[col] = df[col].astype(str)

            texto_json = df.to_json(orient='records', force_ascii=False, indent=2)
            
            print("-> Dados da planilha convertidos para texto com sucesso.", file=sys.stderr)
            # Log de depuração do conteúdo extraído
            print(texto_json, file=sys.stderr) 
            return texto_json
        except Exception as e:
            print(f"ERRO: Falha ao processar a planilha '{file_path}'. Detalhes: {e}", file=sys.stderr)
            return None

# ---
            
class HTMLExtractor(BaseExtractor):
    """
    Extrai texto de arquivos HTML usando a BeautifulSoup.
    Implementa uma lógica de fallback de codificação para maior robustez.
    """
    def extract(self, file_path: str) -> str:
        print(f"-> Extraindo texto do HTML '{file_path}'...", file=sys.stderr)
        conteudo_html = None
        try:
            # 1. Tenta abrir com UTF-8, o padrão da web.
            with open(file_path, "r", encoding="utf-8") as f:
                conteudo_html = f.read()
        except UnicodeDecodeError:
            # 2. Se falhar, tenta com Latin-1 (compatível com Windows-1252).
            print(f"AVISO: Falha ao decodificar '{file_path}' como UTF-8. Tentando como Latin-1.", file=sys.stderr)
            try:
                with open(file_path, "r", encoding="latin-1") as f:
                    conteudo_html = f.read()
            except Exception as e_inner:
                print(f"ERRO: Falha ao ler o arquivo com múltiplas codificações. Detalhes: {e_inner}", file=sys.stderr)
                return None
        except Exception as e_outer:
            print(f"ERRO: Falha ao processar o HTML '{file_path}'. Detalhes: {e_outer}", file=sys.stderr)
            return None
        
        # Se a leitura do arquivo falhou, retorna None
        if conteudo_html is None:
            return None

        soup = BeautifulSoup(conteudo_html, 'lxml')
        texto_extraido = soup.get_text(separator='\n', strip=True)
        
        print("-> Texto extraído com sucesso do HTML.", file=sys.stderr)
        # Log de depuração do conteúdo extraído (enviado para stderr)
        # print(texto_extraido, file=sys.stderr)
        return texto_extraido

# ---

class ImageExtractor(BaseExtractor):
    """
    Extrai texto de imagens usando a API do Google Vision.
    O processo já lida corretamente com UTF-8 na comunicação com a API.
    """
    def __init__(self, api_key: str):
        api_key = 'AIzaSyChMDolBP2jpY38Th2wNMxls04MIDpMg1U'
        self.api_key = api_key
        self.url = f"https://vision.googleapis.com/v1/images:annotate?key={self.api_key}"

    def extract(self, file_path: str) -> str:
        print(f"-> Extraindo texto da imagem '{file_path}' com Google Vision...", file=sys.stderr)
        try:
            with open(file_path, "rb") as image_file:
                # O .decode('utf-8') aqui é para a string base64, não para o arquivo em si. Está correto.
                my_base64_string = base64.b64encode(image_file.read()).decode('utf-8')
        except FileNotFoundError:
            print(f"ERRO: Arquivo de imagem não encontrado em '{file_path}'.", file=sys.stderr)
            return None

        payload = {
            "requests": [{"image": {"content": my_base64_string}, "features": [{"type": "DOCUMENT_TEXT_DETECTION"}]}]
        }
        response = requests.post(self.url, json=payload)

        if response.status_code == 200:
            result = response.json()
            try:
                # A API do Google sempre retorna texto em UTF-8.
                detected_text = result['responses'][0]['textAnnotations'][0]['description']
                print("-> Texto extraído da imagem com sucesso.", file=sys.stderr)
                return detected_text
            except (KeyError, IndexError):
                print("AVISO: Nenhum texto foi detectado na imagem.", file=sys.stderr)
                return ""
        else:
            print(f"ERRO: A requisição para a Vision API falhou com o status {response.status_code}", file=sys.stderr)
            print("Resposta da API:", response.text, file=sys.stderr)
            return None

# ---

class PDFExtractor(BaseExtractor):
    """
    Extrai texto de arquivos PDF usando PyMuPDF (fitz).
    A biblioteca gerencia as complexidades da codificação interna dos PDFs.
    """
    def extract(self, file_path: str) -> str:
        print(f"-> Extraindo texto do PDF '{file_path}' com PyMuPDF (fitz)...", file=sys.stderr)
        full_text = ""
        try:
            with fitz.open(file_path) as doc:
                print(f"   - O documento tem {len(doc)} páginas.", file=sys.stderr)
                for i, page in enumerate(doc):
                    # O método .get_text() já retorna uma string Python decodificada (UTF-8).
                    page_text = page.get_text()
                    if page_text:
                        full_text += page_text + "\n\n--- PRÓXIMA PÁGINA ---\n\n"
            print("-> Texto extraído do PDF com sucesso.", file=sys.stderr)
            return full_text
        except Exception as e:
            print(f"ERRO: Falha ao processar o PDF '{file_path}'. Detalhes: {e}", file=sys.stderr)
            return None