"""Pure graph analysis: counts and DAG detection via Kahn's algorithm."""

from __future__ import annotations

from collections import defaultdict, deque
from typing import Iterable


def count_nodes(node_ids: Iterable[str]) -> int:
    return len(list(node_ids))


def count_edges(edges: Iterable[tuple[str, str]]) -> int:
    return len(list(edges))


def topological_sort(
    node_ids: Iterable[str],
    edges: Iterable[tuple[str, str]],
) -> list[str] | None:
    """Return a topological order, or None if the graph contains a cycle."""
    nodes = list(node_ids)
    edge_list = list(edges)

    adjacency: dict[str, list[str]] = defaultdict(list)
    in_degree: dict[str, int] = {n: 0 for n in nodes}

    for source, target in edge_list:
        if source not in in_degree or target not in in_degree:
            continue
        adjacency[source].append(target)
        in_degree[target] += 1

    queue: deque[str] = deque([n for n, deg in in_degree.items() if deg == 0])
    order: list[str] = []

    while queue:
        current = queue.popleft()
        order.append(current)
        for neighbor in adjacency[current]:
            in_degree[neighbor] -= 1
            if in_degree[neighbor] == 0:
                queue.append(neighbor)

    if len(order) != len(nodes):
        return None
    return order


def is_directed_acyclic_graph(
    node_ids: Iterable[str],
    edges: Iterable[tuple[str, str]],
) -> bool:
    """Return True if the directed graph has no cycles (Kahn's algorithm)."""
    return topological_sort(node_ids, edges) is not None



def analyze_pipeline(
    node_ids: list[str],
    edges: list[tuple[str, str]],
) -> dict[str, int | bool]:
    return {
        "num_nodes": count_nodes(node_ids),
        "num_edges": count_edges(edges),
        "is_dag": is_directed_acyclic_graph(node_ids, edges),
    }
