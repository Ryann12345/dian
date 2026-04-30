<template>
  <div class="app-container">
    <header class="app-header">
      <div class="header-left">
        <div class="logo">
          <el-icon :size="28"><Lightning /></el-icon>
        </div>
        <div class="title">
          <h1>家庭用电调度中心</h1>
          <p class="subtitle">智能排班 · 优化用电 · 节约成本</p>
        </div>
      </div>
      <div class="header-right">
        <div class="current-time">
          <el-icon><Clock /></el-icon>
          <span>{{ currentTime }}</span>
        </div>
        <el-dropdown @command="handleCommand">
          <el-button type="primary" text>
            <el-icon><MoreFilled /></el-icon>
            更多
          </el-button>
          <template #dropdown>
            <el-dropdown-menu>
              <el-dropdown-item command="reset">
                <el-icon><RefreshLeft /></el-icon>
                重置为默认数据
              </el-dropdown-item>
              <el-dropdown-item command="clear">
                <el-icon><Delete /></el-icon>
                清除所有数据
              </el-dropdown-item>
              <el-dropdown-item command="export" divided>
                <el-icon><Download /></el-icon>
                导出配置
              </el-dropdown-item>
              <el-dropdown-item command="import">
                <el-icon><Upload /></el-icon>
                导入配置
              </el-dropdown-item>
            </el-dropdown-menu>
          </template>
        </el-dropdown>
      </div>
    </header>
    
    <main class="app-main">
      <aside class="sidebar-left">
        <DevicePanel
          v-model:devices="devices"
          :selectedDevice="selectedDevice"
          @select="handleSelectDevice"
        />
      </aside>
      
      <section class="main-content">
        <TimeTrack
          v-model:devices="devices"
          :selectedDevice="selectedDevice"
          @select="handleSelectDevice"
          :show-current-time="true"
        />
      </section>
      
      <aside class="sidebar-right">
        <CostPanel
          :devices="devices"
          :selected-device="selectedDevice"
          @select="handleSelectDevice"
          :show-savings="true"
        />
      </aside>
    </main>
    
    <footer class="app-footer">
      <div class="footer-info">
        <span>用电价格：峰时 ¥{{ electricityPrices.peak.price }}/度 | 平时 ¥{{ electricityPrices.flat.price }}/度 | 谷时 ¥{{ electricityPrices.valley.price }}/度</span>
      </div>
      <div class="footer-save-indicator">
        <el-icon v-if="!saved"><Loading /></el-icon>
        <el-icon v-else><CircleCheckFilled /></el-icon>
        <span>{{ saved ? '已保存' : '保存中...' }}</span>
      </div>
    </footer>
    
    <input 
      type="file" 
      ref="fileInput" 
      @change="handleFileImport"
      style="display: none"
      accept=".json"
    />
  </div>
</template>

<script setup>
import { ref, computed, watch, onMounted, onUnmounted, nextTick } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import { 
  Lightning, Clock, MoreFilled, RefreshLeft, Delete, Download, Upload,
  Loading, CircleCheckFilled
} from '@element-plus/icons-vue'
import DevicePanel from './components/DevicePanel.vue'
import TimeTrack from './components/TimeTrack.vue'
import CostPanel from './components/CostPanel.vue'
import { defaultDevices, electricityPrices, calculateCost } from './data/devices'
import { saveToStorage, loadFromStorage, clearStorage } from './utils/storage'

const DATA_VERSION = 2

const devices = ref([])
const selectedDevice = ref(null)
const saved = ref(true)
const currentTime = ref('')
const fileInput = ref(null)

let timeInterval = null
let saveDebounce = null

function updateCurrentTime() {
  const now = new Date()
  currentTime.value = now.toLocaleTimeString('zh-CN', {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit'
  })
}

function migrateDevice(device) {
  const migrated = { ...device }
  
  if (!migrated.frequency || migrated.frequency < 1) {
    migrated.frequency = 30
  }
  
  if (!migrated.schedule) {
    migrated.schedule = { start: 12, end: 13 }
  }
  
  if (migrated.schedule.start < 0) {
    migrated.schedule.start = 0
  }
  if (migrated.schedule.start > 24) {
    migrated.schedule.start = 12
  }
  
  if (migrated.schedule.end > 24) {
    const duration = migrated.schedule.end - migrated.schedule.start
    if (migrated.schedule.start >= 24) {
      migrated.schedule.start = 0
      migrated.schedule.end = Math.min(duration, 24)
    } else {
      migrated.schedule.end = 24
    }
  }
  if (migrated.schedule.end < 0) {
    migrated.schedule.end = migrated.schedule.start + 1
  }
  
  if (migrated.schedule.start >= migrated.schedule.end) {
    migrated.schedule.end = Math.min(migrated.schedule.start + 1, 24)
  }
  
  if (!migrated.duration || migrated.duration <= 0) {
    migrated.duration = migrated.schedule.end - migrated.schedule.start
  }
  
  if (!migrated.power || migrated.power < 100) {
    migrated.power = 1000
  }
  
  return migrated
}

function needsMigration(stored) {
  if (!stored) return true
  if (!stored.version || stored.version < DATA_VERSION) return true
  if (!stored.devices || stored.devices.length === 0) return true
  
  for (const device of stored.devices) {
    if (!device.frequency || device.frequency < 10) return true
    if (!device.schedule) return true
    if (device.schedule && device.schedule.end > 24) return true
  }
  
  return false
}

function initDevices() {
  const stored = loadFromStorage()
  
  if (stored && stored.devices && stored.devices.length > 0) {
    if (needsMigration(stored)) {
      devices.value = defaultDevices.map(d => migrateDevice({ ...d }))
      triggerSave()
    } else {
      devices.value = stored.devices.map(migrateDevice)
    }
  } else {
    devices.value = [...defaultDevices]
    triggerSave()
  }
}

function triggerSave() {
  saved.value = false
  
  if (saveDebounce) {
    clearTimeout(saveDebounce)
  }
  
  saveDebounce = setTimeout(() => {
    saveToStorage({
      version: DATA_VERSION,
      devices: devices.value.map(d => {
        const { calculatedCost, ...rest } = d
        return rest
      })
    })
    saved.value = true
  }, 500)
}

function handleSelectDevice(device) {
  selectedDevice.value = device
}

async function handleCommand(command) {
  switch (command) {
    case 'reset':
      try {
        await ElMessageBox.confirm(
          '确定要重置为默认数据吗？当前配置将丢失。',
          '提示',
          {
            confirmButtonText: '确定',
            cancelButtonText: '取消',
            type: 'warning'
          }
        )
        devices.value = [...defaultDevices]
        selectedDevice.value = null
        triggerSave()
        ElMessage.success('已重置为默认数据')
      } catch {
      }
      break
      
    case 'clear':
      try {
        await ElMessageBox.confirm(
          '确定要清除所有数据吗？此操作不可恢复。',
          '提示',
          {
            confirmButtonText: '确定',
            cancelButtonText: '取消',
            type: 'warning'
          }
        )
        devices.value = []
        selectedDevice.value = null
        clearStorage()
        saved.value = true
        ElMessage.success('已清除所有数据')
      } catch {
      }
      break
      
    case 'export':
      exportData()
      break
      
    case 'import':
      fileInput.value?.click()
      break
  }
}

function exportData() {
  const exportData = {
    version: '1.0',
    exportTime: new Date().toISOString(),
    devices: devices.value.map(d => {
      const { calculatedCost, ...rest } = d
      return rest
    })
  }
  
  const blob = new Blob([JSON.stringify(exportData, null, 2)], {
    type: 'application/json'
  })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = `用电调度配置_${new Date().toLocaleDateString('zh-CN').replace(/\//g, '-')}.json`
  document.body.appendChild(a)
  a.click()
  document.body.removeChild(a)
  URL.revokeObjectURL(url)
  ElMessage.success('配置已导出')
}

function handleFileImport(event) {
  const file = event.target.files?.[0]
  if (!file) return
  
  const reader = new FileReader()
  reader.onload = (e) => {
    try {
      const data = JSON.parse(e.target?.result)
      if (data.devices && Array.isArray(data.devices)) {
        devices.value = [...data.devices]
        selectedDevice.value = null
        triggerSave()
        ElMessage.success(`已导入 ${data.devices.length} 个设备配置`)
      } else {
        ElMessage.error('无效的配置文件格式')
      }
    } catch {
      ElMessage.error('解析配置文件失败')
    }
  }
  reader.readAsText(file)
  
  event.target.value = ''
}

watch(devices, () => {
  triggerSave()
}, { deep: true })

onMounted(() => {
  initDevices()
  updateCurrentTime()
  timeInterval = setInterval(updateCurrentTime, 1000)
})

onUnmounted(() => {
  if (timeInterval) {
    clearInterval(timeInterval)
  }
  if (saveDebounce) {
    clearTimeout(saveDebounce)
  }
})
</script>

<style scoped>
.app-container {
  width: 100%;
  height: 100vh;
  display: flex;
  flex-direction: column;
  background: linear-gradient(135deg, #0f172a 0%, #1e293b 50%, #0f172a 100%);
}

.app-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 12px 24px;
  background: rgba(15, 23, 42, 0.8);
  backdrop-filter: blur(10px);
  border-bottom: 1px solid rgba(255, 255, 255, 0.1);
  flex-shrink: 0;
}

.header-left {
  display: flex;
  align-items: center;
  gap: 16px;
}

.logo {
  width: 50px;
  height: 50px;
  background: linear-gradient(135deg, #3b82f6, #8b5cf6);
  border-radius: 12px;
  display: flex;
  align-items: center;
  justify-content: center;
  color: #fff;
  box-shadow: 0 4px 20px rgba(59, 130, 246, 0.4);
}

.title h1 {
  margin: 0;
  font-size: 20px;
  font-weight: 700;
  color: #e2e8f0;
  letter-spacing: 0.5px;
}

.title .subtitle {
  margin: 2px 0 0;
  font-size: 12px;
  color: #64748b;
}

.header-right {
  display: flex;
  align-items: center;
  gap: 16px;
}

.current-time {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 8px 16px;
  background: rgba(30, 41, 59, 0.7);
  border-radius: 8px;
  font-family: 'Monaco', 'Consolas', monospace;
  font-size: 14px;
  color: #3b82f6;
  border: 1px solid rgba(59, 130, 246, 0.2);
}

.app-main {
  flex: 1;
  display: flex;
  gap: 16px;
  padding: 16px;
  overflow: hidden;
}

.sidebar-left {
  width: 320px;
  min-width: 320px;
  background: rgba(15, 23, 42, 0.5);
  border-radius: 16px;
  border: 1px solid rgba(255, 255, 255, 0.05);
  overflow: hidden;
  display: flex;
  flex-direction: column;
}

.main-content {
  flex: 1;
  min-width: 500px;
  background: rgba(15, 23, 42, 0.5);
  border-radius: 16px;
  border: 1px solid rgba(255, 255, 255, 0.05);
  overflow: hidden;
}

.sidebar-right {
  width: 360px;
  min-width: 360px;
  background: rgba(15, 23, 42, 0.5);
  border-radius: 16px;
  border: 1px solid rgba(255, 255, 255, 0.05);
  overflow: hidden;
  display: flex;
  flex-direction: column;
}

.app-footer {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 10px 24px;
  background: rgba(15, 23, 42, 0.8);
  backdrop-filter: blur(10px);
  border-top: 1px solid rgba(255, 255, 255, 0.1);
  flex-shrink: 0;
}

.footer-info {
  font-size: 12px;
  color: #64748b;
}

.footer-save-indicator {
  display: flex;
  align-items: center;
  gap: 6px;
  font-size: 12px;
  color: #64748b;
}

.footer-save-indicator .el-icon {
  animation: spin 1s linear infinite;
}

.footer-save-indicator .el-icon + .el-icon {
  animation: none;
  color: #22c55e;
}

@keyframes spin {
  from { transform: rotate(0deg); }
  to { transform: rotate(360deg); }
}
</style>
