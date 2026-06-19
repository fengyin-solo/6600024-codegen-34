// OPC-UA 节点类型定义
export interface OPCUANode {
  id: string
  name: string
  nodeId: string
  type: 'Object' | 'Variable' | 'Method' | 'DataType'
  dataType?: string
  value?: any
  unit?: string
  quality?: 'Good' | 'Bad' | 'Uncertain'
  children?: OPCUANode[]
  description?: string
  browseName?: string
}

// 数据值模型
export interface DataValue {
  nodeId: string
  value: number | boolean | string
  quality: 'Good' | 'Bad' | 'Uncertain'
  timestamp: number
  sourceTimestamp?: number
  serverTimestamp?: number
}

// 报警事件
export interface AlarmEvent {
  id: string
  nodeId: string
  nodeName: string
  severity: 'Critical' | 'High' | 'Medium' | 'Low' | 'Info'
  message: string
  timestamp: number
  acknowledged: boolean
  value?: number | boolean | string
  threshold?: number
}

// 订阅配置
export interface SubscriptionConfig {
  nodeId: string
  publishingInterval: number
  samplingInterval: number
  queueSize: number
  discardOldest: boolean
  enabled: boolean
}

// 历史数据点
export interface HistoryDataPoint {
  timestamp: number
  value: number
  quality: 'Good' | 'Bad' | 'Uncertain'
}

// 节点详情
export interface NodeDetail {
  node: OPCUANode
  currentValue?: DataValue
  history?: HistoryDataPoint[]
  subscriptions?: SubscriptionConfig[]
}

// 快照节点数据
export interface SnapshotNodeData {
  nodeId: string
  nodeName: string
  value: number | boolean | string
  unit?: string
  quality: 'Good' | 'Bad' | 'Uncertain'
  dataType?: string
}

// 数据快照
export interface DataSnapshot {
  id: string
  name: string
  description?: string
  timestamp: number
  nodes: Map<string, SnapshotNodeData>
}

// 单个节点的对比差异
export interface SnapshotDiffItem {
  nodeId: string
  nodeName: string
  unit?: string
  snapshotValue: number | boolean | string
  currentValue: number | boolean | string
  snapshotQuality: 'Good' | 'Bad' | 'Uncertain'
  currentQuality: 'Good' | 'Bad' | 'Uncertain'
  diffValue: number | null
  diffPercent: number | null
  changed: boolean
  qualityChanged: boolean
}

// 对比结果
export interface SnapshotCompareResult {
  snapshotId: string
  snapshotName: string
  snapshotTimestamp: number
  compareTimestamp: number
  totalNodes: number
  changedNodes: number
  unchangedNodes: number
  qualityChangedNodes: number
  diffs: SnapshotDiffItem[]
}
