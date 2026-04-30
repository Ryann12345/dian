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
        <div class="header-actions">
          <el-tooltip content="电价方案" placement="bottom">
            <el-button type="primary" text @click="pricePlanDrawer = true">
              <el-icon><PriceTag /></el-icon>
              {{ currentPricePlan.name }}
            </el-button>
          </el-tooltip>
          
          <el-tooltip content="用电模板" placement="bottom">
            <el-button type="primary" text @click="templateDrawer = true">
              <el-icon><DocumentCopy /></el-icon>
              模板
            </el-button>
          </el-tooltip>
          
          <el-tooltip content="预算设置" placement="bottom">
            <el-button type="primary" text @click="budgetDialogVisible = true">
              <el-icon><Wallet /></el-icon>
              预算
            </el-button>
          </el-tooltip>
          
          <el-tooltip content="月度报告" placement="bottom">
            <el-button type="primary" text @click="reportDialogVisible = true">
              <el-icon><PieChart /></el-icon>
              报告
            </el-button>
          </el-tooltip>
          
          <el-dropdown @command="handleCommand">
            <el-button type="primary" text>
              <el-icon><MoreFilled /></el-icon>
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
      </div>
    </header>
    
    <div class="alerts-bar" v-if="alerts.length > 0">
      <div 
        v-for="(alert, index) in alerts" 
        :key="index"
        class="alert-item"
        :class="alert.type"
      >
        <el-icon v-if="alert.type === 'danger'"><WarningFilled /></el-icon>
        <el-icon v-else-if="alert.type === 'warning'"><Warning /></el-icon>
        <el-icon v-else><InfoFilled /></el-icon>
        <span>{{ alert.message }}</span>
        <el-button type="text" size="small" @click="dismissAlert(index)">
          <el-icon><Close /></el-icon>
        </el-button>
      </div>
    </div>
    
    <main class="app-main">
      <aside class="sidebar-left">
        <DevicePanel
          v-model:devices="devices"
          :selectedDevice="selectedDevice"
          @select="handleSelectDevice"
          :pricePlan="currentPricePlan"
          :devices-with-cost="devicesWithCost"
        />
      </aside>
      
      <section class="main-content">
        <TimeTrack
          v-model:devices="devices"
          :selectedDevice="selectedDevice"
          @select="handleSelectDevice"
          :show-current-time="true"
          :pricePlan="currentPricePlan"
        />
      </section>
      
      <aside class="sidebar-right">
        <CostPanel
          :devices="devices"
          :devices-with-cost="devicesWithCost"
          :selected-device="selectedDevice"
          @select="handleSelectDevice"
          :show-savings="true"
          :pricePlan="currentPricePlan"
          :monthly-budget="config.monthlyBudget"
        />
      </aside>
    </main>
    
    <footer class="app-footer">
      <div class="footer-info">
        <span>当前电价方案：<strong>{{ currentPricePlan.name }}</strong></span>
        <span class="separator">|</span>
        <span>峰时 ¥{{ currentPricePlan.prices.peak.price }}/度 | 平时 ¥{{ currentPricePlan.prices.flat.price }}/度 | 谷时 ¥{{ currentPricePlan.prices.valley.price }}/度</span>
      </div>
      <div class="footer-save-indicator">
        <el-icon v-if="!saved"><Loading /></el-icon>
        <el-icon v-else><CircleCheckFilled /></el-icon>
        <span>{{ saved ? '已保存' : '保存中...' }}</span>
      </div>
    </footer>
    
    <el-drawer
      v-model="pricePlanDrawer"
      title="电价方案"
      :size="400"
      direction="rtl"
    >
      <div class="price-plan-list">
        <div 
          v-for="plan in electricityPricePlans" 
          :key="plan.id"
          class="plan-card"
          :class="{ active: config.currentPricePlan === plan.id }"
          @click="selectPricePlan(plan.id)"
        >
          <div class="plan-header">
            <h4>{{ plan.name }}</h4>
            <el-tag v-if="plan.isDefault" type="primary" size="small">默认</el-tag>
            <el-tag v-if="config.currentPricePlan === plan.id" type="success" size="small">当前使用</el-tag>
          </div>
          <p class="plan-desc">{{ plan.description }}</p>
          <div class="price-details">
            <div class="price-item peak">
              <span class="label">峰时</span>
              <span class="value">¥{{ plan.prices.peak.price }}/度</span>
              <span class="time">{{ formatPriceRanges(plan.prices.peak.ranges) }}</span>
            </div>
            <div class="price-item flat">
              <span class="label">平时</span>
              <span class="value">¥{{ plan.prices.flat.price }}/度</span>
              <span class="time">{{ formatPriceRanges(plan.prices.flat.ranges) }}</span>
            </div>
            <div class="price-item valley">
              <span class="label">谷时</span>
              <span class="value">¥{{ plan.prices.valley.price }}/度</span>
              <span class="time">{{ formatPriceRanges(plan.prices.valley.ranges) }}</span>
            </div>
          </div>
        </div>
      </div>
    </el-drawer>
    
    <el-drawer
      v-model="templateDrawer"
      title="用电模板"
      :size="400"
      direction="rtl"
    >
      <div class="template-list">
        <div class="template-section">
          <h4>可用模板</h4>
          <div 
            v-for="template in usageTemplates" 
            :key="template.id"
            class="template-card"
          >
            <div class="template-header">
              <h5>{{ template.name }}</h5>
            </div>
            <p class="template-desc">{{ template.description }}</p>
            <p class="template-count">包含 {{ template.devices.length }} 个设备</p>
            <div class="template-actions">
              <el-button size="small" type="primary" @click="applyTemplate(template)">
                应用模板
              </el-button>
              <el-button size="small" @click="previewTemplate(template)">
                预览
              </el-button>
            </div>
          </div>
        </div>
      </div>
    </el-drawer>
    
    <el-dialog
      v-model="budgetDialogVisible"
      title="预算设置"
      width="500px"
    >
      <el-form :model="config" label-width="120px">
        <el-form-item label="月度预算">
          <el-input-number 
            v-model="config.monthlyBudget" 
            :min="100" 
            :max="10000"
            :step="50"
            style="width: 100%"
          />
          <span style="color: #94a3b8; font-size: 12px;">元/月</span>
        </el-form-item>
        <el-form-item label="警告阈值">
          <el-slider 
            v-model="config.warningThreshold" 
            :min="0.5" 
            :max="0.95"
            :step="0.05"
            :format-tooltip="formatThreshold"
          />
          <span style="color: #94a3b8; font-size: 12px;">当前: {{ (config.warningThreshold * 100).toFixed(0) }}% 的预算</span>
        </el-form-item>
        <el-form-item label="危险阈值">
          <el-slider 
            v-model="config.dangerThreshold" 
            :min="config.warningThreshold + 0.05" 
            :max="1.0"
            :step="0.05"
            :format-tooltip="formatThreshold"
          />
          <span style="color: #94a3b8; font-size: 12px;">当前: {{ (config.dangerThreshold * 100).toFixed(0) }}% 的预算</span>
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="budgetDialogVisible = false">取消</el-button>
        <el-button type="primary" @click="saveBudgetConfig">保存设置</el-button>
      </template>
    </el-dialog>
    
    <el-dialog
      v-model="reportDialogVisible"
      title="月度用电报告"
      width="800px"
    >
      <div class="report-content" v-if="reportData">
        <div class="report-summary">
          <div class="summary-card">
            <h5>月度总电费</h5>
            <p class="amount">¥{{ reportData.totalCost.toFixed(2) }}</p>
          </div>
          <div class="summary-card">
            <h5>总用电量</h5>
            <p class="amount">{{ reportData.totalKwh.toFixed(1) }} kWh</p>
          </div>
          <div class="summary-card">
            <h5>预算使用</h5>
            <p class="amount" :class="reportData.budgetStatus">{{ (reportData.budgetRatio * 100).toFixed(1) }}%</p>
          </div>
        </div>
        
        <div class="report-section">
          <h4>峰平谷费用分布</h4>
          <div class="cost-breakdown">
            <div class="cost-item peak">
              <span class="label">峰时</span>
              <span class="amount">¥{{ reportData.peakCost.toFixed(2) }}</span>
              <span class="percent">{{ (reportData.peakCost / reportData.totalCost * 100).toFixed(1) }}%</span>
            </div>
            <div class="cost-item flat">
              <span class="label">平时</span>
              <span class="amount">¥{{ reportData.flatCost.toFixed(2) }}</span>
              <span class="percent">{{ (reportData.flatCost / reportData.totalCost * 100).toFixed(1) }}%</span>
            </div>
            <div class="cost-item valley">
              <span class="label">谷时</span>
              <span class="amount">¥{{ reportData.valleyCost.toFixed(2) }}</span>
              <span class="percent">{{ (reportData.valleyCost / reportData.totalCost * 100).toFixed(1) }}%</span>
            </div>
          </div>
        </div>
        
        <div class="report-section">
          <h4>设备费用明细</h4>
          <el-table :data="reportData.deviceCosts" style="width: 100%">
            <el-table-column prop="name" label="设备名称" />
            <el-table-column prop="power" label="功率">
              <template #default="{ row }">{{ row.power }} W</template>
            </el-table-column>
            <el-table-column prop="frequency" label="使用频率">
              <template #default="{ row }">{{ row.frequency }} 次/月</template>
            </el-table-column>
            <el-table-column prop="cost" label="费用">
              <template #default="{ row }">¥{{ row.cost.toFixed(2) }}</template>
            </el-table-column>
            <el-table-column prop="ratio" label="占比">
              <template #default="{ row }">
                <el-progress :percentage="(row.cost / reportData.totalCost * 100).toFixed(1)" :show-text="false" :stroke-width="10" />
                <span style="margin-left: 8px;">{{ (row.cost / reportData.totalCost * 100).toFixed(1) }}%</span>
              </template>
            </el-table-column>
          </el-table>
        </div>
        
        <div class="report-section" v-if="savingsAmount > 0">
          <h4>优化建议</h4>
          <div class="optimization-suggestion">
            <div class="saving-summary">
              <span>当前方案费用</span>
              <span class="current">¥{{ reportData.totalCost.toFixed(2) }}</span>
              <el-icon><ArrowRight /></el-icon>
              <span>优化后可节省</span>
              <span class="saving">¥{{ savingsAmount.toFixed(2) }}</span>
            </div>
            <el-button type="primary" size="small" @click="applyOptimizationFromReport">
              应用优化方案
            </el-button>
          </div>
        </div>
      </div>
      <template #footer>
        <el-button @click="reportDialogVisible = false">关闭</el-button>
        <el-button type="primary" @click="exportReport">
          <el-icon><Download /></el-icon>
          导出报告
        </el-button>
      </template>
    </el-dialog>
    
    <el-dialog
      v-model="conflictDialogVisible"
      title="设备冲突提醒"
      width="600px"
    >
      <div class="conflict-list">
        <div 
          v-for="(conflict, index) in conflictDevices" 
          :key="index"
          class="conflict-item"
        >
          <div class="conflict-header">
            <el-icon><WarningFilled /></el-icon>
            <span>设备冲突：{{ conflict.device1.name }} 与 {{ conflict.device2.name }}</span>
          </div>
          <div class="conflict-details">
            <p>重叠时间：{{ formatTimeRange(conflict.overlap) }} ({{ conflict.overlap.duration.toFixed(1) }} 小时)</p>
            <p>总功率：{{ conflict.totalPower }} W</p>
            <p class="suggestion">建议：调整其中一个设备的运行时间</p>
          </div>
        </div>
      </div>
      <template #footer>
        <el-button @click="conflictDialogVisible = false">知道了</el-button>
      </template>
    </el-dialog>
    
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
  Loading, CircleCheckFilled, PriceTag, DocumentCopy, Wallet, PieChart,
  WarningFilled, Warning, InfoFilled, Close, ArrowRight
} from '@element-plus/icons-vue'
import DevicePanel from './components/DevicePanel.vue'
import TimeTrack from './components/TimeTrack.vue'
import CostPanel from './components/CostPanel.vue'
import { defaultDevices, electricityPrices, calculateCost, findOptimalSchedule } from './data/devices'
import { 
  electricityPricePlans, 
  usageTemplates, 
  defaultConfig,
  getPricePlanById,
  calculateConflictDevices,
  checkBudgetStatus
} from './data/config'
import { saveToStorage, loadFromStorage, clearStorage } from './utils/storage'

const DATA_VERSION = 3

const devices = ref([])
const selectedDevice = ref(null)
const saved = ref(true)
const currentTime = ref('')
const fileInput = ref(null)

const pricePlanDrawer = ref(false)
const templateDrawer = ref(false)
const budgetDialogVisible = ref(false)
const reportDialogVisible = ref(false)
const conflictDialogVisible = ref(false)

const config = ref({ ...defaultConfig })
const alerts = ref([])
const conflictDevices = ref([])

let timeInterval = null
let saveDebounce = null

const currentPricePlan = computed(() => {
  return getPricePlanById(config.value.currentPricePlan)
})

const currentPrices = computed(() => {
  return currentPricePlan.value?.prices || electricityPrices
})

const devicesWithCost = computed(() => {
  if (!devices.value || devices.value.length === 0) {
    return []
  }
  
  return devices.value.map(device => {
    const cost = calculateCost(device, null, currentPrices.value)
    const optimalSchedule = findOptimalSchedule(device, currentPrices.value)
    
    return {
      ...device,
      calculatedCost: cost,
      optimalSchedule
    }
  })
})

const totalCost = computed(() => {
  let total = 0
  for (const device of devicesWithCost.value) {
    total += device.calculatedCost?.totalCost || 0
  }
  return total
})

const totalKwh = computed(() => {
  let total = 0
  for (const device of devicesWithCost.value) {
    total += device.calculatedCost?.totalKwh || 0
  }
  return total
})

const savingsAmount = computed(() => {
  let currentTotal = 0
  let optimalTotal = 0
  
  for (const device of devicesWithCost.value) {
    currentTotal += device.calculatedCost?.totalCost || 0
    
    if (device.optimalSchedule) {
      optimalTotal += device.optimalSchedule.cost?.totalCost || device.calculatedCost?.totalCost || 0
    } else {
      optimalTotal += device.calculatedCost?.totalCost || 0
    }
  }
  
  return Math.max(0, currentTotal - optimalTotal)
})

const reportData = computed(() => {
  let peakCost = 0
  let flatCost = 0
  let valleyCost = 0
  const deviceCosts = []
  
  for (const device of devices.value) {
    const cost = calculateCost(device, null, currentPrices.value)
    peakCost += cost.breakdown.peak.cost
    flatCost += cost.breakdown.flat.cost
    valleyCost += cost.breakdown.valley.cost
    
    deviceCosts.push({
      id: device.id,
      name: device.name,
      power: device.power,
      frequency: device.frequency,
      cost: cost.totalCost
    })
  }
  
  const total = peakCost + flatCost + valleyCost
  const budgetRatio = config.value.monthlyBudget > 0 ? total / config.value.monthlyBudget : 0
  const budgetStatus = checkBudgetStatus(total, config.value.monthlyBudget)
  
  return {
    totalCost: total,
    totalKwh: totalKwh.value,
    peakCost,
    flatCost,
    valleyCost,
    deviceCosts,
    budgetRatio,
    budgetStatus: budgetStatus.status
  }
})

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
  
  if (!migrated.frequency || migrated.frequency < 10) {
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
  
  if (stored && stored.devices && stored.devices.length > 0 && !needsMigration(stored)) {
    devices.value = stored.devices.map(migrateDevice)
    if (stored.config) {
      config.value = { ...config.value, ...stored.config }
    }
  } else {
    clearStorage()
    devices.value = defaultDevices.map(d => migrateDevice({ ...d }))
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
      }),
      config: config.value
    })
    saved.value = true
  }, 500)
}

function handleSelectDevice(device) {
  selectedDevice.value = device
}

function checkConflicts() {
  const conflicts = calculateConflictDevices(devices.value)
  conflictDevices.value = conflicts
  
  const existingConflictAlerts = alerts.value.filter(a => a.type === 'conflict')
  if (conflicts.length > 0 && existingConflictAlerts.length === 0) {
    alerts.value.push({
      type: 'conflict',
      message: `检测到 ${conflicts.length} 个设备时间冲突`,
      action: () => { conflictDialogVisible.value = true }
    })
  }
}

function checkBudget() {
  const status = checkBudgetStatus(totalCost.value, config.value.monthlyBudget)
  
  if (status.status === 'danger') {
    const existing = alerts.value.find(a => a.type === 'danger')
    if (!existing) {
      alerts.value.push({
        type: 'danger',
        message: `警告：月度电费已达到预算的 ${(status.ratio * 100).toFixed(0)}%！`
      })
    }
  } else if (status.status === 'warning') {
    const existing = alerts.value.find(a => a.type === 'warning')
    if (!existing) {
      alerts.value.push({
        type: 'warning',
        message: `提醒：月度电费已达到预算的 ${(status.ratio * 100).toFixed(0)}%`
      })
    }
  }
}

function dismissAlert(index) {
  alerts.value.splice(index, 1)
}

function formatPriceRanges(ranges) {
  return ranges.map(r => `${String(r[0]).padStart(2, '0')}:00-${String(r[1]).padStart(2, '0')}:00`).join(', ')
}

function formatThreshold(value) {
  return `${(value * 100).toFixed(0)}%`
}

function formatTimeRange(schedule) {
  const formatTime = (hour) => {
    const h = Math.floor(hour % 24)
    const m = Math.round((hour % 1) * 60)
    return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`
  }
  return `${formatTime(schedule.start)} - ${formatTime(schedule.end)}`
}

function selectPricePlan(planId) {
  config.value.currentPricePlan = planId
  pricePlanDrawer.value = false
  triggerSave()
}

function applyTemplate(template) {
  ElMessageBox.confirm(
    `确定要应用"${template.name}"模板吗？当前设备配置将被替换。`,
    '提示',
    {
      confirmButtonText: '确定',
      cancelButtonText: '取消',
      type: 'warning'
    }
  ).then(() => {
    devices.value = template.devices.map(d => migrateDevice({ ...d }))
    templateDrawer.value = false
    triggerSave()
    ElMessage.success('模板已应用')
  }).catch(() => {})
}

function previewTemplate(template) {
  ElMessage.info(`模板预览：${template.name} 包含 ${template.devices.length} 个设备`)
}

function saveBudgetConfig() {
  triggerSave()
  budgetDialogVisible.value = false
  ElMessage.success('预算设置已保存')
}

function applyOptimizationFromReport() {
  const newDevices = devices.value.map(device => {
    const optimal = findOptimalSchedule(device)
    if (optimal) {
      return {
        ...device,
        schedule: { start: optimal.start, end: optimal.end },
        duration: optimal.end - optimal.start
      }
    }
    return device
  })
  devices.value = newDevices
  triggerSave()
  reportDialogVisible.value = false
  ElMessage.success('优化方案已应用')
}

function exportReport() {
  const reportContent = generateReportContent()
  const blob = new Blob([reportContent], { type: 'text/html;charset=utf-8' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = `月度用电报告_${new Date().toLocaleDateString('zh-CN').replace(/\//g, '-')}.html`
  document.body.appendChild(a)
  a.click()
  document.body.removeChild(a)
  URL.revokeObjectURL(url)
  ElMessage.success('报告已导出')
}

function generateReportContent() {
  const data = reportData.value
  return `
<!DOCTYPE html>
<html>
<head>
  <meta charset="UTF-8">
  <title>月度用电报告</title>
  <style>
    body { font-family: Arial, sans-serif; padding: 40px; max-width: 800px; margin: 0 auto; }
    h1 { color: #333; border-bottom: 2px solid #3b82f6; padding-bottom: 10px; }
    .summary { display: flex; gap: 20px; margin: 20px 0; }
    .summary-card { flex: 1; padding: 20px; background: #f0f9ff; border-radius: 8px; text-align: center; }
    .summary-card .value { font-size: 28px; font-weight: bold; color: #3b82f6; }
    .section { margin: 30px 0; }
    .section h3 { color: #333; }
    table { width: 100%; border-collapse: collapse; margin-top: 10px; }
    th, td { padding: 12px; text-align: left; border-bottom: 1px solid #ddd; }
    th { background: #f0f9ff; }
    .cost-breakdown { display: flex; gap: 20px; margin-top: 10px; }
    .cost-item { flex: 1; padding: 15px; border-radius: 8px; text-align: center; }
    .cost-item.peak { background: #fef2f2; }
    .cost-item.flat { background: #fffbeb; }
    .cost-item.valley { background: #f0fdf4; }
    .footer { margin-top: 40px; padding-top: 20px; border-top: 1px solid #ddd; color: #666; font-size: 12px; }
  </style>
</head>
<body>
  <h1>家庭用电调度中心 - 月度报告</h1>
  <p>生成时间：${new Date().toLocaleString('zh-CN')}</p>
  
  <div class="summary">
    <div class="summary-card">
      <div>月度总电费</div>
      <div class="value">¥${data.totalCost.toFixed(2)}</div>
    </div>
    <div class="summary-card">
      <div>总用电量</div>
      <div class="value">${data.totalKwh.toFixed(1)} kWh</div>
    </div>
    <div class="summary-card">
      <div>预算使用</div>
      <div class="value">${(data.budgetRatio * 100).toFixed(1)}%</div>
    </div>
  </div>
  
  <div class="section">
    <h3>峰平谷费用分布</h3>
    <div class="cost-breakdown">
      <div class="cost-item peak">
        <div>峰时</div>
        <div style="font-size: 20px; font-weight: bold;">¥${data.peakCost.toFixed(2)}</div>
        <div style="color: #666;">${(data.peakCost / data.totalCost * 100).toFixed(1)}%</div>
      </div>
      <div class="cost-item flat">
        <div>平时</div>
        <div style="font-size: 20px; font-weight: bold;">¥${data.flatCost.toFixed(2)}</div>
        <div style="color: #666;">${(data.flatCost / data.totalCost * 100).toFixed(1)}%</div>
      </div>
      <div class="cost-item valley">
        <div>谷时</div>
        <div style="font-size: 20px; font-weight: bold;">¥${data.valleyCost.toFixed(2)}</div>
        <div style="color: #666;">${(data.valleyCost / data.totalCost * 100).toFixed(1)}%</div>
      </div>
    </div>
  </div>
  
  <div class="section">
    <h3>设备费用明细</h3>
    <table>
      <thead>
        <tr>
          <th>设备名称</th>
          <th>功率</th>
          <th>使用频率</th>
          <th>费用</th>
        </tr>
      </thead>
      <tbody>
        ${data.deviceCosts.map(d => `
        <tr>
          <td>${d.name}</td>
          <td>${d.power} W</td>
          <td>${d.frequency} 次/月</td>
          <td>¥${d.cost.toFixed(2)}</td>
        </tr>
        `).join('')}
      </tbody>
    </table>
  </div>
  
  <div class="footer">
    <p>家庭用电调度中心 - 智能排班，优化用电，节约成本</p>
    <p>当前电价方案：${currentPricePlan.value.name}</p>
  </div>
</body>
</html>
  `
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
        config.value = { ...defaultConfig }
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
    version: DATA_VERSION,
    exportTime: new Date().toISOString(),
    devices: devices.value.map(d => {
      const { calculatedCost, ...rest } = d
      return rest
    }),
    config: config.value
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
        if (data.config) {
          config.value = { ...config.value, ...data.config }
        }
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
  checkConflicts()
  checkBudget()
}, { deep: true })

watch(config, () => {
  triggerSave()
  checkBudget()
}, { deep: true })

onMounted(() => {
  initDevices()
  updateCurrentTime()
  timeInterval = setInterval(updateCurrentTime, 1000)
  
  nextTick(() => {
    checkConflicts()
    checkBudget()
  })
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
  gap: 12px;
}

.header-actions {
  display: flex;
  gap: 8px;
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

.alerts-bar {
  display: flex;
  flex-direction: column;
  gap: 4px;
  padding: 8px 24px;
  background: rgba(15, 23, 42, 0.9);
  border-bottom: 1px solid rgba(255, 255, 255, 0.05);
  flex-shrink: 0;
}

.alert-item {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 8px 12px;
  border-radius: 6px;
  font-size: 13px;
}

.alert-item.danger {
  background: rgba(239, 68, 68, 0.15);
  color: #fecaca;
}

.alert-item.warning {
  background: rgba(234, 179, 8, 0.15);
  color: #fde68a;
}

.alert-item.info {
  background: rgba(59, 130, 246, 0.15);
  color: #bfdbfe;
}

.alert-item .el-button {
  margin-left: auto;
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

.footer-info strong {
  color: #94a3b8;
}

.footer-info .separator {
  margin: 0 12px;
  color: #475569;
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

.price-plan-list {
  display: flex;
  flex-direction: column;
  gap: 16px;
}

.plan-card {
  padding: 16px;
  border: 1px solid #e2e8f0;
  border-radius: 12px;
  cursor: pointer;
  transition: all 0.3s;
}

.plan-card:hover {
  border-color: #3b82f6;
  box-shadow: 0 4px 12px rgba(59, 130, 246, 0.1);
}

.plan-card.active {
  border-color: #3b82f6;
  background: rgba(59, 130, 246, 0.05);
}

.plan-header {
  display: flex;
  align-items: center;
  gap: 8px;
  margin-bottom: 8px;
}

.plan-header h4 {
  margin: 0;
  font-size: 16px;
  font-weight: 600;
}

.plan-desc {
  color: #64748b;
  font-size: 13px;
  margin-bottom: 12px;
}

.price-details {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.price-item {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 8px 12px;
  border-radius: 6px;
  font-size: 13px;
}

.price-item.peak { background: #fef2f2; }
.price-item.flat { background: #fffbeb; }
.price-item.valley { background: #f0fdf4; }

.price-item .label {
  font-weight: 600;
  min-width: 40px;
}

.price-item .value {
  font-weight: 600;
  color: #1e293b;
}

.price-item .time {
  margin-left: auto;
  color: #64748b;
  font-size: 12px;
}

.template-list {
  display: flex;
  flex-direction: column;
  gap: 16px;
}

.template-section h4 {
  margin: 0 0 12px 0;
  font-size: 14px;
  font-weight: 600;
  color: #334155;
}

.template-card {
  padding: 16px;
  border: 1px solid #e2e8f0;
  border-radius: 12px;
}

.template-header h5 {
  margin: 0;
  font-size: 15px;
  font-weight: 600;
}

.template-desc {
  color: #64748b;
  font-size: 13px;
  margin: 8px 0;
}

.template-count {
  color: #94a3b8;
  font-size: 12px;
  margin-bottom: 12px;
}

.template-actions {
  display: flex;
  gap: 8px;
}

.report-content {
  max-height: 600px;
  overflow-y: auto;
}

.report-summary {
  display: flex;
  gap: 16px;
  margin-bottom: 24px;
}

.summary-card {
  flex: 1;
  padding: 20px;
  background: #f8fafc;
  border-radius: 12px;
  text-align: center;
}

.summary-card h5 {
  margin: 0 0 8px 0;
  font-size: 13px;
  color: #64748b;
  font-weight: normal;
}

.summary-card .amount {
  font-size: 28px;
  font-weight: 700;
  color: #1e293b;
}

.summary-card .amount.danger { color: #ef4444; }
.summary-card .amount.warning { color: #eab308; }
.summary-card .amount.success { color: #22c55e; }

.report-section {
  margin-bottom: 24px;
}

.report-section h4 {
  margin: 0 0 12px 0;
  font-size: 15px;
  font-weight: 600;
  color: #334155;
}

.cost-breakdown {
  display: flex;
  gap: 16px;
}

.cost-item {
  flex: 1;
  padding: 16px;
  border-radius: 8px;
  text-align: center;
}

.cost-item.peak { background: #fef2f2; }
.cost-item.flat { background: #fffbeb; }
.cost-item.valley { background: #f0fdf4; }

.cost-item .label {
  display: block;
  font-size: 12px;
  color: #64748b;
  margin-bottom: 4px;
}

.cost-item .amount {
  font-size: 18px;
  font-weight: 700;
  color: #1e293b;
}

.cost-item .percent {
  display: block;
  font-size: 12px;
  color: #94a3b8;
  margin-top: 4px;
}

.optimization-suggestion {
  padding: 16px;
  background: #f0f9ff;
  border-radius: 8px;
  border: 1px solid #bae6fd;
}

.saving-summary {
  display: flex;
  align-items: center;
  gap: 12px;
  margin-bottom: 12px;
}

.saving-summary .current {
  font-weight: 600;
  color: #ef4444;
}

.saving-summary .saving {
  font-weight: 600;
  color: #22c55e;
  font-size: 18px;
}

.conflict-list {
  display: flex;
  flex-direction: column;
  gap: 16px;
}

.conflict-item {
  padding: 16px;
  background: #fef2f2;
  border-radius: 8px;
  border: 1px solid #fecaca;
}

.conflict-header {
  display: flex;
  align-items: center;
  gap: 8px;
  margin-bottom: 12px;
  font-weight: 600;
  color: #991b1b;
}

.conflict-details {
  padding-left: 28px;
  color: #7f1d1d;
  font-size: 14px;
}

.conflict-details p {
  margin: 4px 0;
}

.conflict-details .suggestion {
  color: #b45309;
  font-style: italic;
}

@keyframes spin {
  from { transform: rotate(0deg); }
  to { transform: rotate(360deg); }
}
</style>
