import random

from app.services.graph import analyze_pipeline, is_directed_acyclic_graph


def test_empty_graph():
    result = analyze_pipeline([], [])
    assert result == {"num_nodes": 0, "num_edges": 0, "is_dag": True}


def test_single_node():
    result = analyze_pipeline(["a"], [])
    assert result["num_nodes"] == 1
    assert result["num_edges"] == 0
    assert result["is_dag"] is True


def test_disjoint_components():
    nodes = ["a", "b", "c", "d"]
    edges = [("a", "b"), ("c", "d")]
    assert is_directed_acyclic_graph(nodes, edges) is True


def test_simple_cycle():
    nodes = ["a", "b", "c"]
    edges = [("a", "b"), ("b", "c"), ("c", "a")]
    assert is_directed_acyclic_graph(nodes, edges) is False


def test_diamond_dag():
    nodes = ["a", "b", "c", "d"]
    edges = [("a", "b"), ("a", "c"), ("b", "d"), ("c", "d")]
    result = analyze_pipeline(nodes, edges)
    assert result["num_nodes"] == 4
    assert result["num_edges"] == 4
    assert result["is_dag"] is True


def test_large_random_dag_performance():
    rng = random.Random(42)
    n = 200
    nodes = [f"n{i}" for i in range(n)]
    edges = []
    for i in range(n):
        for j in range(i + 1, min(i + 4, n)):
            if rng.random() < 0.5:
                edges.append((nodes[i], nodes[j]))
    result = analyze_pipeline(nodes, edges)
    assert result["num_nodes"] == n
    assert result["is_dag"] is True
