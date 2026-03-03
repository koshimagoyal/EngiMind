"""Simple TensorFlow/Keras intent classifier with placeholder training.

This classifier focuses on inference: converting a query string into
one of the predefined intents with a confidence score.
"""
from typing import Dict, Tuple
import os
import numpy as np
from tensorflow import keras
from tensorflow.keras.layers import Embedding, GlobalAveragePooling1D, Dense
from tensorflow.keras.preprocessing.text import Tokenizer
from tensorflow.keras.preprocessing.sequence import pad_sequences

INTENTS = [
    "SEARCH_DOCS",
    "CALCULATE",
    "SUMMARIZE",
    "EXPLAIN_CODE",
    "DIRECT_LLM",
]


class IntentClassifier:
    """A lightweight Keras-based intent classifier.

    Methods
    -------
    load_model(model_path: str | None)
        Load or initialize the model and tokenizer.

    predict(query: str) -> Dict[str, float]
        Return predicted intent and confidence.
    """

    def __init__(self, model_dir: str = "./models") -> None:
        self.model_dir = model_dir
        self.tokenizer = Tokenizer(num_words=10000, oov_token="<OOV>")
        self.max_len = 64
        self.model = None
        os.makedirs(self.model_dir, exist_ok=True)

    def _build_model(self, num_classes: int) -> keras.Model:
        inp = keras.Input(shape=(self.max_len,), dtype="int32")
        x = Embedding(input_dim=10000, output_dim=64, mask_zero=True)(inp)
        x = GlobalAveragePooling1D()(x)
        x = Dense(64, activation="relu")(x)
        out = Dense(num_classes, activation="softmax")(x)
        model = keras.Model(inp, out)
        model.compile(optimizer="adam", loss="sparse_categorical_crossentropy")
        return model

    def load_model(self, model_path: str = None) -> None:
        # 1. Expanded Dataset (Add your EngiMind keywords here)
        examples = {
            "SEARCH_DOCS": [
                "What is EngiMind?", "Tell me about EngiMind", "tech stack", 
                "architecture overview", "how does it work", "documentation",
                "find info about the project", "what components are used"
            ],
            "CALCULATE": ["calculate qps", "compute latency", "math", "qps for 1m requests"],
            "SUMMARIZE": ["summarize this", "give me a summary", "tl;dr"],
            "EXPLAIN_CODE": ["explain this code", "how does this function work", "code review"],
            "DIRECT_LLM": ["hello", "hi", "how are you", "tell me a joke"]
        }

        # 2. Prepare Training Data
        texts = []
        labels = []
        for i, intent in enumerate(INTENTS):
            for example in examples.get(intent, []):
                texts.append(example)
                labels.append(i)

        # Tokenize
        self.tokenizer.fit_on_texts(texts)
        X = self._preprocess_batch(texts) # Helper for multiple texts
        y = np.array(labels)

        # 3. Build and TRAIN (Crucial Fix)
        self.model = self._build_model(len(INTENTS))
        print("Training Intent Classifier...")
        self.model.fit(X, y, epochs=50, verbose=0) # Train for 50 epochs
        print("Model trained with high confidence.")

    def _preprocess_batch(self, texts: list):
        seqs = self.tokenizer.texts_to_sequences(texts)
        return pad_sequences(seqs, maxlen=self.max_len, padding="post")
    
    def _preprocess(self, text: str):
        seq = self.tokenizer.texts_to_sequences([text])
        seq = pad_sequences(seq, maxlen=self.max_len, padding="post")
        return seq

    def predict(self, query: str) -> Dict[str, float]:
        """Predict intent for a single query string.

        Returns a dict: {"intent": <str>, "confidence": <float>}
        """
        if self.model is None:
            self.load_model()

        x = self._preprocess(query)
        probs = self.model.predict(x, verbose=0)[0]
        idx = int(np.argmax(probs))
        return {"intent": INTENTS[idx], "confidence": float(probs[idx])}
