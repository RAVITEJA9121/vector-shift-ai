import { Handle, Position, type NodeProps } from '@xyflow/react'
import { memo, useCallback, useEffect, useMemo, useRef, useState } from 'react'

import { usePipelineStore } from '../store/pipelineStore'
import {
  diffVariables,
  extractTemplateVariables,
  variablesToHandles,
} from '../utils/variables'
import { FieldRenderer } from './fields'
import { getNodeConfig } from './registry'
import type { FieldValue, HandleDef, PipelineNodeData } from './types'
import { isFieldVisible } from './types'
import { filterVisibleFields, splitPrimaryAdvanced } from './utils/visibility'

function evenlySpaced(count: number, index: number): string {
  if (count <= 1) return '50%'
  return `${((index + 1) / (count + 1)) * 100}%`
}

function BaseNodeComponent({ id, data, selected }: NodeProps) {
  const nodeData = data as PipelineNodeData
  const config = getNodeConfig(nodeData.configType)
  const updateNodeField = usePipelineStore((s) => s.updateNodeField)
  const updateNodeData = usePipelineStore((s) => s.updateNodeData)
  const setNodeDynamicInputs = usePipelineStore((s) => s.setNodeDynamicInputs)
  const duplicateNode = usePipelineStore((s) => s.duplicateNode)
  const executionResult = usePipelineStore((s) => s.execution?.results[id])
  const debounceRef = useRef<number | null>(null)
  const [advancedOpen, setAdvancedOpen] = useState(false)

  const inputs: HandleDef[] = useMemo(() => {
    if (!config) return []
    if (config.dynamicInputsFromField) {
      return nodeData.dynamicInputs ?? []
    }
    return config.inputs
  }, [config, nodeData.dynamicInputs])

  const outputs = config?.outputs ?? []

  const visibleFields = useMemo(() => {
    if (!config) return []
    return filterVisibleFields(config.fields, nodeData.values)
  }, [config, nodeData.values])

  const { primary, advanced } = useMemo(
    () => splitPrimaryAdvanced(visibleFields),
    [visibleFields],
  )

  const syncDynamicInputs = useCallback(
    (text: string) => {
      const nextVars = extractTemplateVariables(text)
      const prevVars = (nodeData.dynamicInputs ?? []).map((h) => h.id)
      const { removed } = diffVariables(prevVars, nextVars)
      const handles = variablesToHandles(nextVars)
      setNodeDynamicInputs(id, handles, removed)
    },
    [id, nodeData.dynamicInputs, setNodeDynamicInputs],
  )

  const handleResize = useCallback(
    (size: { width: number; height: number }) => {
      if (
        nodeData.width === size.width &&
        nodeData.height === size.height
      ) {
        return
      }
      updateNodeData(id, size)
    },
    [id, nodeData.height, nodeData.width, updateNodeData],
  )

  useEffect(() => {
    return () => {
      if (debounceRef.current) window.clearTimeout(debounceRef.current)
    }
  }, [])

  if (!config) {
    return (
      <div className="base-node base-node--error">
        Unknown node type: {nodeData.configType}
      </div>
    )
  }

  const hasInvalid = config.fields.some((field) => {
    if (!field.required || !isFieldVisible(field, nodeData.values)) return false
    const value = nodeData.values[field.key]
    if (typeof value === 'string') return !value.trim()
    if (typeof value === 'number') return Number.isNaN(value)
    if (Array.isArray(value)) return false
    return value === undefined || value === null
  })

  const renderField = (field: (typeof primary)[number]) => (
    <FieldRenderer
      key={field.key}
      nodeId={id}
      field={field}
      value={nodeData.values[field.key]}
      autoResize={
        config.dynamicInputsFromField === field.key && field.type === 'textarea'
      }
      onChange={(value: FieldValue) => {
        updateNodeField(id, field.key, value)
        if (
          config.dynamicInputsFromField === field.key &&
          typeof value === 'string'
        ) {
          if (debounceRef.current) window.clearTimeout(debounceRef.current)
          debounceRef.current = window.setTimeout(() => {
            syncDynamicInputs(value)
          }, 180)
        }
      }}
      onResize={handleResize}
    />
  )

  return (
    <div
      className={[
        'base-node',
        `base-node--${config.category}`,
        selected ? 'base-node--selected' : '',
        hasInvalid ? 'base-node--invalid' : '',
        config.minWidth ? 'base-node--wide' : '',
        executionResult ? `base-node--run-${executionResult.status}` : '',
      ]
        .filter(Boolean)
        .join(' ')}
      style={{
        width: nodeData.width ?? config.minWidth,
        minWidth: config.minWidth,
        minHeight: nodeData.height,
      }}
    >
      <header className="base-node__header node-drag-handle">
        <span className="base-node__icon" aria-hidden>
          {config.icon}
        </span>
        <div className="base-node__titles">
          <strong className="base-node__title">{config.title}</strong>
          <span className="base-node__badge">{config.type}</span>
        </div>
        <div className="base-node__actions">
          {executionResult ? (
            <span
              className={`base-node__run-badge base-node__run-badge--${executionResult.status}`}
              title={executionResult.error ?? executionResult.status}
            >
              {executionResult.status}
            </span>
          ) : null}
          <button
            type="button"
            className="base-node__action"
            aria-label={`Duplicate ${config.title}`}
            onClick={() => duplicateNode(id)}
          >
            Dup
          </button>
        </div>
      </header>

      {config.description ? (
        <p className="base-node__description">{config.description}</p>
      ) : null}

      <div className="base-node__body">
        {primary.map(renderField)}

        {advanced.length > 0 ? (
          <div className="base-node__advanced">
            <button
              type="button"
              className="base-node__advanced-toggle"
              aria-expanded={advancedOpen}
              onClick={() => setAdvancedOpen((open) => !open)}
            >
              {advancedOpen ? 'Hide advanced' : 'Show advanced'}
            </button>
            {advancedOpen ? advanced.map(renderField) : null}
          </div>
        ) : null}
      </div>

      {inputs.map((handle, index) => (
        <Handle
          key={`in-${handle.id}`}
          id={handle.id}
          type="target"
          position={Position.Left}
          className="base-node__handle"
          style={{ top: evenlySpaced(inputs.length, index) }}
          title={handle.help ?? handle.label}
        >
          <span className="base-node__handle-label base-node__handle-label--left">
            {handle.label}
          </span>
        </Handle>
      ))}

      {outputs.map((handle, index) => (
        <Handle
          key={`out-${handle.id}`}
          id={handle.id}
          type="source"
          position={Position.Right}
          className="base-node__handle"
          style={{ top: evenlySpaced(outputs.length, index) }}
          title={handle.help ?? handle.label}
        >
          <span className="base-node__handle-label base-node__handle-label--right">
            {handle.label}
          </span>
        </Handle>
      ))}
    </div>
  )
}

export const BaseNode = memo(BaseNodeComponent)
