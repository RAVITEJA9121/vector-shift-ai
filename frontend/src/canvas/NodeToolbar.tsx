import type { DragEvent } from 'react'

import { nodeTypeList } from '../nodes/registry'
import type { NodeCategory } from '../nodes/types'
import { usePipelineStore } from '../store/pipelineStore'

const CATEGORY_ORDER: NodeCategory[] = ['io', 'ai', 'logic']

const CATEGORY_LABEL: Record<NodeCategory, string> = {
  io: 'I/O',
  ai: 'AI',
  logic: 'Logic',
}

type Props = {
  onSubmit: () => void
  onExecute: () => void
  submitting: boolean
  executing: boolean
}

export function NodeToolbar({
  onSubmit,
  onExecute,
  submitting,
  executing,
}: Props) {
  const addNode = usePipelineStore((s) => s.addNode)
  const undo = usePipelineStore((s) => s.undo)
  const redo = usePipelineStore((s) => s.redo)
  const deleteSelected = usePipelineStore((s) => s.deleteSelected)

  const onDragStart = (event: DragEvent<HTMLButtonElement>, type: string) => {
    event.dataTransfer.setData('application/pipeline-node', type)
    event.dataTransfer.effectAllowed = 'move'
  }

  return (
    <header className="toolbar">
      <div className="toolbar__brand">
        <span className="toolbar__mark">VPB</span>
        <div>
          <h1 className="toolbar__title">Visual Pipeline Builder</h1>
          <p className="toolbar__subtitle">Node-based workflow canvas</p>
        </div>
      </div>

      <div className="toolbar__groups" role="toolbar" aria-label="Node library">
        {CATEGORY_ORDER.map((category) => {
          const chips = nodeTypeList.filter((n) => n.category === category)
          return (
            <div key={category} className="toolbar__group">
              <span className="toolbar__group-label">{CATEGORY_LABEL[category]}</span>
              <div className="toolbar__chips">
                {chips.map((node) => (
                  <button
                    key={node.type}
                    type="button"
                    className={`toolbar__chip toolbar__chip--${node.category}`}
                    draggable
                    onDragStart={(e) => onDragStart(e, node.type)}
                    onClick={() =>
                      addNode(node.type, {
                        x: 120 + Math.random() * 160,
                        y: 120 + Math.random() * 160,
                      })
                    }
                    title={node.description ?? node.title}
                    aria-label={`Add ${node.title} node`}
                  >
                    <span className="toolbar__chip-icon" aria-hidden>
                      {node.icon}
                    </span>
                    {node.title}
                  </button>
                ))}
              </div>
            </div>
          )
        })}
      </div>

      <div className="toolbar__actions">
        <button type="button" className="toolbar__btn" onClick={undo}>
          Undo
        </button>
        <button type="button" className="toolbar__btn" onClick={redo}>
          Redo
        </button>
        <button type="button" className="toolbar__btn" onClick={deleteSelected}>
          Delete
        </button>
        <button
          type="button"
          className="toolbar__btn"
          onClick={onSubmit}
          disabled={submitting || executing}
        >
          {submitting ? 'Validating…' : 'Validate'}
        </button>
        <button
          type="button"
          className="toolbar__btn toolbar__btn--primary"
          onClick={onExecute}
          disabled={executing || submitting}
        >
          {executing ? 'Executing…' : 'Execute'}
        </button>
      </div>
    </header>
  )
}
