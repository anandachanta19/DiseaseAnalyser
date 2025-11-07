"""
BioBERT Disease NER FastAPI Backend

This is a reference implementation for the Python/FastAPI backend.
Lovable cannot run Python servers, so you'll need to run this separately.

Setup Instructions:
1. Place the biobert-lora-ncbi-disease folder in the same directory as this file
2. Install dependencies: pip install -r requirements.txt
3. Run the server: uvicorn main:app --reload
"""

from contextlib import asynccontextmanager  # <-- Import this

# ... all other imports ...
from pathlib import Path
from typing import Dict, List

import torch
from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from peft import PeftModel
from pydantic import BaseModel
from transformers import AutoModelForTokenClassification, AutoTokenizer

# This gets the absolute path to the directory containing main.py
BASE_DIR = Path(__file__).resolve().parent

# This mapping is used by the lifespan manager and endpoints
id2label = {0: "O", 1: "B-Disease", 2: "I-Disease"}


@asynccontextmanager
async def lifespan(app: FastAPI):
    """
    Load the BioBERT model with LoRA adapter on startup
    and store it in app.state.
    """
    print("Loading BioBERT model...")

    # Load base model
    base_model_name = "dmis-lab/biobert-base-cased-v1.1"
    base_model = AutoModelForTokenClassification.from_pretrained(
        base_model_name,
        num_labels=3,
        id2label=id2label,
        label2id={v: k for k, v in id2label.items()},
    )

    # Load tokenizer from local folder
    adapter_path = BASE_DIR / "DiseaseAnalyser"
    tokenizer = AutoTokenizer.from_pretrained(str(adapter_path), local_files_only=True)

    # Load LoRA adapter
    model = PeftModel.from_pretrained(
        base_model, str(adapter_path), adapter_name="default", local_files_only=True
    )
    model.eval()

    # Store model and tokenizer in app.state
    app.state.model = model
    app.state.tokenizer = tokenizer

    print("Model loaded successfully!")

    yield  # The application runs

    # --- Shutdown logic (optional, clears resources) ---
    print("Unloading model...")
    app.state.model = None
    app.state.tokenizer = None


# Initialize FastAPI app with the new lifespan handler
app = FastAPI(title="BioBERT Disease NER API", lifespan=lifespan)

# Configure CORS to allow requests from the frontend
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],  # In production, specify your frontend URL
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


# Pydantic models remain the same
class TextInput(BaseModel):
    text: str


class EntityOutput(BaseModel):
    entity: str
    label: str


# The old @app.on_event("startup") function is no longer needed


def group_tokens_into_entities(
    tokens: List[str], predictions: List[str]
) -> List[Dict[str, str]]:
    """
    Group B- and I- token predictions into complete entity strings.
    This is the crucial logic from run_inference_local.py
    """
    entities = []
    current_entity = []
    current_label = None

    for token, pred in zip(tokens, predictions):
        # Remove special tokens and subword markers
        if token in ["[CLS]", "[SEP]", "[PAD]"]:
            continue

        # Clean up subword tokens (remove ##)
        clean_token = token.replace("##", "")

        if pred.startswith("B-"):
            # Start of a new entity
            if current_entity:
                # Save the previous entity
                entity_text = "".join(current_entity).strip()
                if entity_text:
                    entities.append(
                        {
                            "entity": entity_text,
                            "label": current_label.replace("B-", "").replace("I-", ""),
                        }
                    )

            # Start new entity
            current_entity = [clean_token]
            current_label = pred

        elif pred.startswith("I-") and current_entity:
            # Continuation of current entity
            # Add space before token if it's not a subword
            if not token.startswith("##"):
                current_entity.append(" ")
            current_entity.append(clean_token)

        else:  # pred == "O" or no current entity
            # Save current entity if exists
            if current_entity:
                entity_text = "".join(current_entity).strip()
                if entity_text:
                    entities.append(
                        {
                            "entity": entity_text,
                            "label": current_label.replace("B-", "").replace("I-", ""),
                        }
                    )
                current_entity = []
                current_label = None

    # Don't forget the last entity
    if current_entity:
        entity_text = "".join(current_entity).strip()
        if entity_text:
            entities.append(
                {
                    "entity": entity_text,
                    "label": current_label.replace("B-", "").replace("I-", ""),
                }
            )

    return entities


@app.post("/analyze", response_model=List[EntityOutput])
async def analyze_text(input_data: TextInput):
    """
    Analyze input text and return detected disease entities
    """
    # Access model and tokenizer from app.state
    if (
        not hasattr(app.state, "model")
        or not app.state.model
        or not hasattr(app.state, "tokenizer")
        or not app.state.tokenizer
    ):
        raise HTTPException(status_code=503, detail="Model not loaded or is loading")

    model = app.state.model
    tokenizer = app.state.tokenizer

    text = input_data.text.strip()
    if not text:
        return []

    try:
        # Tokenize input
        inputs = tokenizer(
            text, return_tensors="pt", truncation=True, max_length=512, padding=True
        )

        # Get predictions
        with torch.no_grad():
            outputs = model(**inputs)
            predictions = torch.argmax(outputs.logits, dim=-1)

        # Convert token IDs back to tokens
        tokens = tokenizer.convert_ids_to_tokens(inputs["input_ids"][0])

        # Convert prediction IDs to labels
        pred_labels = [id2label[p.item()] for p in predictions[0]]

        # Group tokens into entities
        entities = group_tokens_into_entities(tokens, pred_labels)

        return entities

    except Exception as e:
        print(f"Error during inference: {str(e)}")
        raise HTTPException(status_code=500, detail=f"Inference error: {str(e)}")


@app.get("/")
async def root():
    """Health check endpoint"""
    model_loaded = hasattr(app.state, "model") and app.state.model is not None
    return {
        "status": "running",
        "message": "BioBERT Disease NER API is ready",
        "model_loaded": model_loaded,
    }


@app.get("/health")
async def health_check():
    """Detailed health check"""
    model_loaded = hasattr(app.state, "model") and app.state.model is not None
    tokenizer_loaded = (
        hasattr(app.state, "tokenizer") and app.state.tokenizer is not None
    )

    return {
        "status": "healthy" if model_loaded and tokenizer_loaded else "unhealthy",
        "model_loaded": model_loaded,
        "tokenizer_loaded": tokenizer_loaded,
    }
