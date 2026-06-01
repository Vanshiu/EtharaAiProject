FROM python:3.10-slim

WORKDIR /app

# Prevent python from buffering console output and generating bytecode files
ENV PYTHONDONTWRITEBYTECODE=1
ENV PYTHONUNBUFFERED=1

# Install system library headers for psycopg2-binary
RUN apt-get update && apt-get install -y --no-install-recommends \
    build-essential \
    libpq-dev \
    && rm -rf /var/lib/apt/lists/*

# Install python dependencies
COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt

# Copy project files
COPY . .

EXPOSE 8000

# Launch Uvicorn pointing to main module
CMD ["uvicorn", "app.main:app", "--host", "0.0.0.0", "--port", "8000"]
