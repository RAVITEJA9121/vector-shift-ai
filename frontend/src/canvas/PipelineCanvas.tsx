import {
  Background,
  BackgroundVariant,
  Controls,
  MiniMap,
  ReactFlow,
  ReactFlowProvider,
  useReactFlow,
  type Connection,
  type OnConnect,
} from '@xyflow/react'
import '@xyflow/react/dist/style.css'
import { useCallback, useMemo, type DragEvent, type KeyboardEvent } from 'react'

import { BaseNode } from '../nodes/BaseNode'
import { usePipelineStore } from '../store/pipelineStore'

const GRID_SIZE = 16

function CanvasInner() {
  const nodes = usePipelineStore((s) => s.nodes)
  const edges = usePipelineStore((s) => s.edges)
  const onNodesChange = usePipelineStore((s) => s.onNodesChange)
  const onEdgesChange = usePipelineStore((s) => s.onEdgesChange)
  const onConnect = usePipelineStore((s) => s.onConnect)
  const addNode = usePipelineStore((s) => s.addNode)
  const deleteSelected = usePipelineStore((s) => s.deleteSelected)
  const undo = usePipelineStore((s) => s.undo)
  const redo = usePipelineStore((s) => s.redo)
  const { screenToFlowPosition } = useReactFlow()

  const nodeTypes = useMemo(() => ({ pipeline: BaseNode }), [])

  const handleConnect: OnConnect = useCallback(
    (connection: Connection) => onConnect(connection),
    [onConnect],
  )

  const onDragOver = useCallback((event: DragEvent) => {
    event.preventDefault()
    event.dataTransfer.dropEffect = 'move'
  }, [])

  const onDrop = useCallback(
    (event: DragEvent) => {
      event.preventDefault()
      const type = event.dataTransfer.getData('application/pipeline-node')
      if (!type) return
      const position = screenToFlowPosition({
        x: event.clientX,
        y: event.clientY,
      })
      const snapped = {
        x: Math.round(position.x / GRID_SIZE) * GRID_SIZE,
        y: Math.round(position.y / GRID_SIZE) * GRID_SIZE,
      }
      addNode(type, snapped)
    },
    [addNode, screenToFlowPosition],
  )

  const onKeyDown = useCallback(
    (event: KeyboardEvent) => {
      if (event.key === 'Delete' || event.key === 'Backspace') {
        const target = event.target as HTMLElement
        if (
          target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT'
        ) {
          return
        }
        event.preventDefault()
        deleteSelected()
      }
      if ((event.metaKey || event.ctrlKey) && event.key === 'z') {
        event.preventDefault()
        if (event.shiftKey) redo()
        else undo()
      }
    },
    [deleteSelected, redo, undo],
  )

  return (
    <div className="canvas-shell" onKeyDown={onKeyDown}>
      <ReactFlow
        nodes={nodes}
        edges={edges}
        onNodesChange={onNodesChange}
        onEdgesChange={onEdgesChange}
        onConnect={handleConnect}
        nodeTypes={nodeTypes}
        onDragOver={onDragOver}
        onDrop={onDrop}
        fitView
        snapToGrid
        snapGrid={[GRID_SIZE, GRID_SIZE]}
        deleteKeyCode={null}
        multiSelectionKeyCode="Shift"
        proOptions={{ hideAttribution: true }}
      >
        <Background
          id="dots"
          variant={BackgroundVariant.Dots}
          gap={GRID_SIZE}
          size={1.2}
          color="var(--color-canvas-dot)"
        />
        <MiniMap
          pannable
          zoomable
          nodeStrokeWidth={2}
          className="canvas-minimap"
        />
        <Controls showInteractive={false} />
      </ReactFlow>
    </div>
  )
}

export function PipelineCanvas() {
  return (
    <ReactFlowProvider>
      <CanvasInner />
    </ReactFlowProvider>
  )
}
