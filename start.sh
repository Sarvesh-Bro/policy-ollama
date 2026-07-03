#!/bin/bash
# Policy Ollama - Start Script

set -e

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"

echo ""
echo "🦙 Policy Ollama — Starting Up"
echo "================================"

# Check Ollama
if ! command -v ollama &> /dev/null; then
    echo "⚠️  Ollama not found. Install it from https://ollama.ai"
    exit 1
fi

echo "✅ Ollama found"

# Check if model exists
MODEL="${DEFAULT_MODEL:-qwen2.5:7b}"
if ! ollama list | grep -q "${MODEL%%:*}"; then
    echo "📥 Pulling model: $MODEL (this may take a few minutes)..."
    ollama pull "$MODEL"
fi

echo "✅ Model ready: $MODEL"

# Start Ollama in background if not running
if ! curl -sf http://localhost:11434/api/tags > /dev/null 2>&1; then
    echo "🚀 Starting Ollama..."
    ollama serve &
    sleep 3
fi

echo "✅ Ollama running"

# Start backend
echo "🔌 Starting backend (port 8000)..."
cd "$SCRIPT_DIR/backend"
python main.py &
BACKEND_PID=$!

sleep 2

# Start frontend
echo "🌐 Starting frontend (port 5173)..."
cd "$SCRIPT_DIR/frontend"
npm run dev &
FRONTEND_PID=$!

echo ""
echo "================================"
echo "🎉 Policy Ollama is running!"
echo "   Frontend: http://localhost:5173"
echo "   Backend:  http://localhost:8000"
echo "   API Docs: http://localhost:8000/docs"
echo "================================"
echo ""
echo "Press Ctrl+C to stop all services"

# Wait and cleanup on exit
trap "echo ''; echo 'Shutting down...'; kill $BACKEND_PID $FRONTEND_PID 2>/dev/null; exit 0" INT TERM
wait
