<template>
  <div class="cost-panel">
    <div class="panel-header">
      <h3><el-icon><DataAnalysis /></el-icon> 费用统计</h3>
      <el-tooltip content="实时刷新" placement="top">
        <div class="refresh-indicator" :class="{ 'refreshing': isRefreshing }">
          <el-icon><RefreshRight /></el-icon>
        </div>
      </el-tooltip>
    </div>
    
    <div class="cost-summary">
      <div class="stat-card peak">
        <div class="card-icon" style="background: rgba(239, 68, 68, 0.2); color: #ef4444;">
          <el-icon><TrendCharts /></el-icon>
        </div>
        <div class="card-info">
          <span class="label">峰时费用</span>
          <span class="value">¥{{ totalCost.peak.toFixed(2) }}</span>
        </div>
      </div>
      
      <div class="stat-card flat">
        <div class="card-icon" style="background: rgba(234, 179, 8, 0.2); color: #eab308;">
          <el-icon><TrendCharts /></el-icon>
        </div>
        <div class="card-info">
          <span class="label">平时费用</span>
          <span class="value">¥{{ totalCost.flat.toFixed(2) }}</span>
        </div>
      </div>
      
      <div class="stat-card valley">
        <div class="card-icon" style="background: rgba(34, 197, 94, 0.2); color: #22c55e;">
          <el-icon><TrendCharts /></el-icon>
        </div>
        <div class="card-info">
          <span class="label">谷时费用</span>
          <span class="value">¥{{ totalCost.valley.toFixed(2) }}</span>
        </div>
      </div>
    </div>
    
    <div class="monthly-bill">
      <div class="bill-header">
        <h4>月账单预估</h4>
        <div class="budget-info" v-if="monthlyBudget > 0">
          <span class="budget-label">预算: ¥{{ monthlyBudget }}</span>
          <el-progress 
            :percentage="budgetPercent" 
            :color="budgetColor"
            :stroke-width="10"
            style="width: 100px;"
          />
        </div>
      </div>
      <div class="bill-value">
        <span class="currency">¥</span>
        <span class="amount">{{ totalCost.total.toFixed(2) }}</span>
      </div>
      <div class="bill-details">
        <div class="detail-item">
          <span class="detail-label">用电量</span>
          <span class="detail-value">{{ totalKwh.toFixed(1) }} kWh</span>
        </div>
        <div class="detail-item">
          <span class="detail-label">峰占比</span>
          <span class="detail-value" :style="{ color: getPeakRatioColor() }">{{ peakRatio.toFixed(1) }}%</span>
        </div>
      </div>
    </div>
    
    <div class="alerts-section" v-if="alerts.length > 0">
      <h4><el-icon><WarningFilled /></el-icon> 告警提醒</h4>
      <div class="alert-list">
        <div 
          v-for="(alert, index) in alerts" 
          :key="index"
          class="alert-card"
          :class="{ 'success-alert': alert.type === 'success' }"
        >
          <div class="alert-icon" :style="{ color: alert.type === 'success' ? '#22c55e' : '#ef4444' }">
            <el-icon v-if="alert.type === 'warning'"><Warning /></el-icon>
            <el-icon v-else><CircleCheckFilled /></el-icon>
          </div>
          <div class="alert-content">
            <div class="alert-title">{{ alert.title }}</div>
            <div class="alert-desc">{{ alert.description }}</div>
          </div>
        </div>
      </div>
    </div>
    
    <div class="device-share">
      <h4><el-icon><PieChart /></el-icon> 设备占比</h4>
      <div class="share-content">
        <div class="chart-container" ref="pieChartRef">
          <Doughnut 
            :data="pieChartData" 
            :options="pieChartOptions"
            v-if="hasDevices"
          />
          <el-empty v-else description="暂无设备数据" :image-size="60" />
        </div>
        <div class="share-list">
          <div 
            v-for="(device, index) in devicesWithCost" 
            :key="device.id"
            class="share-item"
            :class="{ 'selected': selectedDevice?.id === device.id }"
            @click="selectDevice(device)"
          >
            <span class="color-dot" :style="{ backgroundColor: device.color }"></span>
            <span class="device-name">{{ device.name }}</span>
            <span class="device-cost">¥{{ device.calculatedCost?.totalCost?.toFixed(2) || '0.00' }}</span>
          </div>
        </div>
      </div>
    </div>
    
    <div class="savings-section" v-if="showSavings">
      <h4><el-icon><Coin /></el-icon> 省钱方案</h4>
      
      <div class="savings-summary">
        <div class="saving-item">
          <span class="saving-label">当前方案</span>
          <span class="saving-value current">¥{{ totalCost.total.toFixed(2) }}</span>
        </div>
        <div class="saving-arrow">
          <el-icon><Switch /></el-icon>
        </div>
        <div class="saving-item">
          <span class="saving-label">优化后</span>
          <span class="saving-value optimized">¥{{ optimizedCost.toFixed(2) }}</span>
        </div>
      </div>
      
      <div class="savings-amount" v-if="savingsAmount > 0">
        <el-icon><Promotion /></el-icon>
        <span>可节省 <strong>¥{{ savingsAmount.toFixed(2) }}</strong> ({{ savingsPercent.toFixed(1) }}%)</span>
      </div>
      
      <div class="savings-chart" ref="barChartRef" v-if="hasDevices">
        <Bar :data="barChartData" :options="barChartOptions" />
      </div>
      
      <div class="savings-actions">
        <el-button type="primary" @click="applyOptimizedSchedule" :loading="applying">
          <el-icon><Check /></el-icon>
          一键应用优化方案
        </el-button>
        <el-button @click="showComparison = !showComparison">
          <el-icon><View /></el-icon>
          {{ showComparison ? '隐藏详情' : '查看详情' }}
        </el-button>
      </div>
      
      <div class="comparison-details" v-if="showComparison">
        <div class="detail-header">
          <span>设备</span>
          <span>当前时段</span>
          <span>优化时段</span>
          <span>节省</span>
        </div>
        <div 
          v-for="device in devicesWithOptimization" 
          :key="device.id"
          class="comparison-row"
        >
          <div class="device-col">
            <span class="color-dot" :style="{ backgroundColor: device.color }"></span>
            <span>{{ device.name }}</span>
          </div>
          <div class="time-col current">
            {{ formatTimeRange(device.schedule) }}
          </div>
          <div class="time-col optimized">
            {{ formatTimeRange(device.optimalSchedule) }}
          </div>
          <div class="saving-col" :class="{ 'positive': device.savings > 0 }">
            <span v-if="device.savings > 0">-¥{{ device.savings.toFixed(2) }}</span>
            <span v-else class="no-save">-</span>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, computed, watch, onMounted, onUnmounted, nextTick } from 'vue'
import { ElMessage } from 'element-plus'
import {
  DataAnalysis, RefreshRight, TrendCharts, ArrowUp, ArrowDown,
  WarningFilled, Warning, CircleCheckFilled, PieChart,
  Coin, Switch, Promotion, Check, View
} from '@element-plus/icons-vue'
import { Doughnut, Bar } from 'vue-chartjs'
import {
  Chart as ChartJS,
  ArcElement,
  Tooltip,
  Legend,
  CategoryScale,
  LinearScale,
  BarElement,
  Title
} from 'chart.js'
import { 
  calculateCost, 
  findOptimalSchedule,
  electricityPrices
} from '../data/devices'

ChartJS.register(
  ArcElement,
  Tooltip,
  Legend,
  CategoryScale,
  LinearScale,
  BarElement,
  Title
)

const props = defineProps({
  devices: {
    type: Array,
    default: () => []
  },
  selectedDevice: {
    type: Object,
    default: null
  },
  showSavings: {
    type: Boolean,
    default: true
  },
  pricePlan: {
    type: Object,
    default: null
  },
  monthlyBudget: {
    type: Number,
    default: 0
  }
})

const emit = defineEmits(['update:devices', 'update:selectedDevice', 'select'])

const isRefreshing = ref(false)
const applying = ref(false)
const showComparison = ref(false)
const pieChartRef = ref(null)
const barChartRef = ref(null)

const currentPrices = computed(() => {
  if (props.pricePlan && props.pricePlan.prices) {
    return props.pricePlan.prices
  }
  return electricityPrices
})

const hasDevices = computed(() => props.devices.length > 0)

const devicesWithCost = computed(() => {
  if (!props.devices || props.devices.length === 0) {
    return []
  }
  
  return props.devices.map(device => {
    const cost = calculateCost(device, null, currentPrices.value)
    return {
      ...device,
      calculatedCost: cost
    }
  })
})

const totalCost = computed(() => {
  let peak = 0
  let flat = 0
  let valley = 0
  let total = 0
  
  for (const device of devicesWithCost.value) {
    if (device.calculatedCost) {
      peak += device.calculatedCost.breakdown?.peak?.cost || 0
      flat += device.calculatedCost.breakdown?.flat?.cost || 0
      valley += device.calculatedCost.breakdown?.valley?.cost || 0
      total += device.calculatedCost.totalCost || 0
    }
  }
  
  return { peak, flat, valley, total }
})

const totalKwh = computed(() => {
  return devicesWithCost.value.reduce((sum, d) => {
    return sum + (d.calculatedCost?.totalKwh || 0)
  }, 0)
})

const peakRatio = computed(() => {
  if (totalCost.value.total === 0) return 0
  return (totalCost.value.peak / totalCost.value.total) * 100
})

const budgetPercent = computed(() => {
  if (props.monthlyBudget <= 0) return 0
  return Math.min(100, (totalCost.value.total / props.monthlyBudget) * 100)
})

const budgetColor = computed(() => {
  const ratio = budgetPercent.value
  if (ratio >= 95) return '#ef4444'
  if (ratio >= 80) return '#eab308'
  return '#22c55e'
})

const devicesWithOptimization = computed(() => {
  if (!props.devices || props.devices.length === 0) {
    return []
  }
  
  return props.devices.map(device => {
    const currentCost = calculateCost(device, null, currentPrices.value)
    const optimalSchedule = findOptimalSchedule(device, currentPrices.value)
    const optimalCost = optimalSchedule?.cost || currentCost
    const savings = currentCost.totalCost - optimalCost.totalCost
    
    return {
      ...device,
      currentCost,
      optimalSchedule,
      optimalCost,
      savings: Math.max(0, savings)
    }
  })
})

const optimizedCost = computed(() => {
  return devicesWithOptimization.value.reduce((sum, d) => {
    return sum + (d.optimalCost?.totalCost || 0)
  }, 0)
})

const savingsAmount = computed(() => {
  return Math.max(0, totalCost.value.total - optimizedCost.value)
})

const savingsPercent = computed(() => {
  if (totalCost.value.total === 0) return 0
  return (savingsAmount.value / totalCost.value.total) * 100
})

const alerts = computed(() => {
  const alertList = []
  
  if (props.monthlyBudget > 0) {
    const budgetRatio = totalCost.value.total / props.monthlyBudget
    if (budgetRatio >= 0.95) {
      alertList.push({
        type: 'warning',
        title: '紧急：已接近或超过预算',
        description: `当前费用 ¥${totalCost.value.total.toFixed(2)}，已达到预算的 ${(budgetRatio * 100).toFixed(1)}%`
      })
    } else if (budgetRatio >= 0.8) {
      alertList.push({
        type: 'warning',
        title: '提醒：已接近预算警告线',
        description: `当前费用 ¥${totalCost.value.total.toFixed(2)}，已达到预算的 ${(budgetRatio * 100).toFixed(1)}%`
      })
    }
  }
  
  if (peakRatio.value > 50) {
    alertList.push({
      type: 'warning',
      title: '高峰时段超支警告',
      description: `峰时费用占比 ${peakRatio.value.toFixed(1)}%，建议将设备移至谷时`
    })
  }
  
  if (peakRatio.value > 30 && peakRatio.value <= 50) {
    alertList.push({
      type: 'warning',
      title: '峰占比偏高',
      description: `当前峰占比 ${peakRatio.value.toFixed(1)}%，建议优化到 30% 以下`
    })
  }
  
  if (totalCost.value.peak > 100) {
    alertList.push({
      type: 'warning',
      title: '高峰费用过高',
      description: `峰时费用 ¥${totalCost.value.peak.toFixed(2)}，超过预警阈值`
    })
  }
  
  if (peakRatio.value <= 30 && savingsAmount.value === 0 && totalCost.value.total > 0) {
    alertList.push({
      type: 'success',
      title: '用电方案优秀',
      description: '当前用电方案已达到最优状态，费用结构合理'
    })
  }
  
  return alertList
})

const pieChartData = computed(() => {
  const labels = devicesWithCost.value.map(d => d.name)
  const data = devicesWithCost.value.map(d => d.calculatedCost?.totalCost || 0)
  const colors = devicesWithCost.value.map(d => d.color + 'cc')
  const borders = devicesWithCost.value.map(d => d.color)
  
  return {
    labels,
    datasets: [{
      data,
      backgroundColor: colors,
      borderColor: borders,
      borderWidth: 2,
      hoverOffset: 10
    }]
  }
})

const pieChartOptions = {
  responsive: true,
  maintainAspectRatio: false,
  plugins: {
    legend: {
      display: false
    },
    tooltip: {
      backgroundColor: 'rgba(15, 23, 42, 0.9)',
      titleColor: '#e2e8f0',
      bodyColor: '#94a3b8',
      borderColor: 'rgba(255, 255, 255, 0.1)',
      borderWidth: 1,
      padding: 12,
      callbacks: {
        label: (context) => {
          const value = context.parsed
          const total = context.dataset.data.reduce((a, b) => a + b, 0)
          const percent = total > 0 ? ((value / total) * 100).toFixed(1) : 0
          return ` ¥${value.toFixed(2)} (${percent}%)`
        }
      }
    }
  }
}

const barChartData = computed(() => {
  const labels = devicesWithOptimization.value.map(d => d.name)
  const currentData = devicesWithOptimization.value.map(d => d.currentCost?.totalCost || 0)
  const optimizedData = devicesWithOptimization.value.map(d => d.optimalCost?.totalCost || 0)
  
  return {
    labels,
    datasets: [
      {
        label: '当前方案',
        data: currentData,
        backgroundColor: 'rgba(59, 130, 246, 0.6)',
        borderColor: '#3b82f6',
        borderWidth: 1
      },
      {
        label: '优化后',
        data: optimizedData,
        backgroundColor: 'rgba(34, 197, 94, 0.6)',
        borderColor: '#22c55e',
        borderWidth: 1
      }
    ]
  }
})

const barChartOptions = {
  responsive: true,
  maintainAspectRatio: false,
  plugins: {
    legend: {
      position: 'top',
      labels: {
        color: '#94a3b8',
        font: { size: 11 }
      }
    },
    tooltip: {
      backgroundColor: 'rgba(15, 23, 42, 0.9)',
      titleColor: '#e2e8f0',
      bodyColor: '#94a3b8',
      callbacks: {
        label: (context) => ` ¥${context.parsed.y.toFixed(2)}`
      }
    }
  },
  scales: {
    x: {
      grid: { color: 'rgba(255, 255, 255, 0.05)' },
      ticks: { color: '#64748b', font: { size: 10 } }
    },
    y: {
      grid: { color: 'rgba(255, 255, 255, 0.05)' },
      ticks: { 
        color: '#64748b',
        callback: (value) => '¥' + value
      }
    }
  }
}

function getPeakRatioColor() {
  if (peakRatio.value > 50) return '#ef4444'
  if (peakRatio.value > 30) return '#eab308'
  return '#22c55e'
}

function selectDevice(device) {
  emit('select', device)
}

function formatTimeRange(schedule) {
  if (!schedule) return '-'
  const formatTime = (hour) => {
    const h = Math.floor(hour % 24)
    const m = Math.round((hour % 1) * 60)
    return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`
  }
  return `${formatTime(schedule.start)}-${formatTime(schedule.end)}`
}

async function applyOptimizedSchedule() {
  applying.value = true
  
  try {
    await new Promise(resolve => setTimeout(resolve, 500))
    
    const newDevices = props.devices.map(device => {
      const optimal = findOptimalSchedule(device, currentPrices.value)
      if (optimal) {
        return {
          ...device,
          schedule: { start: optimal.start, end: optimal.end },
          duration: optimal.end - optimal.start
        }
      }
      return device
    })
    
    emit('update:devices', newDevices)
    ElMessage.success('优化方案已应用！')
  } catch (e) {
    ElMessage.error('应用失败，请重试')
  } finally {
    applying.value = false
  }
}

let refreshInterval = null

function triggerRefresh() {
  isRefreshing.value = true
  setTimeout(() => {
    isRefreshing.value = false
  }, 300)
}

onMounted(() => {
  refreshInterval = setInterval(triggerRefresh, 5000)
})

onUnmounted(() => {
  if (refreshInterval) {
    clearInterval(refreshInterval)
  }
})

watch(() => props.devices, () => {
  triggerRefresh()
}, { deep: true })

watch(() => props.pricePlan, () => {
  triggerRefresh()
}, { deep: true })
</script>

<style scoped>
.cost-panel {
  height: 100%;
  display: flex;
  flex-direction: column;
  overflow-y: auto;
}

.panel-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 16px;
  border-bottom: 1px solid rgba(255, 255, 255, 0.1);
  flex-shrink: 0;
}

.panel-header h3 {
  display: flex;
  align-items: center;
  gap: 8px;
  margin: 0;
  font-size: 16px;
  font-weight: 600;
  color: #e2e8f0;
}

.refresh-indicator {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 28px;
  height: 28px;
  border-radius: 50%;
  background: rgba(59, 130, 246, 0.1);
  color: #3b82f6;
  cursor: pointer;
  transition: all 0.3s;
}

.refresh-indicator:hover {
  background: rgba(59, 130, 246, 0.2);
}

.refresh-indicator.refreshing {
  animation: spin 0.5s ease-in-out;
}

@keyframes spin {
  from { transform: rotate(0deg); }
  to { transform: rotate(360deg); }
}

.cost-summary {
  display: flex;
  flex-wrap: wrap;
  gap: 10px;
  padding: 12px 16px;
  flex-shrink: 0;
}

.stat-card {
  flex: 1;
  min-width: 100px;
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 12px;
  background: rgba(30, 41, 59, 0.5);
  border-radius: 10px;
  border: 1px solid rgba(255, 255, 255, 0.05);
}

.card-icon {
  width: 36px;
  height: 36px;
  border-radius: 8px;
  display: flex;
  align-items: center;
  justify-content: center;
}

.card-info {
  display: flex;
  flex-direction: column;
  gap: 2px;
}

.card-info .label {
  font-size: 11px;
  color: #64748b;
}

.card-info .value {
  font-size: 14px;
  font-weight: 700;
}

.stat-card.peak .value { color: #ef4444; }
.stat-card.flat .value { color: #eab308; }
.stat-card.valley .value { color: #22c55e; }

.monthly-bill {
  margin: 0 16px 12px;
  padding: 16px;
  background: linear-gradient(135deg, rgba(59, 130, 246, 0.1), rgba(139, 92, 246, 0.1));
  border-radius: 12px;
  border: 1px solid rgba(59, 130, 246, 0.2);
  flex-shrink: 0;
}

.bill-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 12px;
}

.bill-header h4 {
  margin: 0;
  font-size: 13px;
  font-weight: 600;
  color: #94a3b8;
}

.budget-info {
  display: flex;
  flex-direction: column;
  align-items: flex-end;
  gap: 4px;
}

.budget-label {
  font-size: 11px;
  color: #64748b;
}

.bill-value {
  display: flex;
  align-items: baseline;
  gap: 4px;
  margin-bottom: 12px;
}

.bill-value .currency {
  font-size: 18px;
  font-weight: 600;
  color: #94a3b8;
}

.bill-value .amount {
  font-size: 32px;
  font-weight: 800;
  background: linear-gradient(135deg, #3b82f6, #8b5cf6);
  -webkit-background-clip: text;
  -webkit-text-fill-color: transparent;
  background-clip: text;
}

.bill-details {
  display: flex;
  justify-content: space-between;
  padding-top: 12px;
  border-top: 1px solid rgba(255, 255, 255, 0.1);
}

.detail-item {
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.detail-label {
  font-size: 11px;
  color: #64748b;
}

.detail-value {
  font-size: 13px;
  font-weight: 600;
  color: #e2e8f0;
}

.alerts-section {
  padding: 0 16px 12px;
  flex-shrink: 0;
}

.alerts-section h4 {
  display: flex;
  align-items: center;
  gap: 6px;
  margin: 0 0 10px;
  font-size: 13px;
  font-weight: 600;
  color: #e2e8f0;
}

.alert-list {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.alert-card {
  background: rgba(239, 68, 68, 0.1);
  border: 1px solid rgba(239, 68, 68, 0.3);
  border-left: 3px solid #ef4444;
  padding: 10px 12px;
  border-radius: 8px;
  display: flex;
  gap: 10px;
  align-items: flex-start;
}

.alert-card.success-alert {
  background: rgba(34, 197, 94, 0.1);
  border-color: rgba(34, 197, 94, 0.3);
  border-left-color: #22c55e;
}

.alert-icon {
  margin-top: 2px;
}

.alert-content {
  flex: 1;
}

.alert-title {
  font-size: 12px;
  font-weight: 600;
  color: #e2e8f0;
  margin-bottom: 2px;
}

.alert-desc {
  font-size: 11px;
  color: #94a3b8;
  line-height: 1.4;
}

.device-share {
  padding: 0 16px 12px;
  flex-shrink: 0;
}

.device-share h4 {
  display: flex;
  align-items: center;
  gap: 6px;
  margin: 0 0 12px;
  font-size: 13px;
  font-weight: 600;
  color: #e2e8f0;
}

.share-content {
  background: rgba(30, 41, 59, 0.3);
  border-radius: 10px;
  padding: 12px;
}

.chart-container {
  height: 150px;
  margin-bottom: 12px;
}

.share-list {
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.share-item {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 8px 10px;
  border-radius: 6px;
  cursor: pointer;
  transition: background 0.2s;
}

.share-item:hover {
  background: rgba(59, 130, 246, 0.1);
}

.share-item.selected {
  background: rgba(59, 130, 246, 0.2);
  border: 1px solid rgba(59, 130, 246, 0.3);
}

.share-item .color-dot {
  width: 10px;
  height: 10px;
  border-radius: 50%;
  flex-shrink: 0;
}

.share-item .device-name {
  flex: 1;
  font-size: 12px;
  color: #e2e8f0;
}

.share-item .device-cost {
  font-size: 12px;
  font-weight: 600;
  color: #94a3b8;
}

.savings-section {
  padding: 0 16px 16px;
  flex-shrink: 0;
}

.savings-section h4 {
  display: flex;
  align-items: center;
  gap: 6px;
  margin: 0 0 12px;
  font-size: 13px;
  font-weight: 600;
  color: #e2e8f0;
}

.savings-summary {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 12px;
  padding: 12px;
  background: rgba(30, 41, 59, 0.3);
  border-radius: 10px;
}

.saving-item {
  display: flex;
  flex-direction: column;
  gap: 4px;
  text-align: center;
}

.saving-label {
  font-size: 11px;
  color: #64748b;
}

.saving-value {
  font-size: 16px;
  font-weight: 700;
}

.saving-value.current {
  color: #ef4444;
}

.saving-value.optimized {
  color: #22c55e;
}

.saving-arrow {
  color: #64748b;
}

.savings-amount {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  padding: 10px;
  background: linear-gradient(90deg, rgba(34, 197, 94, 0.1), rgba(59, 130, 246, 0.1));
  border-radius: 8px;
  margin-bottom: 12px;
  font-size: 13px;
  color: #94a3b8;
}

.savings-amount strong {
  color: #22c55e;
  font-size: 16px;
}

.savings-chart {
  height: 160px;
  margin-bottom: 12px;
  padding: 10px;
  background: rgba(30, 41, 59, 0.3);
  border-radius: 10px;
}

.savings-actions {
  display: flex;
  gap: 8px;
  margin-bottom: 12px;
}

.savings-actions .el-button {
  flex: 1;
}

.comparison-details {
  background: rgba(15, 23, 42, 0.5);
  border-radius: 8px;
  overflow: hidden;
}

.detail-header {
  display: grid;
  grid-template-columns: 1fr 1fr 1fr 0.8fr;
  padding: 8px 12px;
  background: rgba(30, 41, 59, 0.5);
  font-size: 11px;
  color: #64748b;
  font-weight: 600;
}

.comparison-row {
  display: grid;
  grid-template-columns: 1fr 1fr 1fr 0.8fr;
  padding: 10px 12px;
  border-top: 1px solid rgba(255, 255, 255, 0.05);
  font-size: 11px;
}

.device-col {
  display: flex;
  align-items: center;
  gap: 6px;
  color: #e2e8f0;
}

.device-col .color-dot {
  width: 8px;
  height: 8px;
  border-radius: 50%;
}

.time-col {
  color: #94a3b8;
}

.time-col.current {
  color: #ef4444;
}

.time-col.optimized {
  color: #22c55e;
}

.saving-col {
  font-weight: 600;
}

.saving-col.positive {
  color: #22c55e;
}

.saving-col .no-save {
  color: #64748b;
}
</style>
