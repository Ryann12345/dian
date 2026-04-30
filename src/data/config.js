export const electricityPricePlans = [
  {
    id: 'residential',
    name: '居民阶梯电价',
    description: '标准居民用电价格方案',
    isDefault: true,
    prices: {
      peak: { label: '峰时', price: 0.95, color: '#ef4444', ranges: [[8, 11], [18, 22]] },
      flat: { label: '平时', price: 0.55, color: '#eab308', ranges: [[11, 18], [22, 24]] },
      valley: { label: '谷时', price: 0.30, color: '#22c55e', ranges: [[0, 8]] }
    }
  },
  {
    id: 'industrial',
    name: '工业电价',
    description: '工业用电价格方案',
    isDefault: false,
    prices: {
      peak: { label: '峰时', price: 1.25, color: '#ef4444', ranges: [[9, 12], [17, 21]] },
      flat: { label: '平时', price: 0.85, color: '#eab308', ranges: [[12, 17], [21, 23]] },
      valley: { label: '谷时', price: 0.45, color: '#22c55e', ranges: [[0, 9], [23, 24]] }
    }
  },
  {
    id: 'commercial',
    name: '商业电价',
    description: '商业用电价格方案',
    isDefault: false,
    prices: {
      peak: { label: '峰时', price: 1.10, color: '#ef4444', ranges: [[8, 12], [17, 21]] },
      flat: { label: '平时', price: 0.75, color: '#eab308', ranges: [[12, 17], [21, 22]] },
      valley: { label: '谷时', price: 0.40, color: '#22c55e', ranges: [[0, 8], [22, 24]] }
    }
  }
]

export const usageTemplates = [
  {
    id: 'workday',
    name: '工作日',
    description: '周一至周五的用电习惯',
    devices: [
      {
        id: 'aircon',
        name: '空调',
        icon: 'ColdDrink',
        power: 1500,
        frequency: 22,
        duration: 6,
        color: '#3b82f6',
        schedule: { start: 18, end: 24 }
      },
      {
        id: 'waterheater',
        name: '热水器',
        icon: 'Sunset',
        power: 2000,
        frequency: 22,
        duration: 1.5,
        color: '#ef4444',
        schedule: { start: 7, end: 8.5 }
      },
      {
        id: 'washingmachine',
        name: '洗衣机',
        icon: 'Refrigerator',
        power: 500,
        frequency: 8,
        duration: 1.5,
        color: '#22c55e',
        schedule: { start: 7, end: 8.5 }
      },
      {
        id: 'dishwasher',
        name: '洗碗机',
        icon: 'Dish',
        power: 1200,
        frequency: 15,
        duration: 1,
        color: '#8b5cf6',
        schedule: { start: 20, end: 21 }
      },
      {
        id: 'electriccar',
        name: '电动汽车',
        icon: 'Van',
        power: 3500,
        frequency: 22,
        duration: 5,
        color: '#f59e0b',
        schedule: { start: 23, end: 28 }
      }
    ]
  },
  {
    id: 'weekend',
    name: '周末',
    description: '周六和周日的用电习惯',
    devices: [
      {
        id: 'aircon',
        name: '空调',
        icon: 'ColdDrink',
        power: 1500,
        frequency: 8,
        duration: 12,
        color: '#3b82f6',
        schedule: { start: 10, end: 22 }
      },
      {
        id: 'waterheater',
        name: '热水器',
        icon: 'Sunset',
        power: 2000,
        frequency: 8,
        duration: 2,
        color: '#ef4444',
        schedule: { start: 8, end: 10 }
      },
      {
        id: 'washingmachine',
        name: '洗衣机',
        icon: 'Refrigerator',
        power: 500,
        frequency: 4,
        duration: 2,
        color: '#22c55e',
        schedule: { start: 9, end: 11 }
      },
      {
        id: 'dishwasher',
        name: '洗碗机',
        icon: 'Dish',
        power: 1200,
        frequency: 6,
        duration: 1.5,
        color: '#8b5cf6',
        schedule: { start: 19, end: 20.5 }
      },
      {
        id: 'electriccar',
        name: '电动汽车',
        icon: 'Van',
        power: 3500,
        frequency: 8,
        duration: 4,
        color: '#f59e0b',
        schedule: { start: 1, end: 5 }
      }
    ]
  }
]

export const budgetConfig = {
  monthlyBudget: 500,
  warningThreshold: 0.8,
  dangerThreshold: 0.95
}

export const defaultConfig = {
  currentPricePlan: 'residential',
  currentTemplate: null,
  monthlyBudget: 500,
  warningThreshold: 0.8,
  dangerThreshold: 0.95
}

export function getPricePlanById(planId) {
  return electricityPricePlans.find(p => p.id === planId) || electricityPricePlans[0]
}

export function getDefaultPricePlan() {
  return electricityPricePlans.find(p => p.isDefault) || electricityPricePlans[0]
}

export function getTemplateById(templateId) {
  return usageTemplates.find(t => t.id === templateId)
}

export function calculateConflictDevices(devices) {
  const conflicts = []
  
  for (let i = 0; i < devices.length; i++) {
    for (let j = i + 1; j < devices.length; j++) {
      const device1 = devices[i]
      const device2 = devices[j]
      
      const schedule1 = device1.schedule
      const schedule2 = device2.schedule
      
      const hasOverlap = !(schedule1.end <= schedule2.start || schedule2.end <= schedule1.start)
      
      if (hasOverlap) {
        const overlapStart = Math.max(schedule1.start, schedule2.start)
        const overlapEnd = Math.min(schedule1.end, schedule2.end)
        const overlapDuration = overlapEnd - overlapStart
        
        conflicts.push({
          device1: { ...device1 },
          device2: { ...device2 },
          overlap: {
            start: overlapStart,
            end: overlapEnd,
            duration: overlapDuration
          },
          totalPower: device1.power + device2.power
        })
      }
    }
  }
  
  return conflicts
}

export function checkBudgetStatus(totalCost, monthlyBudget) {
  const ratio = totalCost / monthlyBudget
  
  if (ratio >= budgetConfig.dangerThreshold) {
    return { status: 'danger', ratio, message: '已接近或超过月度预算！' }
  } else if (ratio >= budgetConfig.warningThreshold) {
    return { status: 'warning', ratio, message: '已接近月度预算警告线' }
  }
  return { status: 'safe', ratio, message: '在预算范围内' }
}
