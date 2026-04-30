<template>
  <div class="time-track-container">
    <div class="track-header">
      <h3><el-icon><Clock /></el-icon> 24小时排班轨道</h3>
      <div class="period-legend">
        <span class="legend-item peak">
          <span class="legend-dot"></span> 峰时 (¥{{ electricityPrices.peak.price }}/度
        </span>
        <span class="legend-item flat">
          <span class="legend-dot"></span> 平时 (¥{{ electricityPrices.flat.price }}/度)
        </span>
        <span class="legend-item valley">
          <span class="legend-dot"></span> 谷时 (¥{{ electricityPrices.valley.price }}/度)
        </span>
      </div>
    </div>
    
    <div 
      ref="trackContainer"
      class="track-content"
      @mousemove="handleMouseMove"
      @mouseup="handleMouseUp"
      @mouseleave="handleMouseUp"
    >
      <div class="time-labels">
        <span v-for="hour in 25" :key="hour">{{ String(hour - 1).padStart(2, '0') + ':00' }}</span>
      </div>
      
      <div class="track-area" ref="trackArea">
        <div class="time-grid"></div>
        
        <div 
          v-for="(range, index) in peakRanges" 
          :key="'peak-' + index"
          class="period-marker peak"
          :style="getPeriodStyle(range)"
        ></div>
        <div 
          v-for="(range, index) in flatRanges" 
          :key="'flat-' + index"
          class="period-marker flat"
          :style="getPeriodStyle(range)"
        ></div>
        <div 
          v-for="(range, index) in valleyRanges" 
          :key="'valley-' + index"
          class="period-marker valley"
          :style="getPeriodStyle(range)"
        ></div>
        
        <div 
          v-for="(device, index) in devices" 
          :key="device.id"
          class="device-block"
          :class="{ 
            dragging: draggingDevice?.id === device.id,
            'warning-block': isPeakOverloaded(device)
          }"
          :style="getBlockStyle(device, index)"
          @mousedown="handleMouseDown($event, device)"
          @click.stop="selectDevice(device)"
        >
          <div class="resize-handle left" @mousedown.stop="handleResizeLeft($event, device)"></div>
          <div class="block-content">
            <span class="block-name">{{ device.name }}</span>
            <span class="block-time">{{ formatBlockTime(device) }}</span>
          </div>
          <div class="resize-handle right" @mousedown.stop="handleResizeRight($event, device)"></div>
        </div>
        
        <div 
          class="current-time-indicator" 
          :style="getCurrentTimeStyle()"
          v-if="showCurrentTime"
        ></div>
      </div>
      
      <div class="track-y-axis">
        <div 
          v-for="(device, index) in devices" 
          :key="device.id"
          class="y-label"
          :style="{ top: getYPosition(index) + 'px' }"
        >
          <span class="color-dot" :style="{ backgroundColor: device.color }"></span>
          <span class="device-name-short">{{ device.name }}</span>
        </div>
      </div>
    </div>
    
    <div class="track-tips">
      <el-icon><InfoFilled /></el-icon>
      <span>提示：拖动色块调整时间段，拖动手柄调整时长，点击选中设备</span>
    </div>
  </div>
</template>

<script setup>
import { ref, computed, watch, nextTick } from 'vue'
import { Clock, InfoFilled } from '@element-plus/icons-vue'
import { electricityPrices, getPeriodOfHour, calculateCost } from '../data/devices'

const props = defineProps({
  devices: {
    type: Array,
    default: () => []
  },
  selectedDevice: {
    type: Object,
    default: null
  },
  showCurrentTime: {
    type: Boolean,
    default: true
  },
  pricePlan: {
    type: Object,
    default: null
  }
})

const emit = defineEmits(['update:devices', 'update:selectedDevice', 'select'])

const trackContainer = ref(null)
const trackArea = ref(null)
const draggingDevice = ref(null)
const dragType = ref(null)
const dragStartX = ref(0)
const dragStartSchedule = ref(null)

const currentPrices = computed(() => {
  return props.pricePlan?.prices || electricityPrices
})

const peakRanges = computed(() => currentPrices.value.peak.ranges)
const flatRanges = computed(() => currentPrices.value.flat.ranges)
const valleyRanges = computed(() => currentPrices.value.valley.ranges)

function getPeriodStyle(range) {
  const trackWidth = trackArea.value?.offsetWidth || 1
  const startPercent = (range[0] / 24) * 100
  const widthPercent = ((range[1] - range[0]) / 24) * 100
  return {
    left: startPercent + '%',
    width: widthPercent + '%'
  }
}

function getBlockStyle(device, index) {
  const trackWidth = trackArea.value?.offsetWidth || 1
  const totalRows = Math.max(props.devices.length, 1)
  const rowHeight = 60
  const yOffset = 40
  
  const startPercent = (device.schedule.start / 24) * 100
  const duration = device.schedule.end - device.schedule.start
  const widthPercent = (duration / 24) * 100
  
  const top = yOffset + index * rowHeight + 5
  
  return {
    left: startPercent + '%',
    width: `calc(${widthPercent}% - 4px)`,
    top: top + 'px',
    backgroundColor: device.color + 'cc',
    borderColor: props.selectedDevice?.id === device.id ? '#fff' : 'transparent',
    boxShadow: props.selectedDevice?.id === device.id 
      ? `0 0 10px ${device.color}` 
      : '0 2px 8px rgba(0, 0, 0, 0.3)'
  }
}

function getYPosition(index) {
  const yOffset = 40
  const rowHeight = 60
  return yOffset + index * rowHeight + 15
}

function getCurrentTimeStyle() {
  const now = new Date()
  const hours = now.getHours()
  const minutes = now.getMinutes()
  const totalMinutes = hours * 60 + minutes
  const percent = (totalMinutes / (24 * 60)) * 100
  return {
    left: percent + '%',
    top: '35px',
    height: 'calc(100% - 35px)'
  }
}

function formatBlockTime(device) {
  const formatTime = (hour) => {
    const h = Math.floor(hour % 24)
    const m = Math.round((hour % 1) * 60)
    return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`
  }
  return `${formatTime(device.schedule.start)} - ${formatTime(device.schedule.end)}`
}

function isPeakOverloaded(device) {
  const cost = calculateCost(device, null, currentPrices.value)
  const peakRatio = cost.breakdown.peak.cost / (cost.totalCost || 1)
  return peakRatio > 0.5
}

function selectDevice(device) {
  emit('select', device)
}

function getHourFromEvent(event) {
  if (!trackArea.value) return 0
  const rect = trackArea.value.getBoundingClientRect()
  const x = event.clientX - rect.left
  const percent = x / rect.width
  return percent * 24
}

function snapToHalfHour(hour) {
  return Math.round(hour * 2) / 2
}

function handleMouseDown(event, device) {
  draggingDevice.value = device
  dragType.value = 'move'
  dragStartX.value = event.clientX
  dragStartSchedule.value = { ...device.schedule }
}

function handleResizeLeft(event, device) {
  draggingDevice.value = device
  dragType.value = 'resize-left'
  dragStartX.value = event.clientX
  dragStartSchedule.value = { ...device.schedule }
}

function handleResizeRight(event, device) {
  draggingDevice.value = device
  dragType.value = 'resize-right'
  dragStartX.value = event.clientX
  dragStartSchedule.value = { ...device.schedule }
}

function handleMouseMove(event) {
  if (!draggingDevice.value || !dragStartSchedule.value) return
  
  const deltaX = event.clientX - dragStartX.value
  const trackWidth = trackArea.value?.offsetWidth || 1
  const deltaHours = (deltaX / trackWidth) * 24
  
  let newSchedule = { ...dragStartSchedule.value }
  
  if (dragType.value === 'move') {
    const newStart = snapToHalfHour(dragStartSchedule.value.start + deltaHours)
    const duration = dragStartSchedule.value.end - dragStartSchedule.value.start
    newSchedule.start = Math.max(0, Math.min(24 - duration, newStart))
    newSchedule.end = newSchedule.start + duration
  } else if (dragType.value === 'resize-left') {
    const newStart = snapToHalfHour(dragStartSchedule.value.start + deltaHours)
    const minDuration = 0.5
    newSchedule.start = Math.max(0, Math.min(dragStartSchedule.value.end - minDuration, newStart))
    const maxDuration = 24
    newSchedule.end = Math.min(24, newSchedule.start + maxDuration)
  } else if (dragType.value === 'resize-right') {
    const newEnd = snapToHalfHour(dragStartSchedule.value.end + deltaHours)
    const minDuration = 0.5
    newSchedule.end = Math.min(24, Math.max(dragStartSchedule.value.start + minDuration, newEnd))
  }
  
  const newDevices = props.devices.map(d => {
    if (d.id === draggingDevice.value.id) {
      return {
        ...d,
        schedule: newSchedule,
        duration: newSchedule.end - newSchedule.start
      }
    }
    return d
  })
  
  emit('update:devices', newDevices)
}

function handleMouseUp() {
  draggingDevice.value = null
  dragType.value = null
  dragStartSchedule.value = null
}

watch(() => props.devices.length, () => {
  nextTick(() => {
  })
}, { deep: true })
</script>

<style scoped>
.time-track-container {
  height: 100%;
  display: flex;
  flex-direction: column;
  background: rgba(15, 23, 42, 0.5);
  border-radius: 16px;
  overflow: hidden;
}

.track-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 16px 20px;
  border-bottom: 1px solid rgba(255, 255, 255, 0.1);
}

.track-header h3 {
  display: flex;
  align-items: center;
  gap: 8px;
  margin: 0;
  font-size: 16px;
  font-weight: 600;
  color: #e2e8f0;
}

.period-legend {
  display: flex;
  gap: 16px;
}

.legend-item {
  display: flex;
  align-items: center;
  gap: 6px;
  font-size: 12px;
  color: #94a3b8;
}

.legend-dot {
  width: 10px;
  height: 10px;
  border-radius: 50%;
}

.legend-item.peak .legend-dot {
  background: #ef4444;
}

.legend-item.flat .legend-dot {
  background: #eab308;
}

.legend-item.valley .legend-dot {
  background: #22c55e;
}

.track-content {
  flex: 1;
  display: flex;
  position: relative;
  min-height: 300px;
  overflow-x: auto;
  overflow-y: auto;
}

.time-labels {
  position: absolute;
  top: 0;
  left: 90px;
  right: 0;
  height: 35px;
  display: flex;
  justify-content: space-between;
  padding: 0 10px;
  pointer-events: none;
  z-index: 10;
}

.time-labels span {
  font-size: 11px;
  color: #64748b;
  width: calc(100% / 24);
  text-align: center;
  line-height: 35px;
  flex-shrink: 0;
}

.track-area {
  flex: 1;
  position: relative;
  margin-left: 90px;
  margin-right: 10px;
  margin-top: 35px;
  margin-bottom: 10px;
  min-height: 200px;
  min-width: 600px;
  background: rgba(30, 41, 59, 0.3);
  border-radius: 8px;
}

.time-grid {
  position: absolute;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  background-image: linear-gradient(90deg, rgba(255,255,255,0.05) 1px, transparent 1px);
  background-size: calc(100% / 24) 100%;
  pointer-events: none;
  border-radius: 8px;
}

.period-marker {
  position: absolute;
  top: 0;
  height: 100%;
  opacity: 0.15;
  pointer-events: none;
  border-radius: 4px;
}

.period-marker.peak {
  background: linear-gradient(90deg, #ef4444, #dc2626);
}

.period-marker.flat {
  background: linear-gradient(90deg, #eab308, #ca8a04);
}

.period-marker.valley {
  background: linear-gradient(90deg, #22c55e, #16a34a);
}

.device-block {
  position: absolute;
  height: 50px;
  border-radius: 8px;
  cursor: grab;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 12px;
  font-weight: 500;
  color: #fff;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.3);
  transition: transform 0.2s, box-shadow 0.2s;
  user-select: none;
  overflow: hidden;
  border: 2px solid transparent;
  min-width: 40px;
}

.device-block:hover {
  transform: translateY(-2px);
  box-shadow: 0 4px 16px rgba(0, 0, 0, 0.4);
  z-index: 10;
}

.device-block.dragging {
  cursor: grabbing;
  opacity: 0.85;
  transform: scale(1.02);
  z-index: 100;
}

.device-block.warning-block {
  box-shadow: 0 0 10px rgba(239, 68, 68, 0.5);
}

.block-content {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 2px;
  padding: 0 8px;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.block-name {
  font-weight: 600;
  font-size: 12px;
}

.block-time {
  font-size: 10px;
  opacity: 0.9;
}

.resize-handle {
  position: absolute;
  top: 0;
  bottom: 0;
  width: 12px;
  cursor: ew-resize;
  background: rgba(255, 255, 255, 0.1);
  transition: background 0.2s;
  display: flex;
  align-items: center;
  justify-content: center;
}

.resize-handle:hover {
  background: rgba(255, 255, 255, 0.3);
}

.resize-handle.left {
  left: 0;
  border-radius: 8px 0 0 8px;
}

.resize-handle.right {
  right: 0;
  border-radius: 0 8px 8px 0;
}

.resize-handle::after {
  content: '';
  width: 4px;
  height: 16px;
  background: rgba(255, 255, 255, 0.3);
  border-radius: 2px;
}

.current-time-indicator {
  position: absolute;
  width: 2px;
  background: linear-gradient(180deg, #ef4444, transparent);
  z-index: 50;
  pointer-events: none;
}

.current-time-indicator::before {
  content: '';
  position: absolute;
  top: -4px;
  left: -4px;
  width: 10px;
  height: 10px;
  background: #ef4444;
  border-radius: 50%;
  box-shadow: 0 0 10px rgba(239, 68, 68, 0.8);
}

.track-y-axis {
  position: absolute;
  left: 0;
  top: 35px;
  bottom: 10px;
  width: 90px;
  pointer-events: none;
  z-index: 20;
}

.y-label {
  position: absolute;
  display: flex;
  align-items: center;
  gap: 6px;
  padding: 0 8px;
  width: 100%;
  box-sizing: border-box;
}

.color-dot {
  width: 8px;
  height: 8px;
  border-radius: 50%;
  flex-shrink: 0;
}

.device-name-short {
  font-size: 11px;
  color: #94a3b8;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.track-tips {
  padding: 10px 20px;
  border-top: 1px solid rgba(255, 255, 255, 0.1);
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: 12px;
  color: #64748b;
}
</style>
