import asyncio

from fastapi.testclient import TestClient

from app.main import app
from app.schemas.pipeline import Edge, Node, Pipeline, Position
from app.services.executor import execute_pipeline
from app.services.runners import evaluate_simple_expression, render_template

client = TestClient(app)


def test_render_template():
    assert (
        render_template("Hi {{name}}", {"name": "Ada"})
        == "Hi Ada"
    )


def test_evaluate_expression():
    assert evaluate_simple_expression("value > 0", {"value": 3}) is True
    assert evaluate_simple_expression("value == true", {"value": True}) is True
    assert evaluate_simple_expression("active == true", {"active": False}) is False


def test_execute_math_pipeline():
    pipeline = Pipeline(
        nodes=[
            Node(
                id="math-1",
                type="math",
                position=Position(x=0, y=0),
                data={"values": {"operation": "add", "constantA": 2, "constantB": 3}},
            ),
            Node(
                id="output-1",
                type="output",
                position=Position(x=100, y=0),
                data={"values": {"name": "sum"}},
            ),
        ],
        edges=[
            Edge(
                id="e1",
                source="math-1",
                target="output-1",
                sourceHandle="result",
                targetHandle="value",
            )
        ],
    )
    result = asyncio.run(execute_pipeline(pipeline))
    assert result.success is True
    assert result.pipeline_outputs["sum"] == 5
    assert result.results["math-1"].outputs["result"] == 5


def test_execute_text_with_input():
    pipeline = Pipeline(
        nodes=[
            Node(
                id="input-1",
                type="input",
                position=Position(x=0, y=0),
                data={"values": {"name": "document", "defaultValue": "hello"}},
            ),
            Node(
                id="text-1",
                type="text",
                position=Position(x=100, y=0),
                data={"values": {"template": "Doc: {{document}}"}},
            ),
        ],
        edges=[
            Edge(
                id="e1",
                source="input-1",
                target="text-1",
                sourceHandle="value",
                targetHandle="document",
            )
        ],
    )
    result = asyncio.run(execute_pipeline(pipeline))
    assert result.success is True
    assert result.results["text-1"].outputs["output"] == "Doc: hello"


def test_execute_route_math():
    payload = {
        "nodes": [
            {
                "id": "math-1",
                "type": "math",
                "position": {"x": 0, "y": 0},
                "data": {
                    "values": {
                        "operation": "multiply",
                        "constantA": 4,
                        "constantB": 5,
                    }
                },
            }
        ],
        "edges": [],
        "inputs": {},
    }
    response = client.post("/api/v1/pipelines/execute", json=payload)
    assert response.status_code == 200
    body = response.json()
    assert body["success"] is True
    assert body["results"]["math-1"]["outputs"]["result"] == 20


def test_execute_rejects_cycle():
    payload = {
        "nodes": [
            {"id": "a", "type": "text", "position": {"x": 0, "y": 0}, "data": {"values": {"template": "a"}}},
            {"id": "b", "type": "text", "position": {"x": 0, "y": 0}, "data": {"values": {"template": "b"}}},
        ],
        "edges": [
            {"id": "e1", "source": "a", "target": "b"},
            {"id": "e2", "source": "b", "target": "a"},
        ],
    }
    response = client.post("/api/v1/pipelines/execute", json=payload)
    assert response.status_code == 200
    body = response.json()
    assert body["success"] is False
    assert body["is_dag"] is False


def test_llm_requires_api_key():
    payload = {
        "nodes": [
            {
                "id": "llm-1",
                "type": "llm",
                "position": {"x": 0, "y": 0},
                "data": {
                    "values": {
                        "provider": "openai",
                        "model": "gpt-4o-mini",
                        "userPrompt": "hi",
                        "apiKey": "",
                    }
                },
            }
        ],
        "edges": [],
    }
    response = client.post("/api/v1/pipelines/execute", json=payload)
    assert response.status_code == 200
    body = response.json()
    assert body["success"] is False
    assert "API key" in (body["results"]["llm-1"]["error"] or "")
