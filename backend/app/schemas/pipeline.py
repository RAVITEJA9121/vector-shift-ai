from typing import Any

from pydantic import BaseModel, Field, field_validator, model_validator


class Position(BaseModel):
    x: float
    y: float


class Node(BaseModel):
    id: str = Field(..., min_length=1)
    type: str = Field(..., min_length=1)
    position: Position
    data: dict[str, Any] = Field(default_factory=dict)


class Edge(BaseModel):
    id: str = Field(..., min_length=1)
    source: str = Field(..., min_length=1)
    target: str = Field(..., min_length=1)
    sourceHandle: str | None = None
    targetHandle: str | None = None


class Pipeline(BaseModel):
    nodes: list[Node] = Field(default_factory=list)
    edges: list[Edge] = Field(default_factory=list)

    @field_validator("nodes")
    @classmethod
    def unique_node_ids(cls, nodes: list[Node]) -> list[Node]:
        ids = [n.id for n in nodes]
        if len(ids) != len(set(ids)):
            raise ValueError("Node IDs must be unique")
        return nodes

    @field_validator("edges")
    @classmethod
    def unique_edge_ids(cls, edges: list[Edge]) -> list[Edge]:
        ids = [e.id for e in edges]
        if len(ids) != len(set(ids)):
            raise ValueError("Edge IDs must be unique")
        return edges

    @model_validator(mode="after")
    def edges_reference_existing_nodes(self) -> "Pipeline":
        node_ids = {n.id for n in self.nodes}
        for edge in self.edges:
            if edge.source not in node_ids:
                raise ValueError(f"Edge {edge.id} source '{edge.source}' does not exist")
            if edge.target not in node_ids:
                raise ValueError(f"Edge {edge.id} target '{edge.target}' does not exist")
        return self


class ParseResponse(BaseModel):
    num_nodes: int
    num_edges: int
    is_dag: bool


class ExecuteRequest(Pipeline):
    """Pipeline plus optional runtime values for Input nodes (keyed by input name)."""

    inputs: dict[str, Any] = Field(default_factory=dict)


class NodeExecutionResult(BaseModel):
    status: str  # ok | error | skipped
    outputs: dict[str, Any] = Field(default_factory=dict)
    error: str | None = None


class ExecuteResponse(BaseModel):
    success: bool
    is_dag: bool
    order: list[str] = Field(default_factory=list)
    results: dict[str, NodeExecutionResult] = Field(default_factory=dict)
    pipeline_outputs: dict[str, Any] = Field(default_factory=dict)
    error: str | None = None

