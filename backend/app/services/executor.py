"""Pipeline execution engine: topological run of node handlers."""

from __future__ import annotations

from typing import Any

from app.schemas.pipeline import Edge, ExecuteResponse, Node, NodeExecutionResult, Pipeline
from app.services.graph import topological_sort
from app.services.runners import execute_node


def resolve_wired_inputs(
    node_id: str,
    edges: list[Edge],
    outputs_by_node: dict[str, dict[str, Any]],
) -> dict[str, Any]:
    wired: dict[str, Any] = {}
    for edge in edges:
        if edge.target != node_id:
            continue
        source_outputs = outputs_by_node.get(edge.source) or {}
        handle = edge.sourceHandle or "value"
        target_handle = edge.targetHandle or "value"
        if handle in source_outputs:
            wired[target_handle] = source_outputs[handle]
        elif len(source_outputs) == 1 and edge.sourceHandle is None:
            wired[target_handle] = next(iter(source_outputs.values()))
    return wired


async def execute_pipeline(
    pipeline: Pipeline,
    runtime_inputs: dict[str, Any] | None = None,
) -> ExecuteResponse:
    runtime_inputs = runtime_inputs or {}
    node_ids = [n.id for n in pipeline.nodes]
    edge_pairs = [(e.source, e.target) for e in pipeline.edges]
    order = topological_sort(node_ids, edge_pairs)

    if order is None:
        return ExecuteResponse(
            success=False,
            is_dag=False,
            order=[],
            results={},
            pipeline_outputs={},
            error="Pipeline contains a cycle and cannot be executed",
        )

    nodes_by_id: dict[str, Node] = {n.id: n for n in pipeline.nodes}
    results: dict[str, NodeExecutionResult] = {}
    outputs_by_node: dict[str, dict[str, Any]] = {}

    for node_id in order:
        node = nodes_by_id[node_id]
        wired = resolve_wired_inputs(node_id, pipeline.edges, outputs_by_node)
        try:
            outputs = await execute_node(
                node.type,
                node.data,
                wired,
                runtime_inputs,
            )
            results[node_id] = NodeExecutionResult(
                status="ok",
                outputs=outputs,
            )
            outputs_by_node[node_id] = outputs
        except Exception as exc:  # noqa: BLE001 - surface per-node failures
            results[node_id] = NodeExecutionResult(
                status="error",
                outputs={},
                error=str(exc),
            )
            # Stop further execution when a node fails (fail-fast, n8n-like)
            for remaining in order[order.index(node_id) + 1 :]:
                results[remaining] = NodeExecutionResult(
                    status="skipped",
                    outputs={},
                    error="Skipped because an upstream node failed",
                )
            pipeline_outputs = _collect_pipeline_outputs(nodes_by_id, outputs_by_node)
            return ExecuteResponse(
                success=False,
                is_dag=True,
                order=order,
                results=results,
                pipeline_outputs=pipeline_outputs,
                error=f"Node {node_id} failed: {exc}",
            )

    pipeline_outputs = _collect_pipeline_outputs(nodes_by_id, outputs_by_node)
    return ExecuteResponse(
        success=True,
        is_dag=True,
        order=order,
        results=results,
        pipeline_outputs=pipeline_outputs,
        error=None,
    )


def _collect_pipeline_outputs(
    nodes_by_id: dict[str, Node],
    outputs_by_node: dict[str, dict[str, Any]],
) -> dict[str, Any]:
    collected: dict[str, Any] = {}
    for node_id, node in nodes_by_id.items():
        if node.type != "output":
            continue
        values = node.data.get("values") if isinstance(node.data, dict) else {}
        name = "output"
        if isinstance(values, dict) and values.get("name"):
            name = str(values["name"])
        outs = outputs_by_node.get(node_id) or {}
        collected[name] = outs.get("value")
    return collected
