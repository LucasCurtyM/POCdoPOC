import google.generativeai as genai
import sys
import json 

sys.stdout.reconfigure(encoding='utf-8')
sys.stderr.reconfigure(encoding='utf-8')

class GeminiService:
    def __init__(self, api_key: str):
        api_key = 'AIzaSyCBEPv8p9OwMO2QQYNGURIoj70c6BUQD4w' 
        genai.configure(api_key=api_key)
        self.model = genai.GenerativeModel('gemini-2.0-flash')

    def get_json_from_text(self, extracted_text: str, prompt_template: str) -> str:
        print("-> Enviando texto para a LLM com instrução para saída JSON...", file=sys.stderr)
        
        system_instruction = (
            "Você é um especialista em processamento e estruturação de dados. Sua principal tarefa é converter um texto bruto, que representa a programação de um evento, em um array JSON estruturado e validado, seguindo estritamente o schema fornecido no prompt do usuário. O texto de entrada pode conter ruídos e inconsistências de formatação."
        )
        
        user_prompt = f"{extracted_text}{prompt_template}"
        
        generation_config = genai.GenerationConfig(
            temperature=0.1,
            max_output_tokens=8192,
            response_mime_type="application/json" 
        )

        try:
            response = self.model.generate_content(
                [system_instruction, user_prompt],
                generation_config=generation_config
            )

            json_response_text = response.text
            
            try:
                json.loads(json_response_text)
                print("-> JSON recebido e validado com sucesso.", file=sys.stderr)
                return json_response_text
            except json.JSONDecodeError as e:
                print(f"ERRO: A API retornou um JSON inválido. Detalhes: {e}", file=sys.stderr)
                print(f"Texto recebido: {json_response_text}", file=sys.stderr)
                return None

        except Exception as e:
            print(f"ERRO: Falha ao chamar a API do Gemini. Detalhes: {e}", file=sys.stderr)
            return None
