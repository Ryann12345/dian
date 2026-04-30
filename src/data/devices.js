export const defaultDevices = [
  {
    id: 'aircon',
    name: '空调',
    icon: 'ColdDrink',
    power: 1500,
    frequency: 30,
    duration: 8,
    color: '#3b82f6',
    schedule: { start: 12, end: 20 }
  },
  {
    id: 'waterheater',
    name: '热水器',
    icon: 'Sunset',
    power: 2000,
    frequency: 30,
    duration: 2,
    color: '#ef4444',
    schedule: { start: 18, end: 20 }
  },
  {
    id: 'washingmachine',
    name: '洗衣机',
    icon: 'Refrigerator',
    power: 500,
    frequency: 30,
    duration: 1.5,
    color: '#22c55e',
    schedule: { start: 8, end: 9.5 }
  },
  {
    id: 'dishwasher',
    name: '洗碗机',
    icon: 'Dish',
    power: 1200,
    frequency: 30,
    duration: 1,
    color: '#8b5cf6',
    schedule: { start: 19, end: 20 }
  },
  {
    id: 'electriccar',
    name: '电动汽车',
    icon: 'Van',
    power: 3500,
    frequency: 30,
    duration: 6,
    color: '#f59e0b',
    schedule: { start: 0, end: 6 }
  }
]

export const electricityPrices = {
  peak: { label: '峰时', price: 0.95, color: '#ef4444', ranges: [[8, 11], [18, 22]] },
  flat: { label: '平时', price: 0.55, color: '#eab308', ranges: [[11, 18], [22, 24]] },
  valley: { label: '谷时', price: 0.30, color: '#22c55e', ranges: [[0, 8]] }
}

export function getPeriodOfHour(hour) {
  const h = hour % 24
  for (const [key, period] of Object.entries(electricityPrices)) {
    for (const [start, end] of period.ranges) {
      if (h >= start && h < end) {
        return { key, ...period }
      }
    }
  }
  return { key: 'valley', ...electricityPrices.valley }
}

export function calculateCost(device, schedule = null) {
  const sch = schedule || device.schedule
  let totalCost = 0
  let totalKwh = 0
  const breakdown = { peak: { cost: 0, kwh: 0 }, flat: { cost: 0, kwh: 0 }, valley: { cost: 0, kwh: 0 } }
  
  const powerKw = device.power / 1000
  const frequencyMultiplier = device.frequency
  
  let currentHour = sch.start
  const endHour = sch.end
  
  while (currentHour < endHour) {
    const nextWholeHour = Math.ceil(currentHour)
    const segmentEnd = Math.min(nextWholeHour, endHour)
    const hoursInSegment = segmentEnd - currentHour
    
    if (hoursInSegment <= 0) break
    
    const period = getPeriodOfHour(currentHour)
    const kwhInSegment = powerKw * hoursInSegment * frequencyMultiplier
    const costInSegment = kwhInSegment * period.price
    
    totalKwh += kwhInSegment
    totalCost += costInSegment
    breakdown[period.key].kwh += kwhInSegment
    breakdown[period.key].cost += costInSegment
    
    currentHour = segmentEnd
  }
  
  return {
    totalCost: Math.round(totalCost * 100) / 100,
    totalKwh: Math.round(totalKwh * 100) / 100,
    breakdown
  }
}

export function findOptimalSchedule(device) {
  const duration = device.duration
  const powerKw = device.power / 1000
  const frequencyMultiplier = device.frequency
  
  let bestSchedule = null
  let lowestCost = Infinity
  
  for (let start = 0; start <= 24 - duration; start += 0.5) {
    const schedule = { start, end: start + duration }
    const cost = calculateCost(device, schedule)
    
    if (cost.totalCost < lowestCost) {
      lowestCost = cost.totalCost
      bestSchedule = { ...schedule, cost }
    }
  }
  
  return bestSchedule
}
