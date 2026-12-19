FROM python:3.12-slim
WORKDIR /app
COPY requirements-translation.txt .
RUN pip install --no-cache-dir -r requirements-translation.txt
COPY index.html chat.css chat-ui.mjs chat-engine.mjs carbon-engine.mjs conversation-controls.mjs journey-engine.mjs knowledge-engine.mjs quick-carbon.mjs translation-client.mjs translation-config.json translation_service.py ./
ENV PYTHONUNBUFFERED=1
CMD exec gunicorn --bind :${PORT:-8080} --workers 2 --threads 4 --timeout 30 --access-logfile /dev/null translation_service:application
