import {
  applyEdgeChanges,
  applyNodeChanges,
  type Connection,
  type Edge,
  type EdgeChange,
  type Node,
  type NodeChange,
  type XYPosition,
  addEdge as rfAddEdge,
} from '@xyflow/react'
import { create } from 'zustand'

import type { ExecuteResponse, NodeExecutionResult } from '../api/pipelines'
import { createDefaultNodeData, getNodeConfig } from '../nodes/registry'
import type { FieldValue, HandleDef, PipelineNodeData } from '../nodes/types'

export type PipelineNode = Node<PipelineNodeData>
export type PipelineEdge = Edge

type HistorySnapshot = {
  nodes: PipelineNode[]
  edges: PipelineEdge[]
  sequences: Record<string, number>
}

type PipelineState = {
  nodes: PipelineNode[]
  edges: PipelineEdge[]
  sequences: Record<string, number>
  past: HistorySnapshot[]
  future: HistorySnapshot[]
  warning: string | null
  execution: ExecuteResponse | null

  onNodesChange: (changes: NodeChange<PipelineNode>[]) => void
  onEdgesChange: (changes: EdgeChange<PipelineEdge>[]) => void
  onConnect: (connection: Connection) => void
  addNode: (type: string, position: XYPosition) => string
  updateNodeData: (id: string, patch: Partial<PipelineNodeData>) => void
  updateNodeField: (id: string, key: string, value: FieldValue) => void
  setNodeDynamicInputs: (id: string, handles: HandleDef[], removed: string[]) => void
  deleteSelected: () => void
  duplicateNode: (id: string) => void
  clearWarning: () => void
  setExecution: (execution: ExecuteResponse | null) => void
  getNodeExecution: (id: string) => NodeExecutionResult | undefined
  undo: () => void
  redo: () => void
  getSerializablePipeline: () => {
    nodes: Array<{
      id: string
      type: string
      position: XYPosition
      data: Record<string, unknown>
    }>
    edges: Array<{
      id: string
      source: string
      target: string
      sourceHandle: string | null
      targetHandle: string | null
    }>
  }
}

const MAX_HISTORY = 50

function snapshot(state: Pick<PipelineState, 'nodes' | 'edges' | 'sequences'>): HistorySnapshot {
  return {
    nodes: structuredClone(state.nodes),
    edges: structuredClone(state.edges),
    sequences: { ...state.sequences },
  }
}

function pushHistory(state: PipelineState): Partial<PipelineState> {
  const past = [...state.past, snapshot(state)].slice(-MAX_HISTORY)
  return { past, future: [] }
}

function nextId(sequences: Record<string, number>, type: string): {
  id: string
  sequences: Record<string, number>
} {
  const next = (sequences[type] ?? 0) + 1
  return {
    id: `${type}-${next}`,
    sequences: { ...sequences, [type]: next },
  }
}

export const usePipelineStore = create<PipelineState>((set, get) => ({
  nodes: [],
  edges: [],
  sequences: {},
  past: [],
  future: [],
  warning: null,
  execution: null,

  onNodesChange: (changes) => {
    set((state) => ({
      nodes: applyNodeChanges(changes, state.nodes),
    }))
  },

  onEdgesChange: (changes) => {
    const significant = changes.some((c) => c.type === 'remove' || c.type === 'add')
    set((state) => ({
      ...(significant ? pushHistory(state) : {}),
      edges: applyEdgeChanges(changes, state.edges),
    }))
  },

  onConnect: (connection) => {
    if (!connection.source || !connection.target) return
    if (
      connection.source === connection.target &&
      connection.sourceHandle === connection.targetHandle
    ) {
      return
    }
    const duplicate = get().edges.some(
      (e) =>
        e.source === connection.source &&
        e.target === connection.target &&
        e.sourceHandle === connection.sourceHandle &&
        e.targetHandle === connection.targetHandle,
    )
    if (duplicate) return

    set((state) => ({
      ...pushHistory(state),
      edges: rfAddEdge(
        {
          ...connection,
          id: `e-${connection.source}-${connection.sourceHandle ?? 'out'}-${connection.target}-${connection.targetHandle ?? 'in'}-${Date.now()}`,
        },
        state.edges,
      ),
    }))
  },

  addNode: (type, position) => {
    const config = getNodeConfig(type)
    if (!config) {
      throw new Error(`Unknown node type: ${type}`)
    }
    let createdId = ''
    set((state) => {
      const { id, sequences } = nextId(state.sequences, type)
      createdId = id
      const node: PipelineNode = {
        id,
        type: 'pipeline',
        position,
        data: createDefaultNodeData(type),
        dragHandle: '.node-drag-handle',
      }
      return {
        ...pushHistory(state),
        sequences,
        nodes: [...state.nodes, node],
      }
    })
    return createdId
  },

  updateNodeData: (id, patch) => {
    set((state) => ({
      nodes: state.nodes.map((node) => {
        if (node.id !== id) return node
        if (
          patch.width !== undefined &&
          patch.height !== undefined &&
          node.data.width === patch.width &&
          node.data.height === patch.height &&
          Object.keys(patch).every((k) => k === 'width' || k === 'height')
        ) {
          return node
        }
        return { ...node, data: { ...node.data, ...patch } }
      }),
    }))
  },

  updateNodeField: (id, key, value) => {
    set((state) => ({
      nodes: state.nodes.map((node) =>
        node.id === id
          ? {
              ...node,
              data: {
                ...node.data,
                values: { ...node.data.values, [key]: value },
              },
            }
          : node,
      ),
    }))
  },

  setNodeDynamicInputs: (id, handles, removed) => {
    set((state) => {
      let warning = state.warning
      const edges = state.edges.filter((edge) => {
        if (edge.target !== id) return true
        if (!edge.targetHandle || !removed.includes(edge.targetHandle)) return true
        warning = `Removed connection to deleted variable "{{${edge.targetHandle}}}" on ${id}`
        return false
      })
      return {
        warning,
        edges,
        nodes: state.nodes.map((node) =>
          node.id === id
            ? { ...node, data: { ...node.data, dynamicInputs: handles } }
            : node,
        ),
      }
    })
  },

  deleteSelected: () => {
    set((state) => {
      const selectedNodeIds = new Set(
        state.nodes.filter((n) => n.selected).map((n) => n.id),
      )
      if (
        selectedNodeIds.size === 0 &&
        !state.edges.some((e) => e.selected)
      ) {
        return state
      }
      return {
        ...pushHistory(state),
        nodes: state.nodes.filter((n) => !n.selected),
        edges: state.edges.filter(
          (e) =>
            !e.selected &&
            !selectedNodeIds.has(e.source) &&
            !selectedNodeIds.has(e.target),
        ),
      }
    })
  },

  duplicateNode: (id) => {
    set((state) => {
      const source = state.nodes.find((n) => n.id === id)
      if (!source) return state
      const { id: newId, sequences } = nextId(state.sequences, source.data.configType)
      const clone: PipelineNode = {
        ...structuredClone(source),
        id: newId,
        selected: false,
        position: {
          x: source.position.x + 40,
          y: source.position.y + 40,
        },
      }
      return {
        ...pushHistory(state),
        sequences,
        nodes: [...state.nodes, clone],
      }
    })
  },

  clearWarning: () => set({ warning: null }),

  setExecution: (execution) => set({ execution }),

  getNodeExecution: (id) => get().execution?.results[id],

  undo: () => {
    set((state) => {
      const previous = state.past[state.past.length - 1]
      if (!previous) return state
      return {
        past: state.past.slice(0, -1),
        future: [snapshot(state), ...state.future].slice(0, MAX_HISTORY),
        nodes: previous.nodes,
        edges: previous.edges,
        sequences: previous.sequences,
      }
    })
  },

  redo: () => {
    set((state) => {
      const next = state.future[0]
      if (!next) return state
      return {
        future: state.future.slice(1),
        past: [...state.past, snapshot(state)].slice(-MAX_HISTORY),
        nodes: next.nodes,
        edges: next.edges,
        sequences: next.sequences,
      }
    })
  },

  getSerializablePipeline: () => {
    const { nodes, edges } = get()
    return {
      nodes: nodes.map((n) => ({
        id: n.id,
        type: n.data.configType,
        position: n.position,
        data: {
          values: n.data.values,
          dynamicInputs: n.data.dynamicInputs ?? [],
        },
      })),
      edges: edges.map((e) => ({
        id: e.id,
        source: e.source,
        target: e.target,
        sourceHandle: e.sourceHandle ?? null,
        targetHandle: e.targetHandle ?? null,
      })),
    }
  },
}))
