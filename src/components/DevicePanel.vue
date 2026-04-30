<template>
  <div class="device-panel">
    <div class="panel-header">
      <h3><el-icon><Odometer /></el-icon> 设备管理</h3>
      <el-button type="primary" size="small" @click="addDevice">
        <el-icon><Plus /></el-icon> 添加设备
      </el-button>
    </div>
    
    <div class="device-list" v-if="devices.length === 0">
      <el-empty description="暂无设备，点击上方按钮添加" />
    </div>
    
    <div class="device-list" v-else>
      <div 
        v-for="device in devices" 
        :key="device.id"
        class="device-card"
        :class="{ active: selectedDevice?.id === device.id }"
        @click="selectDevice(device)"
      >
        <div class="device-header">
          <div class="device-icon" :style="{ backgroundColor: device.color + '30', color: device.color }">
            <el-icon :size="20">
              <component :is="device.icon" />
            </el-icon>
          </div>
          <div class="device-info">
            <h4>{{ device.name }}</h4>
            <span class="device-status" :style="{ color: device.color }">
              {{ formatSchedule(device.schedule) }}
            </span>
          </div>
          <el-dropdown trigger="click" @command="(cmd) => handleCommand(cmd, device)">
            <el-button type="text" size="small">
              <el-icon><MoreFilled /></el-icon>
            </el-button>
            <template #dropdown>
              <el-dropdown-menu>
                <el-dropdown-item command="edit">编辑</el-dropdown-item>
                <el-dropdown-item command="duplicate">复制</el-dropdown-item>
                <el-dropdown-item command="delete" divided>删除</el-dropdown-item>
              </el-dropdown-menu>
            </template>
          </el-dropdown>
        </div>
        
        <div class="device-stats" v-if="selectedDevice?.id === device.id">
          <div class="stat-item">
            <span class="label">功率</span>
            <el-input-number 
              :model-value="device.power" 
              @update:model-value="updateDeviceParam(device.id, 'power', $event)"
              :min="100" 
              :max="10000"
              :step="100"
              size="small"
              controls-position="right"
            />
            <span class="unit">W</span>
          </div>
          <div class="stat-item">
            <span class="label">频率</span>
            <el-input-number 
              :model-value="device.frequency" 
              @update:model-value="updateDeviceParam(device.id, 'frequency', $event)"
              :min="1" 
              :max="30"
              size="small"
              controls-position="right"
            />
            <span class="unit">次/月</span>
          </div>
          <div class="stat-item">
            <span class="label">时长</span>
            <el-input-number 
              :model-value="device.duration" 
              @update:model-value="updateDeviceDuration(device.id, $event)"
              :min="0.5" 
              :max="24"
              :step="0.5"
              size="small"
              controls-position="right"
            />
            <span class="unit">小时</span>
          </div>
        </div>
        
        <div class="device-cost">
          <span class="cost-label">预估费用:</span>
          <span class="cost-value" :style="{ color: getDeviceCostColor(device) }">
            ¥{{ getDeviceCost(device).totalCost }}/月
          </span>
        </div>
      </div>
    </div>
    
    <el-dialog 
      v-model="dialogVisible" 
      :title="editingDevice ? '编辑设备' : '添加设备'"
      width="400px"
    >
      <el-form :model="formDevice" label-width="80px">
        <el-form-item label="设备名称">
          <el-input v-model="formDevice.name" placeholder="请输入设备名称" />
        </el-form-item>
        <el-form-item label="功率 (W)">
          <el-input-number 
            v-model="formDevice.power" 
            :min="100" 
            :max="10000"
            :step="100"
            style="width: 100%"
          />
        </el-form-item>
        <el-form-item label="使用频率">
          <el-input-number 
            v-model="formDevice.frequency" 
            :min="1" 
            :max="30"
            style="width: 100%"
          />
          <span style="color: #94a3b8; font-size: 12px;">次/月</span>
        </el-form-item>
        <el-form-item label="运行时长">
          <el-input-number 
            v-model="formDevice.duration" 
            :min="0.5" 
            :max="24"
            :step="0.5"
            style="width: 100%"
          />
          <span style="color: #94a3b8; font-size: 12px;">小时/次</span>
        </el-form-item>
        <el-form-item label="设备颜色">
          <el-color-picker v-model="formDevice.color" />
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="dialogVisible = false">取消</el-button>
        <el-button type="primary" @click="saveDevice">保存</el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup>
import { ref, reactive, watch, computed } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import { 
  Odometer, Plus, MoreFilled, ColdDrink, Sunset, Refrigerator, Dish, Van,
  Monitor, VideoCamera, Coffee, Lightning
} from '@element-plus/icons-vue'
import { calculateCost } from '../data/devices'

const props = defineProps({
  devices: {
    type: Array,
    default: () => []
  },
  devicesWithCost: {
    type: Array,
    default: () => []
  },
  selectedDevice: {
    type: Object,
    default: null
  },
  pricePlan: {
    type: Object,
    default: null
  }
})

const emit = defineEmits(['update:devices', 'update:selectedDevice', 'select'])

const dialogVisible = ref(false)
const editingDevice = ref(null)
const formDevice = reactive({
  name: '',
  power: 1000,
  frequency: 1,
  duration: 1,
  color: '#3b82f6',
  icon: 'Monitor'
})

const iconOptions = [
  { value: 'ColdDrink', label: '空调' },
  { value: 'Sunset', label: '热水器' },
  { value: 'Refrigerator', label: '洗衣机' },
  { value: 'Dish', label: '洗碗机' },
  { value: 'Van', label: '电动汽车' },
  { value: 'Monitor', label: '显示器' },
  { value: 'VideoCamera', label: '微波炉' },
  { value: 'Coffee', label: '咖啡机' },
  { value: 'Lightning', label: '其他' }
]

function getDeviceCost(device) {
  const deviceWithCost = props.devicesWithCost.find(d => d.id === device.id)
  if (deviceWithCost && deviceWithCost.calculatedCost) {
    return deviceWithCost.calculatedCost
  }
  return {
    totalCost: 0,
    totalKwh: 0,
    breakdown: { peak: { cost: 0, kwh: 0 }, flat: { cost: 0, kwh: 0 }, valley: { cost: 0, kwh: 0 } }
  }
}

function getDeviceCostColor(device) {
  const cost = getDeviceCost(device)
  return getCostColor(cost)
}

function formatSchedule(schedule) {
  const formatTime = (hour) => {
    const h = Math.floor(hour % 24)
    const m = Math.round((hour % 1) * 60)
    return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`
  }
  return `${formatTime(schedule.start)} - ${formatTime(schedule.end)}`
}

function getCostColor(cost) {
  if (!cost) return '#94a3b8'
  const peakRatio = cost.breakdown.peak.cost / (cost.totalCost || 1)
  if (peakRatio > 0.5) return '#ef4444'
  if (peakRatio > 0.2) return '#eab308'
  return '#22c55e'
}

function selectDevice(device) {
  emit('select', device)
}

function updateDeviceParam(deviceId, param, value) {
  const newDevices = props.devices.map(d => {
    if (d.id === deviceId) {
      return { ...d, [param]: value }
    }
    return d
  })
  emit('update:devices', newDevices)
}

function updateDeviceDuration(deviceId, newDuration) {
  const newDevices = props.devices.map(d => {
    if (d.id === deviceId) {
      const newSchedule = {
        start: d.schedule.start,
        end: Math.min(d.schedule.start + newDuration, 24)
      }
      return { 
        ...d, 
        duration: newDuration,
        schedule: newSchedule
      }
    }
    return d
  })
  emit('update:devices', newDevices)
}

function addDevice() {
  editingDevice.value = null
  Object.assign(formDevice, {
    name: '新设备',
    power: 1000,
    frequency: 1,
    duration: 1,
    color: '#3b82f6',
    icon: 'Monitor'
  })
  dialogVisible.value = true
}

function handleCommand(command, device) {
  switch (command) {
    case 'edit':
      editingDevice.value = device
      Object.assign(formDevice, { ...device })
      dialogVisible.value = true
      break
    case 'duplicate':
      const newDevice = {
        ...device,
        id: device.id + '_' + Date.now(),
        name: device.name + ' (副本)',
        schedule: { ...device.schedule }
      }
      emit('update:devices', [...props.devices, newDevice])
      ElMessage.success('设备已复制')
      break
    case 'delete':
      ElMessageBox.confirm('确定要删除此设备吗？', '提示', {
        confirmButtonText: '确定',
        cancelButtonText: '取消',
        type: 'warning'
      }).then(() => {
        const newDevices = props.devices.filter(d => d.id !== device.id)
        emit('update:devices', newDevices)
        if (props.selectedDevice?.id === device.id) {
          emit('update:selectedDevice', null)
        }
        ElMessage.success('设备已删除')
      }).catch(() => {})
      break
  }
}

function saveDevice() {
  if (!formDevice.name.trim()) {
    ElMessage.warning('请输入设备名称')
    return
  }
  
  if (editingDevice.value) {
    const newDevices = props.devices.map(d => {
      if (d.id === editingDevice.value.id) {
        return { ...d, ...formDevice }
      }
      return d
    })
    emit('update:devices', newDevices)
    ElMessage.success('设备已更新')
  } else {
    const newDevice = {
      id: 'device_' + Date.now(),
      ...formDevice,
      schedule: { start: 12, end: 12 + formDevice.duration }
    }
    emit('update:devices', [...props.devices, newDevice])
    ElMessage.success('设备已添加')
  }
  
  dialogVisible.value = false
}
</script>

<style scoped>
.device-panel {
  height: 100%;
  display: flex;
  flex-direction: column;
}

.panel-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 16px;
  border-bottom: 1px solid rgba(255, 255, 255, 0.1);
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

.device-list {
  flex: 1;
  overflow-y: auto;
  padding: 12px;
}

.device-card {
  background: rgba(30, 41, 59, 0.7);
  backdrop-filter: blur(10px);
  border: 1px solid rgba(255, 255, 255, 0.1);
  border-radius: 12px;
  padding: 16px;
  margin-bottom: 12px;
  cursor: pointer;
  transition: all 0.3s ease;
}

.device-card:hover {
  border-color: rgba(59, 130, 246, 0.5);
  transform: translateY(-2px);
  box-shadow: 0 8px 32px rgba(0, 0, 0, 0.3);
}

.device-card.active {
  border-color: rgba(59, 130, 246, 0.8);
  box-shadow: 0 0 20px rgba(59, 130, 246, 0.3);
}

.device-header {
  display: flex;
  align-items: center;
  gap: 12px;
}

.device-icon {
  width: 48px;
  height: 48px;
  border-radius: 10px;
  display: flex;
  align-items: center;
  justify-content: center;
}

.device-info {
  flex: 1;
}

.device-info h4 {
  margin: 0;
  font-size: 14px;
  font-weight: 600;
  color: #e2e8f0;
}

.device-status {
  font-size: 12px;
  margin-top: 4px;
}

.device-stats {
  margin-top: 16px;
  padding-top: 16px;
  border-top: 1px solid rgba(255, 255, 255, 0.1);
}

.stat-item {
  display: flex;
  align-items: center;
  margin-bottom: 12px;
  gap: 8px;
}

.stat-item:last-child {
  margin-bottom: 0;
}

.stat-item .label {
  font-size: 12px;
  color: #94a3b8;
  min-width: 40px;
}

.stat-item .unit {
  font-size: 12px;
  color: #94a3b8;
}

.device-cost {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-top: 12px;
  padding-top: 12px;
  border-top: 1px solid rgba(255, 255, 255, 0.1);
}

.cost-label {
  font-size: 12px;
  color: #94a3b8;
}

.cost-value {
  font-size: 14px;
  font-weight: 600;
}
</style>
