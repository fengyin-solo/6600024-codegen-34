<template>
  <div class="snapshot-compare">
    <div class="snapshot-header">
      <h3 class="text-lg font-bold text-purple-400">数据快照对比</h3>
      <el-button type="primary" size="small" @click="showCreateDialog = true">
        <el-icon><Camera /></el-icon>
        <span class="ml-1">保存快照</span>
      </el-button>
    </div>

    <div v-if="store.snapshots.length === 0" class="no-snapshots">
      <el-empty description="暂无快照，点击上方按钮保存当前数据快照" :image-size="80" />
    </div>

    <div v-else class="snapshot-content">
      <div class="snapshot-list-section">
        <div class="section-label">快照列表</div>
        <div class="snapshot-list">
          <div
            v-for="snapshot in store.snapshots"
            :key="snapshot.id"
            class="snapshot-item"
            :class="{ 'snapshot-selected': store.selectedSnapshotId === snapshot.id }"
            @click="handleSelectSnapshot(snapshot.id)"
          >
            <div class="snapshot-info">
              <div class="snapshot-name">{{ snapshot.name }}</div>
              <div class="snapshot-time">{{ formatTime(snapshot.timestamp) }}</div>
              <div class="snapshot-count">{{ snapshot.nodes.size }} 个节点</div>
            </div>
            <div class="snapshot-actions">
              <el-button
                type="danger"
                size="small"
                text
                @click.stop="handleDeleteSnapshot(snapshot.id)"
              >
                <el-icon><Delete /></el-icon>
              </el-button>
            </div>
          </div>
        </div>
      </div>

      <div v-if="compareResult" class="compare-result-section">
        <div class="compare-header">
          <div class="section-label">
            对比结果 - {{ compareResult.snapshotName }}
          </div>
          <div class="refresh-btn">
            <el-button type="primary" size="small" text @click="refreshCompare">
              <el-icon><Refresh /></el-icon>
              <span class="ml-1">刷新</span>
            </el-button>
          </div>
        </div>

        <div class="compare-stats">
          <el-tag type="info" size="small">总计: {{ compareResult.totalNodes }}</el-tag>
          <el-tag type="danger" size="small">变化: {{ compareResult.changedNodes }}</el-tag>
          <el-tag type="success" size="small">未变: {{ compareResult.unchangedNodes }}</el-tag>
          <el-tag v-if="compareResult.qualityChangedNodes > 0" type="warning" size="small">
            质量变化: {{ compareResult.qualityChangedNodes }}
          </el-tag>
        </div>

        <div class="compare-time-info">
          <span class="text-xs text-gray-500">
            快照时间: {{ formatTime(compareResult.snapshotTimestamp) }}
          </span>
          <span class="text-xs text-gray-500 ml-2">
            对比时间: {{ formatTime(compareResult.compareTimestamp) }}
          </span>
        </div>

        <div class="compare-diff-list">
          <div
            v-for="diff in compareResult.diffs"
            :key="diff.nodeId"
            class="diff-item"
            :class="{
              'diff-changed': diff.changed,
              'diff-quality': diff.qualityChanged && !diff.changed
            }"
          >
            <div class="diff-header">
              <span class="diff-node-name">{{ diff.nodeName }}</span>
              <el-tag
                v-if="diff.changed"
                type="danger"
                size="small"
                effect="dark"
              >
                已变化
              </el-tag>
              <el-tag
                v-else-if="diff.qualityChanged"
                type="warning"
                size="small"
                effect="dark"
              >
                质量变化
              </el-tag>
              <el-tag v-else type="success" size="small" effect="dark">
                未变化
              </el-tag>
            </div>

            <div class="diff-values">
              <div class="diff-value-block">
                <div class="diff-value-label">快照值</div>
                <div class="diff-value-content">
                  <span class="value-text">{{ formatValue(diff.snapshotValue) }}</span>
                  <span v-if="diff.unit" class="value-unit">{{ diff.unit }}</span>
                </div>
                <el-tag
                  :type="getQualityTagType(diff.snapshotQuality)"
                  size="small"
                  class="mt-1"
                >
                  {{ diff.snapshotQuality }}
                </el-tag>
              </div>

              <div class="diff-arrow">
                <el-icon :size="20" :class="diff.changed ? 'text-red-400' : 'text-gray-500'">
                  <ArrowRight />
                </el-icon>
              </div>

              <div class="diff-value-block">
                <div class="diff-value-label">当前值</div>
                <div class="diff-value-content">
                  <span
                    class="value-text"
                    :class="{
                      'text-red-400': diff.changed,
                      'text-green-400': !diff.changed
                    }"
                  >{{ formatValue(diff.currentValue) }}</span>
                  <span v-if="diff.unit" class="value-unit">{{ diff.unit }}</span>
                </div>
                <el-tag
                  :type="getQualityTagType(diff.currentQuality)"
                  size="small"
                  class="mt-1"
                >
                  {{ diff.currentQuality }}
                </el-tag>
              </div>
            </div>

            <div v-if="diff.diffValue !== null" class="diff-info">
              <span class="diff-label">差值:</span>
              <span
                class="diff-amount"
                :class="diff.diffValue > 0 ? 'text-red-400' : diff.diffValue < 0 ? 'text-green-400' : 'text-gray-400'"
              >
                {{ diff.diffValue > 0 ? '+' : '' }}{{ diff.diffValue }}
                {{ diff.unit || '' }}
              </span>
              <span v-if="diff.diffPercent !== null" class="diff-label ml-3">变化率:</span>
              <span
                v-if="diff.diffPercent !== null"
                class="diff-amount"
                :class="diff.diffPercent > 0 ? 'text-red-400' : diff.diffPercent < 0 ? 'text-green-400' : 'text-gray-400'"
              >
                {{ diff.diffPercent > 0 ? '+' : '' }}{{ diff.diffPercent }}%
              </span>
            </div>
          </div>
        </div>
      </div>

      <div v-else-if="store.selectedSnapshotId" class="no-compare-result">
        <el-empty description="点击快照查看对比结果" :image-size="60" />
      </div>
    </div>

    <el-dialog
      v-model="showCreateDialog"
      title="保存数据快照"
      width="420px"
      :close-on-click-modal="false"
    >
      <el-form :model="snapshotForm" label-width="80px">
        <el-form-item label="快照名称">
          <el-input
            v-model="snapshotForm.name"
            placeholder="留空则使用默认名称"
            maxlength="50"
            show-word-limit
          />
        </el-form-item>
        <el-form-item label="描述">
          <el-input
            v-model="snapshotForm.description"
            type="textarea"
            :rows="3"
            placeholder="可选，记录快照备注信息"
            maxlength="200"
            show-word-limit
          />
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="showCreateDialog = false">取消</el-button>
        <el-button type="primary" @click="handleCreateSnapshot">保存快照</el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup lang="ts">
import { ref, reactive, computed, watch, onMounted, onUnmounted } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import { Camera, Delete, Refresh, ArrowRight } from '@element-plus/icons-vue'
import { useOpcuaStore } from '../store/opcua'
import type { SnapshotCompareResult } from '../types'

const store = useOpcuaStore()
const showCreateDialog = ref(false)
const compareResult = ref<SnapshotCompareResult | null>(null)
let refreshTimer: number | null = null

const snapshotForm = reactive({
  name: '',
  description: ''
})

function formatTime(timestamp: number): string {
  return new Date(timestamp).toLocaleString('zh-CN', { hour12: false })
}

function formatValue(value: number | boolean | string): string {
  if (typeof value === 'number') {
    return value.toFixed(value % 1 === 0 ? 0 : 2)
  }
  if (typeof value === 'boolean') {
    return value ? 'True' : 'False'
  }
  return String(value)
}

function getQualityTagType(quality: string): 'success' | 'danger' | 'warning' {
  switch (quality) {
    case 'Good': return 'success'
    case 'Bad': return 'danger'
    default: return 'warning'
  }
}

function handleCreateSnapshot() {
  const snapshot = store.createSnapshot(
    snapshotForm.name.trim() || undefined,
    snapshotForm.description.trim() || undefined
  )
  ElMessage.success(`快照已保存: ${snapshot.name}`)
  showCreateDialog.value = false
  snapshotForm.name = ''
  snapshotForm.description = ''
}

function handleDeleteSnapshot(snapshotId: string) {
  ElMessageBox.confirm(
    '确定要删除此快照吗？删除后不可恢复。',
    '删除确认',
    {
      confirmButtonText: '删除',
      cancelButtonText: '取消',
      type: 'warning'
    }
  ).then(() => {
    if (store.deleteSnapshot(snapshotId)) {
      ElMessage.success('快照已删除')
      if (compareResult.value?.snapshotId === snapshotId) {
        compareResult.value = null
      }
    }
  }).catch(() => {})
}

function handleSelectSnapshot(snapshotId: string) {
  if (store.selectedSnapshotId === snapshotId) {
    store.selectSnapshot(null)
    compareResult.value = null
  } else {
    store.selectSnapshot(snapshotId)
    doCompare()
  }
}

function doCompare() {
  if (!store.selectedSnapshotId) return
  compareResult.value = store.compareWithSnapshot(store.selectedSnapshotId)
}

function refreshCompare() {
  doCompare()
}

watch(() => store.selectedSnapshotId, (newId) => {
  if (!newId) {
    compareResult.value = null
  }
})

onMounted(() => {
  refreshTimer = window.setInterval(() => {
    if (store.selectedSnapshotId) {
      doCompare()
    }
  }, 2000)
})

onUnmounted(() => {
  if (refreshTimer) {
    clearInterval(refreshTimer)
  }
})
</script>

<style scoped>
.snapshot-compare {
  height: 100%;
  display: flex;
  flex-direction: column;
  padding: 12px;
  overflow: hidden;
}

.snapshot-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 12px;
  flex-shrink: 0;
}

.no-snapshots {
  padding: 40px 0;
}

.snapshot-content {
  flex: 1;
  display: flex;
  flex-direction: column;
  gap: 12px;
  overflow: hidden;
}

.section-label {
  font-size: 13px;
  font-weight: 600;
  color: #94a3b8;
  margin-bottom: 8px;
}

.snapshot-list-section {
  flex-shrink: 0;
}

.snapshot-list {
  display: flex;
  flex-direction: column;
  gap: 6px;
  max-height: 180px;
  overflow-y: auto;
}

.snapshot-item {
  display: flex;
  align-items: center;
  justify-content: space-between;
  background: rgba(30, 41, 59, 0.8);
  border: 1px solid rgba(71, 85, 105, 0.5);
  border-radius: 6px;
  padding: 8px 10px;
  cursor: pointer;
  transition: all 0.2s;
}

.snapshot-item:hover {
  border-color: rgba(168, 85, 247, 0.5);
  background: rgba(168, 85, 247, 0.08);
}

.snapshot-selected {
  border-color: #a855f7 !important;
  background: rgba(168, 85, 247, 0.15) !important;
}

.snapshot-info {
  display: flex;
  flex-direction: column;
  gap: 2px;
}

.snapshot-name {
  font-size: 13px;
  font-weight: 500;
  color: #e2e8f0;
}

.snapshot-time {
  font-size: 11px;
  color: #64748b;
  font-family: monospace;
}

.snapshot-count {
  font-size: 11px;
  color: #475569;
}

.snapshot-actions {
  flex-shrink: 0;
}

.compare-result-section {
  flex: 1;
  display: flex;
  flex-direction: column;
  overflow: hidden;
  min-height: 0;
}

.compare-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
}

.compare-stats {
  display: flex;
  gap: 6px;
  flex-wrap: wrap;
  margin-bottom: 6px;
}

.compare-time-info {
  margin-bottom: 8px;
}

.compare-diff-list {
  flex: 1;
  overflow-y: auto;
  display: flex;
  flex-direction: column;
  gap: 8px;
  padding-right: 4px;
}

.diff-item {
  background: rgba(30, 41, 59, 0.8);
  border: 1px solid rgba(71, 85, 105, 0.5);
  border-radius: 6px;
  padding: 10px;
  border-left: 3px solid #475569;
}

.diff-changed {
  border-left-color: #ef4444;
  background: rgba(239, 68, 68, 0.06);
}

.diff-quality {
  border-left-color: #eab308;
  background: rgba(234, 179, 8, 0.06);
}

.diff-header {
  display: flex;
  align-items: center;
  gap: 8px;
  margin-bottom: 8px;
}

.diff-node-name {
  font-size: 13px;
  font-weight: 600;
  color: #e2e8f0;
}

.diff-values {
  display: flex;
  align-items: center;
  gap: 8px;
}

.diff-value-block {
  flex: 1;
  background: rgba(15, 23, 42, 0.6);
  border-radius: 4px;
  padding: 6px 8px;
}

.diff-value-label {
  font-size: 11px;
  color: #64748b;
  margin-bottom: 2px;
}

.diff-value-content {
  display: flex;
  align-items: baseline;
  gap: 4px;
}

.value-text {
  font-size: 15px;
  font-weight: bold;
  font-family: 'Courier New', monospace;
  color: #cbd5e1;
}

.value-unit {
  font-size: 11px;
  color: #64748b;
}

.diff-arrow {
  flex-shrink: 0;
  display: flex;
  align-items: center;
  justify-content: center;
}

.diff-info {
  margin-top: 8px;
  padding-top: 8px;
  border-top: 1px dashed rgba(71, 85, 105, 0.5);
  display: flex;
  align-items: center;
  font-size: 12px;
}

.diff-label {
  color: #64748b;
}

.diff-amount {
  font-family: 'Courier New', monospace;
  font-weight: 600;
  margin-left: 4px;
}

.no-compare-result {
  flex: 1;
  display: flex;
  align-items: center;
  justify-content: center;
}

:deep(.el-dialog) {
  background: #1e293b !important;
  border: 1px solid rgba(71, 85, 105, 0.5);
}

:deep(.el-dialog__title) {
  color: #e2e8f0 !important;
}

:deep(.el-dialog__header) {
  border-bottom: 1px solid rgba(71, 85, 105, 0.3);
}

:deep(.el-dialog__footer) {
  border-top: 1px solid rgba(71, 85, 105, 0.3);
}

:deep(.el-input__wrapper) {
  background: rgba(15, 23, 42, 0.8) !important;
  box-shadow: 0 0 0 1px rgba(71, 85, 105, 0.5) inset !important;
}

:deep(.el-input__inner) {
  color: #e2e8f0 !important;
}

:deep(.el-textarea__inner) {
  background: rgba(15, 23, 42, 0.8) !important;
  color: #e2e8f0 !important;
  border-color: rgba(71, 85, 105, 0.5) !important;
}
</style>
