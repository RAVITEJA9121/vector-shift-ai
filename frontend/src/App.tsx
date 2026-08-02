import { useCallback, useEffect, useState } from 'react'

import {
  executePipeline,
  parsePipeline,
  summarizeExecuteResult,
  summarizeParseResult,
  type ExecuteResponse,
} from './api/pipelines'
import { ErrorBoundary } from './canvas/ErrorBoundary'
import { ExecutionPanel } from './canvas/ExecutionPanel'
import { NodeToolbar } from './canvas/NodeToolbar'
import { PipelineCanvas } from './canvas/PipelineCanvas'
import { ResultPanel } from './canvas/ResultPanel'
import { usePipelineStore } from './store/pipelineStore'

function App() {
  const getSerializablePipeline = usePipelineStore((s) => s.getSerializablePipeline)
  const warning = usePipelineStore((s) => s.warning)
  const clearWarning = usePipelineStore((s) => s.clearWarning)
  const setExecution = usePipelineStore((s) => s.setExecution)
  const execution = usePipelineStore((s) => s.execution)

  const [submitting, setSubmitting] = useState(false)
  const [executing, setExecuting] = useState(false)
  const [panelOpen, setPanelOpen] = useState(false)
  const [panelMessage, setPanelMessage] = useState('')
  const [panelVariant, setPanelVariant] = useState<'success' | 'error' | 'info'>(
    'info',
  )
  const [execPanelOpen, setExecPanelOpen] = useState(false)

  useEffect(() => {
    if (!warning) return
    setPanelOpen(true)
    setPanelVariant('info')
    setPanelMessage(warning)
    const t = window.setTimeout(() => clearWarning(), 4000)
    return () => window.clearTimeout(t)
  }, [warning, clearWarning])

  const onSubmit = useCallback(async () => {
    setSubmitting(true)
    setPanelOpen(true)
    setExecPanelOpen(false)
    setPanelVariant('info')
    setPanelMessage('Validating pipeline structure…')
    try {
      const payload = getSerializablePipeline()
      const result = await parsePipeline(payload)
      setPanelMessage(summarizeParseResult(result))
      setPanelVariant(result.is_dag ? 'success' : 'error')
    } catch (err) {
      setPanelVariant('error')
      setPanelMessage(
        err instanceof Error
          ? err.message
          : 'Unable to reach the validation service.',
      )
    } finally {
      setSubmitting(false)
    }
  }, [getSerializablePipeline])

  const onExecute = useCallback(async () => {
    setExecuting(true)
    setPanelOpen(true)
    setPanelVariant('info')
    setPanelMessage('Executing pipeline…')
    setExecution(null)
    try {
      const payload = getSerializablePipeline()
      const result: ExecuteResponse = await executePipeline(payload)
      setExecution(result)
      setPanelMessage(summarizeExecuteResult(result))
      setPanelVariant(result.success ? 'success' : 'error')
      setExecPanelOpen(true)
    } catch (err) {
      setPanelVariant('error')
      setPanelMessage(
        err instanceof Error
          ? err.message
          : 'Unable to reach the execution service.',
      )
      setExecPanelOpen(false)
    } finally {
      setExecuting(false)
    }
  }, [getSerializablePipeline, setExecution])

  return (
    <div className="app-shell">
      <NodeToolbar
        onSubmit={onSubmit}
        onExecute={onExecute}
        submitting={submitting}
        executing={executing}
      />
      <main className="app-main">
        <ErrorBoundary>
          <PipelineCanvas />
        </ErrorBoundary>
        <ResultPanel
          open={panelOpen}
          message={panelMessage}
          variant={panelVariant}
          onClose={() => setPanelOpen(false)}
        />
        <ExecutionPanel
          open={execPanelOpen}
          result={execution}
          onClose={() => setExecPanelOpen(false)}
        />
      </main>
    </div>
  )
}

export default App
