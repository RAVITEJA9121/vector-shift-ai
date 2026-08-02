import { beforeEach, describe, expect, it } from 'vitest'

import { usePipelineStore } from './pipelineStore'

describe('pipelineStore', () => {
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

  it('creates stable typed ids', () => {
    const a = usePipelineStore.getState().addNode('text', { x: 0, y: 0 })
    const b = usePipelineStore.getState().addNode('text', { x: 10, y: 10 })
    const c = usePipelineStore.getState().addNode('input', { x: 20, y: 20 })
    expect(a).toBe('text-1')
    expect(b).toBe('text-2')
    expect(c).toBe('input-1')
  })

  it('updates field values', () => {
    const id = usePipelineStore.getState().addNode('input', { x: 0, y: 0 })
    usePipelineStore.getState().updateNodeField(id, 'name', 'source')
    const node = usePipelineStore.getState().nodes.find((n) => n.id === id)
    expect(node?.data.values.name).toBe('source')
  })

  it('serializes without client-only selection state', () => {
    const id = usePipelineStore.getState().addNode('llm', { x: 5, y: 7 })
    usePipelineStore.setState((s) => ({
      nodes: s.nodes.map((n) => (n.id === id ? { ...n, selected: true } : n)),
    }))
    const payload = usePipelineStore.getState().getSerializablePipeline()
    expect(payload.nodes[0]).toMatchObject({
      id: 'llm-1',
      type: 'llm',
      position: { x: 5, y: 7 },
    })
    expect(payload.nodes[0]).not.toHaveProperty('selected')
  })

  it('supports undo after add', () => {
    usePipelineStore.getState().addNode('math', { x: 0, y: 0 })
    expect(usePipelineStore.getState().nodes).toHaveLength(1)
    usePipelineStore.getState().undo()
    expect(usePipelineStore.getState().nodes).toHaveLength(0)
  })

  it('removes edges when dynamic handles disappear', () => {
    const id = usePipelineStore.getState().addNode('text', { x: 0, y: 0 })
    usePipelineStore.getState().setNodeDynamicInputs(
      id,
      [
        { id: 'document', label: 'document' },
        { id: 'persona', label: 'persona' },
      ],
      [],
    )
    usePipelineStore.setState({
      edges: [
        {
          id: 'e1',
          source: 'x',
          target: id,
          sourceHandle: 'value',
          targetHandle: 'persona',
        },
      ],
    })
    usePipelineStore
      .getState()
      .setNodeDynamicInputs(id, [{ id: 'document', label: 'document' }], ['persona'])
    expect(usePipelineStore.getState().edges).toHaveLength(0)
    expect(usePipelineStore.getState().warning).toContain('persona')
  })
})
