import { beforeEach, describe, expect, it } from 'vitest'

import { usePipelineStore } from './pipelineStore'

describe('updateNodeData size guard', () => {
  beforeEach(() => {
    usePipelineStore.setState({
      nodes: [],
      edges: [],
      sequences: {},
      past: [],
      future: [],
      warning: null,
      execution: null,
    })
  })

  it('does not replace the node when width/height are unchanged', () => {
    const id = usePipelineStore.getState().addNode('text', { x: 0, y: 0 })
    usePipelineStore.getState().updateNodeData(id, { width: 260, height: 160 })
    const first = usePipelineStore.getState().nodes.find((n) => n.id === id)

    usePipelineStore.getState().updateNodeData(id, { width: 260, height: 160 })
    const second = usePipelineStore.getState().nodes.find((n) => n.id === id)

    expect(second).toBe(first)
  })

  it('skips no-op size patches after an initial size is set', () => {
    const id = usePipelineStore.getState().addNode('text', { x: 10, y: 10 })
    usePipelineStore.getState().updateNodeData(id, { width: 280, height: 180 })
    const before = usePipelineStore.getState().nodes[0]
    usePipelineStore.getState().updateNodeData(id, { width: 280, height: 180 })
    const after = usePipelineStore.getState().nodes[0]
    expect(after).toBe(before)
  })
})

