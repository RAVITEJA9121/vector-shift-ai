from fastapi import APIRouter

from app.schemas.pipeline import (
    ExecuteRequest,
    ExecuteResponse,
    ParseResponse,
    Pipeline,
)
from app.services.executor import execute_pipeline
from app.services.graph import analyze_pipeline

router = APIRouter(prefix="/pipelines", tags=["pipelines"])


@router.post("/parse", response_model=ParseResponse)
def parse_pipeline(pipeline: Pipeline) -> ParseResponse:
    node_ids = [n.id for n in pipeline.nodes]
    edges = [(e.source, e.target) for e in pipeline.edges]
    result = analyze_pipeline(node_ids, edges)
    return ParseResponse(**result)


@router.post("/execute", response_model=ExecuteResponse)
async def execute_pipeline_route(request: ExecuteRequest) -> ExecuteResponse:
    pipeline = Pipeline(nodes=request.nodes, edges=request.edges)
    return await execute_pipeline(pipeline, runtime_inputs=request.inputs)
