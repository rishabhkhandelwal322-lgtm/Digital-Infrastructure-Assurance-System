#!/usr/bin/env bash
# Starts backend (8000) and frontend (5173).  Usage: ./start.sh
set -e
(cd backend && pip install -q -r requirements.txt && uvicorn main:app --port 8000) &
(cd frontend && npm install --no-audit --no-fund && npm run dev) &
wait
