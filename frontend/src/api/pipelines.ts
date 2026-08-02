export type ParseResponse = {
  num_nodes: number
  num_edges: number
  is_dag: boolean
}

export type NodeExecutionResult = {
  status: 'ok' | 'error' | 'skipped' | string
  outputs: Record<string, unknown>
  error?: string | null
}

export type ExecuteResponse = {
  success: boolean
  is_dag: boolean
  order: string[]
  results: Record<string, NodeExecutionResult>
  pipeline_outputs: Record<string, unknown>
  error?: string | null
}

export type PipelinePayload = {
  nodes: Array<{
    id: string
    type: string
    position: { x: number; y: number }
    data: Record<string, unknown>
  }>
  edges: Array<{
    id: string
    source: string
    target: string
    sourceHandle: string | null
    targetHandle: string | null
  }>
  inputs?: Record<string, unknown>
}

const API_BASE = import.meta.env.VITE_API_BASE_URL ?? 'http://localhost:8000'

async function postJson<T>(path: string, body: unknown): Promise<T> {
  const response = await fetch(`${API_BASE}${path}`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Accept: 'application/json',
    },
    body: JSON.stringify(body),
  })

  if (!response.ok) {
    let detail = `Request failed (${response.status})`
    try {
      const errBody = await response.json()
      if (typeof errBody?.detail === 'string') detail = errBody.detail
      else if (errBody?.message) detail = errBody.message
      else if (Array.isArray(errBody?.detail)) {
        detail = errBody.detail
          .map((d: { msg?: string }) => d.msg)
          .filter(Boolean)
          .join('; ')
      }
    } catch {
      // keep default
    }
    throw new Error(detail)
  }

  return response.json() as Promise<T>
}

export async function parsePipeline(
  pipeline: PipelinePayload,
): Promise<ParseResponse> {
  return postJson<ParseResponse>('/api/v1/pipelines/parse', pipeline)
}

export async function executePipeline(
  pipeline: PipelinePayload,
): Promise<ExecuteResponse> {
  return postJson<ExecuteResponse>('/api/v1/pipelines/execute', {
    ...pipeline,
    inputs: pipeline.inputs ?? {},
  })
}

export function summarizeParseResult(result: ParseResponse): string {
  const counts = `This pipeline has ${result.num_nodes} node${result.num_nodes === 1 ? '' : 's'} and ${result.num_edges} connection${result.num_edges === 1 ? '' : 's'}`
  if (result.is_dag) {
    return `${counts}, and forms a valid, cycle-free workflow.`
  }
  return `${counts}, but contains a cycle — it is not a valid DAG and cannot be executed in dependency order.`
}

export function summarizeExecuteResult(result: ExecuteResponse): string {
  if (!result.is_dag) {
    return result.error || 'Pipeline contains a cycle and cannot be executed.'
  }
  const ok = Object.values(result.results).filter((r) => r.status === 'ok').length
  const failed = Object.values(result.results).filter((r) => r.status === 'error').length
  if (result.success) {
    const outs = Object.keys(result.pipeline_outputs)
    const outHint =
      outs.length > 0
        ? ` Pipeline outputs: ${outs.join(', ')}.`
        : ''
    return `Executed ${ok} node${ok === 1 ? '' : 's'} successfully.${outHint}`
  }
  return (
    result.error ||
    `Execution failed (${failed} error${failed === 1 ? '' : 's'}). See per-node results.`
  )
}
