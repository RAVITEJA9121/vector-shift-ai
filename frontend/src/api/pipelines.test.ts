import { describe, expect, it } from 'vitest'

import { summarizeExecuteResult, summarizeParseResult } from './pipelines'

describe('summarizeParseResult', () => {
  it('describes a valid DAG', () => {
    expect(
      summarizeParseResult({ num_nodes: 6, num_edges: 5, is_dag: true }),
    ).toContain('valid, cycle-free workflow')
  })

  it('describes a cyclic graph', () => {
    expect(
      summarizeParseResult({ num_nodes: 2, num_edges: 2, is_dag: false }),
    ).toContain('contains a cycle')
  })
})

describe('summarizeExecuteResult', () => {
  it('summarizes a successful run', () => {
    expect(
      summarizeExecuteResult({
        success: true,
        is_dag: true,
        order: ['math-1'],
        results: { 'math-1': { status: 'ok', outputs: { result: 1 } } },
        pipeline_outputs: { sum: 1 },
      }),
    ).toContain('Executed 1 node')
  })
})
