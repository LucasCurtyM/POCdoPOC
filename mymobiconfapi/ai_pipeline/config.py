import os
from dotenv import load_dotenv

load_dotenv()

GOOGLE_VISION_API_KEY = 'AIzaSyChMDolBP2jpY38Th2wNMxls04MIDpMg1U'
GEMINI_API_KEY = 'AIzaSyCBEPv8p9OwMO2QQYNGURIoj70c6BUQD4w'

if not GOOGLE_VISION_API_KEY or not GEMINI_API_KEY:
    raise ValueError("Chaves de API não encontradas. Verifique seu arquivo .env")