import type { ExecuteResponse } from '../api/pipelines'

type Props = {
  open: boolean
  result: ExecuteResponse | null
  onClose: () => void
}

function formatValue(value: unknown): string {
  if (value === undefined) return 'undefined'
  if (value === null) return 'null'
  if (typeof value === 'string') return value
  try {
    return JSON.stringify(value, null, 2)
  } catch {
    return String(value)
  }
}

export function ExecutionPanel({ open, result, onClose }: Props) {
  if (!open || !result) return null

  return (
    <aside
      className={`execution-panel ${result.success ? 'execution-panel--success' : 'execution-panel--error'}`}
      role="region"
      aria-label="Execution results"
    >
      <header className="execution-panel__header">
        <div>
          <strong className="execution-panel__title">
            {result.success ? 'Execution succeeded' : 'Execution finished with errors'}
          </strong>
          <p className="execution-panel__subtitle">
            {result.error ||
              (result.success
                ? 'Nodes ran in dependency order.'
                : 'Inspect failed nodes below.')}
          </p>
        </div>
        <button
          type="button"
          className="result-panel__close"
          onClick={onClose}
          aria-label="Close execution results"
        >
          Close
        </button>
      </header>

      {result.order.length > 0 ? (
        <p className="execution-panel__order">
          Order: {result.order.join(' → ')}
        </p>
      ) : null}

      {Object.keys(result.pipeline_outputs).length > 0 ? (
        <section className="execution-panel__section">
          <h3>Pipeline outputs</h3>
          <pre className="execution-panel__pre">
            {formatValue(result.pipeline_outputs)}
          </pre>
        </section>
      ) : null}

      <section className="execution-panel__section">
        <h3>Per-node results</h3>
        <ul className="execution-panel__list">
          {result.order.map((nodeId) => {
            const nodeResult = result.results[nodeId]
            if (!nodeResult) return null
            return (
              <li
                key={nodeId}
                className={`execution-panel__item execution-panel__item--${nodeResult.status}`}
              >
                <div className="execution-panel__item-head">
                  <code>{nodeId}</code>
                  <span className="execution-panel__badge">{nodeResult.status}</span>
                </div>
                {nodeResult.error ? (
                  <p className="execution-panel__error">{nodeResult.error}</p>
                ) : null}
                {nodeResult.status === 'ok' ? (
                  <pre className="execution-panel__pre">
                    {formatValue(nodeResult.outputs)}
                  </pre>
                ) : null}
              </li>
            )
          })}
        </ul>
      </section>
    </aside>
  )
}
