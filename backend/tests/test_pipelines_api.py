from fastapi.testclient import TestClient

from app.main import app

client = TestClient(app)


def test_health():
    response = client.get("/health")
    assert response.status_code == 200
    assert response.json()["status"] == "ok"


def test_parse_valid_dag():
    payload = {
        "nodes": [
            {"id": "input-1", "type": "input", "position": {"x": 0, "y": 0}, "data": {}},
            {"id": "text-1", "type": "text", "position": {"x": 200, "y": 0}, "data": {}},
        ],
        "edges": [
            {
                "id": "e1",
                "source": "input-1",
                "target": "text-1",
                "sourceHandle": "value",
                "targetHandle": "document",
            }
        ],
    }
    response = client.post("/api/v1/pipelines/parse", json=payload)
    assert response.status_code == 200
    body = response.json()
    assert body == {"num_nodes": 2, "num_edges": 1, "is_dag": True}


def test_parse_cycle():
    payload = {
        "nodes": [
            {"id": "a", "type": "text", "position": {"x": 0, "y": 0}, "data": {}},
            {"id": "b", "type": "text", "position": {"x": 100, "y": 0}, "data": {}},
        ],
        "edges": [
            {"id": "e1", "source": "a", "target": "b"},
            {"id": "e2", "source": "b", "target": "a"},
        ],
    }
    response = client.post("/api/v1/pipelines/parse", json=payload)
    assert response.status_code == 200
    assert response.json()["is_dag"] is False


def test_parse_invalid_edge_reference():
    payload = {
        "nodes": [
            {"id": "a", "type": "text", "position": {"x": 0, "y": 0}, "data": {}},
        ],
        "edges": [
            {"id": "e1", "source": "a", "target": "missing"},
        ],
    }
    response = client.post("/api/v1/pipelines/parse", json=payload)
    assert response.status_code == 422
