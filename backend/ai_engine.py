import torch
import threading
from sentence_transformers import SentenceTransformer
from transformers import pipeline, T5Tokenizer, MT5ForConditionalGeneration, AutoTokenizer, AutoModelForSeq2SeqLM
import re

class NepaliAIEngine:
    _instance = None
    _lock = threading.Lock()

    def __new__(cls):
        if cls._instance is None:
            with cls._lock:
                if cls._instance is None:
                    cls._instance = super(NepaliAIEngine, cls).__new__(cls)
                    cls._instance._initialize_engine()
        return cls._instance

    def _initialize_engine(self):
        print("--- 🇳🇵 Initializing Nepali AI Engine ---")
        self.device_id = 0 if torch.cuda.is_available() else -1
        self.device_name = "cuda" if torch.cuda.is_available() else "cpu"
        
        # Multilingual Embedder
        self.embedder = SentenceTransformer('sentence-transformers/paraphrase-multilingual-MiniLM-L12-v2')
        
        # Zero-Shot Classifier
        self.classifier = pipeline(
            "zero-shot-classification", 
            model="facebook/bart-large-mnli", 
            device=self.device_id
        )

        # IPTC Standardized Categories (Mapped to Nepali)
        self.category_map = {
            "Politics": "राजनीति", "Sports": "खेलकुद", "Entertainment": "मनोरञ्जन",
            "Technology": "प्रविधि", "Economy": "अर्थतन्त्र", "Education": "शिक्षा",
            "Society": "समाज", "Tourism": "पर्यटन", "Health": "स्वास्थ्य", "World": "विश्व",
            "Business": "व्यापार", "Environment": "वातावरण"
        }
        self.english_labels = list(self.category_map.keys())
        
        try:
            model_id = "sapen-00/nepali_news_summ"
            self.summ_tokenizer = T5Tokenizer.from_pretrained(model_id)
            self.summ_model = MT5ForConditionalGeneration.from_pretrained(model_id).to(self.device_name)
        except:
            self.summ_tokenizer = AutoTokenizer.from_pretrained("facebook/mbart-large-50")
            self.summ_model = AutoModelForSeq2SeqLM.from_pretrained("facebook/mbart-large-50").to(self.device_name)

    def get_embedding(self, text):
        return self.embedder.encode(text).tolist()

    def extract_metadata(self, text):
        try:
            # We use a hypothesis template to help the English model understand it's looking at news
            # This significantly improves Zero-Shot accuracy for non-English text
            res = self.classifier(
                text[:500], 
                self.english_labels, 
                multi_label=False,
                hypothesis_template="This news article is about {}."
            )
            
            iptc_eng = res['labels'][0]
            
            # Normalizing labels to match your frontend categories
            if iptc_eng == "Business": iptc_eng = "Economy"
            
            category_nepali = self.category_map.get(iptc_eng, "विविध")
        except Exception as e:
            print(f"AI Classification Error: {e}")
            iptc_eng, category_nepali = "General", "विविध"

        # Improved keyword extraction: Find Devanagari words longer than 4 characters
        words = re.findall(r'[\u0900-\u097F]{4,}', text) 
        keywords = list(set(words))[:6] 

        return {
            "category": category_nepali, # Nepali label (e.g., राजनीति)
            "iptc_type": iptc_eng,       # English label (e.g., Politics)
            "keywords": keywords
        }

    def summarize_cluster(self, texts):
        if not texts or len(texts[0]) < 100: 
            return texts[0][:180] if texts else ""
        try:
            input_text = "summarize: " + " ".join([t[:450] for t in texts[:2]])
            inputs = self.summ_tokenizer(input_text, return_tensors="pt", max_length=512, truncation=True).to(self.device_name)
            summary_ids = self.summ_model.generate(inputs["input_ids"], max_length=120, min_length=30, num_beams=4)
            return self.summ_tokenizer.decode(summary_ids[0], skip_special_tokens=True)
        except Exception as e:
            print(f"Summarization Error: {e}")
            return texts[0][:180] + "..."
        
    def classify_nepali(self, text):
        """Bridge function to match ingestor expectation"""
        metadata = self.extract_metadata(text)
        return metadata["category"]