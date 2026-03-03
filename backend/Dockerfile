# api/Dockerfile
FROM python:3.10-slim

WORKDIR /app

# 1. Install minimal OS dependencies for building Python packages
RUN apt-get update && apt-get install -y --no-install-recommends \
        curl \
        gcc \
        g++ \
    && rm -rf /var/lib/apt/lists/*

# --- SILENCE TENSORFLOW & PRE-DOWNLOAD ---
# 0 = all logs, 1 = no INFO, 2 = no WARNING, 3 = no ERROR
ENV TF_CPP_MIN_LOG_LEVEL=3 
ENV TF_ENABLE_ONEDNN_OPTS=0

# 3. Copy requirements and install
# We use --no-cache-dir to keep the image small
COPY requirements.txt .
RUN pip install -r requirements.txt

# Pre-download the embedding model so it's baked into the image
RUN python -c "from fastembed import TextEmbedding; TextEmbedding(model_name='BAAI/bge-small-en-v1.5')"

# 4. Copy the rest of the code
COPY . .

# 5. Ensure the current directory is in the python path
ENV PYTHONPATH=/app
# Prevent TensorFlow from over-allocating CPU threads
ENV TF_NUM_INTEROP_THREADS=2
ENV TF_NUM_INTRAOP_THREADS=2

EXPOSE 8000

# Use the full path to your main file if it's inside the api folder
# Based on your error trace, main.py is in the root /app/
CMD ["uvicorn", "main:app", "--host", "0.0.0.0", "--port", "8000"]