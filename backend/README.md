# BioBERT Disease NER Backend

This directory contains the Python/FastAPI backend for the BioBERT Disease Analyzer.

## Important Note

**Lovable cannot run Python backends.** This code is provided as a reference implementation that you'll need to run separately on your local machine.

## Setup Instructions

### 1. Prepare the Model Files

Create a folder named `biobert-lora-ncbi-disease` in this `backend` directory and place your model files inside it:

```
backend/
├── main.py
├── requirements.txt
├── README.md
└── biobert-lora-ncbi-disease/
    ├── adapter_config.json
    ├── adapter_model.safetensors
    ├── special_tokens_map.json
    ├── tokenizer.json
    ├── tokenizer_config.json
    └── vocab.txt
```

### 2. Install Dependencies

Make sure you have Python 3.8+ installed, then install the required packages:

```bash
pip install -r requirements.txt
```

### 3. Run the Server

Start the FastAPI server:

```bash
uvicorn main:app --reload
```

The server will start on `http://127.0.0.1:8000`

### 4. Test the API

You can test the API using curl:

```bash
curl -X POST "http://127.0.0.1:8000/analyze" \
  -H "Content-Type: application/json" \
  -d '{"text": "The patient has diabetes mellitus and lung cancer."}'
```

Expected response:
```json
[
  {"entity": "diabetes mellitus", "label": "Disease"},
  {"entity": "lung cancer", "label": "Disease"}
]
```

## API Endpoints

- `GET /` - Health check
- `GET /health` - Detailed health status
- `POST /analyze` - Analyze text for disease entities
  - Request body: `{"text": "your medical text here"}`
  - Response: Array of entities with their labels

## How It Works

1. **Model Loading**: On startup, the server loads:
   - Base BioBERT model from HuggingFace
   - Tokenizer from your local folder
   - LoRA adapter from your local folder

2. **Inference**: When you send text to `/analyze`:
   - Text is tokenized
   - Model makes predictions
   - Tokens are grouped into complete entities using B-/I- tag logic
   - Clean entity strings are returned

3. **Entity Grouping**: The crucial `group_tokens_into_entities()` function merges:
   - `B-Disease` (beginning of disease)
   - `I-Disease` (inside/continuation of disease)
   - Into complete entity strings like "diabetes mellitus" or "lung cancer"

## Troubleshooting

- **Model not loading**: Check that the `biobert-lora-ncbi-disease` folder is in the correct location
- **CORS errors**: The backend allows all origins by default. For production, update the CORS settings
- **Port already in use**: Change the port with `uvicorn main:app --reload --port 8001`
