import { conditionalConfig } from './configs/conditional'
import { delayConfig } from './configs/delay'
import { filterConfig } from './configs/filter'
import { httpConfig } from './configs/http'
import { inputConfig } from './configs/input'
import { llmConfig } from './configs/llm'
import { mathConfig } from './configs/math'
import { outputConfig } from './configs/output'
import { textConfig } from './configs/text'
import type { FieldValue, NodeConfig, PipelineNodeData } from './types'

export const nodeRegistry: Record<string, NodeConfig> = {
  [inputConfig.type]: inputConfig,
  [outputConfig.type]: outputConfig,
  [textConfig.type]: textConfig,
  [llmConfig.type]: llmConfig,
  [mathConfig.type]: mathConfig,
  [conditionalConfig.type]: conditionalConfig,
  [httpConfig.type]: httpConfig,
  [filterConfig.type]: filterConfig,
  [delayConfig.type]: delayConfig,
}

export const nodeTypeList = Object.values(nodeRegistry)

export function getNodeConfig(type: string): NodeConfig | undefined {
  return nodeRegistry[type]
}

export function createDefaultNodeData(type: string): PipelineNodeData {
  const config = getNodeConfig(type)
  if (!config) {
    throw new Error(`Unknown node type: ${type}`)
  }
  const values: Record<string, FieldValue> = {}
  for (const field of config.fields) {
    if (field.defaultValue !== undefined) {
      values[field.key] = structuredClone(field.defaultValue) as FieldValue
    } else if (field.type === 'toggle') {
      values[field.key] = false
    } else if (field.type === 'number') {
      values[field.key] = 0
    } else if (field.type === 'keyValue') {
      values[field.key] = [{ key: '', value: '' }]
    } else {
      values[field.key] = ''
    }
  }
  return {
    configType: type,
    values,
    dynamicInputs: [],
    width: config.minWidth,
  }
}
