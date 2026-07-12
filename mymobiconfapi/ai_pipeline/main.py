# ai_pipeline/main.py
import os
import sys # Importe o sys para usar sys.exit
import json
import config
from extractors import ImageExtractor, PDFExtractor, HTMLExtractor, SpreadsheetExtractor 
from llm_service import GeminiService

sys.stdout.reconfigure(encoding='utf-8')
sys.stderr.reconfigure(encoding='utf-8')

def main(input_path: str, original_filename: str): # Recebe dois argumentos
    """Função principal que orquestra todo o pipeline de extração."""
    print(f"--- INICIANDO PIPELINE PARA O FICHEIRO: {original_filename} ---", file=sys.stderr)
    
    try:
        
        script_dir = os.path.dirname(os.path.abspath(__file__))
        prompt_path = os.path.join(script_dir, 'prompt.txt')
        with open(prompt_path, "r", encoding="utf-8", errors="ignore") as f:
            prompt_template = f.read()

        # ANTES: usava input_path para obter a extensão
        # DEPOIS: usa original_filename para obter a extensão
        filename, file_extension = os.path.splitext(original_filename)
        file_extension = file_extension.lower()

        # ... o resto da lógica (if/elif, extrator.extract, etc.) continua igual ...
        # ... usando 'input_path' para a extração e 'original_filename' para a lógica de extensão.
        
        extractor = None
        if file_extension in ['.png', '.jpg', '.jpeg']:
            extractor = ImageExtractor(api_key=config.GOOGLE_VISION_API_KEY)
        elif file_extension == '.pdf':
            extractor = PDFExtractor()
        elif file_extension in ['.html', '.htm']: 
            extractor = HTMLExtractor()
        elif file_extension in ['.xlsx', '.xls', '.ods']:
            extractor = SpreadsheetExtractor()        
        else:
            raise ValueError(f"Formato de arquivo '{file_extension}' não suportado.")
        

        extracted_text = extractor.extract(input_path)

        
        if extracted_text is None:
            raise ValueError("Não foi possível extrair texto do arquivo.")

        gemini_service = GeminiService(api_key=config.GEMINI_API_KEY)
        structured_json_str = gemini_service.get_json_from_text(extracted_text, prompt_template)


        if not structured_json_str:
            raise ValueError("Não foi possível obter o JSON da LLM.")
        
        print(structured_json_str, file=sys.stderr)

        json_data = json.loads(structured_json_str)
        print(json.dumps(json_data, ensure_ascii=False))

    except Exception as e:
        print(f"ERRO CRÍTICO NO PIPELINE PYTHON: {e}", file=sys.stderr)
        sys.exit(1)


if __name__ == "__main__":
    if len(sys.argv) < 3:
        print("ERRO: Uso: python main.py <caminho_do_arquivo> <nome_original_do_arquivo>", file=sys.stderr)
        sys.exit(1)
    
    caminho_do_ficheiro = sys.argv[1]
    nome_original = sys.argv[2]
    
    main(caminho_do_ficheiro, nome_original)