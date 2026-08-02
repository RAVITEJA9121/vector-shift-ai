# Visual Pipeline Builder

Node-based workflow canvas for assembling data/AI pipelines visually, with server-side DAG validation.

## Stack

- **Frontend:** React + TypeScript + Vite + React Flow + Zustand + CSS design tokens
- **Backend:** FastAPI + Pydantic v2 (Kahn’s algorithm for DAG detection)

## Quick start (Docker)

```bash
docker compose up --build
```

- App: http://localhost:5173  
- API docs: http://localhost:8000/docs  
- Health: http://localhost:8000/health  

## Local development

### Backend

```bash
cd backend
python3 -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
uvicorn app.main:app --reload --port 8000
```

### Frontend

```bash
cd frontend
npm install
npm run dev
```

Set `VITE_API_BASE_URL` (defaults to `http://localhost:8000`).

## Tests

```bash
# Backend
cd backend && source .venv/bin/activate && pytest

# Frontend
cd frontend && npm test
```

## Adding a node type

1. Create a config object in `frontend/src/nodes/configs/` (title, category, handles, fields).
2. Register it in `frontend/src/nodes/registry.ts`.

No new React component is required — `BaseNode` renders every config.

## API

### Validate graph

`POST /api/v1/pipelines/parse`

```json
{
  "nodes": [{ "id": "text-1", "type": "text", "position": { "x": 0, "y": 0 }, "data": {} }],
  "edges": []
}
```

Response:

```json
{ "num_nodes": 1, "num_edges": 0, "is_dag": true }
```

### Execute pipeline

`POST /api/v1/pipelines/execute`

Runs nodes in topological order (Input → Text/LLM/HTTP/Math/… → Output). Wired handles override field defaults. LLM requires an API key in the node’s Advanced settings; HTTP performs a real outbound request.

In the UI use **Execute** (Validate only checks DAG shape). After a run, nodes show ok/error badges and the left panel lists per-node outputs.
