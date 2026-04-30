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

export function getPeriodOfHour(hour, prices = electricityPrices) {
  const h = hour % 24
  for (const [key, period] of Object.entries(prices)) {
    for (const [start, end] of period.ranges) {
      if (h >= start && h < end) {
        return { key, ...period }
      }
    }
  }
  return { key: 'valley', ...prices.valley }
}

function calculateSegmentCost(device, schedule, prices, powerKw, frequencyMultiplier) {
  let totalCost = 0
  let totalKwh = 0
  const breakdown = { peak: { cost: 0, kwh: 0 }, flat: { cost: 0, kwh: 0 }, valley: { cost: 0, kwh: 0 } }
  
  let currentHour = schedule.start
  const endHour = schedule.end
  
  console.log('[calculateSegmentCost] Starting calculation:', {
    device: device.name,
    powerKw,
    frequencyMultiplier,
    schedule: { start: currentHour, end: endHour }
  })
  
  while (currentHour < endHour) {
    const currentFloor = Math.floor(currentHour)
    const nextWholeHour = currentFloor + 1
    
    const segmentEnd = Math.min(nextWholeHour, endHour)
    const hoursInSegment = segmentEnd - currentHour
    
    console.log('[calculateSegmentCost] Processing segment:', {
      currentHour,
      nextWholeHour,
      segmentEnd,
      hoursInSegment
    })
    
    if (hoursInSegment <= 0) {
      console.log('[calculateSegmentCost] Zero duration, breaking')
      break
    }
    
    const period = getPeriodOfHour(currentHour, prices)
    
    console.log('[calculateSegmentCost] Period:', {
      hour: currentHour,
      periodKey: period.key,
      periodPrice: period.price
    })
    
    const kwhInSegment = powerKw * hoursInSegment * frequencyMultiplier
    const costInSegment = kwhInSegment * period.price
    
    console.log('[calculateSegmentCost] Cost for this segment:', {
      kwhInSegment,
      costInSegment
    })
    
    totalKwh += kwhInSegment
    totalCost += costInSegment
    breakdown[period.key].kwh += kwhInSegment
    breakdown[period.key].cost += costInSegment
    
    currentHour = segmentEnd
  }
  
  console.log('[calculateSegmentCost] Final result:', {
    totalCost,
    totalKwh,
    breakdown
  })
  
  return { totalCost, totalKwh, breakdown }
}

export function calculateCost(device, schedule = null, prices = electricityPrices) {
  console.log('[calculateCost] Called with:', {
    device: device?.name,
    schedule,
    hasPrices: !!prices,
    pricesKeys: prices ? Object.keys(prices) : null
  })
  
  if (!device) {
    console.log('[calculateCost] No device, returning 0')
    return {
      totalCost: 0,
      totalKwh: 0,
      breakdown: { peak: { cost: 0, kwh: 0 }, flat: { cost: 0, kwh: 0 }, valley: { cost: 0, kwh: 0 } }
    }
  }

  const sch = schedule || device.schedule
  
  console.log('[calculateCost] Schedule:', sch)
  
  if (!sch) {
    console.log('[calculateCost] No schedule, returning 0')
    return {
      totalCost: 0,
      totalKwh: 0,
      breakdown: { peak: { cost: 0, kwh: 0 }, flat: { cost: 0, kwh: 0 }, valley: { cost: 0, kwh: 0 } }
    }
  }

  let totalCost = 0
  let totalKwh = 0
  const breakdown = { peak: { cost: 0, kwh: 0 }, flat: { cost: 0, kwh: 0 }, valley: { cost: 0, kwh: 0 } }
  
  const powerKw = (device.power || 0) / 1000
  const frequencyMultiplier = device.frequency || 30
  
  console.log('[calculateCost] Parameters:', {
    powerKw,
    frequencyMultiplier,
    devicePower: device.power,
    deviceFrequency: device.frequency
  })
  
  const handlesCrossMidnight = sch.end > 24
  
  console.log('[calculateCost] Handles cross midnight:', handlesCrossMidnight)
  
  if (handlesCrossMidnight) {
    const fullDays = Math.floor(sch.end / 24)
    const remainderHours = sch.end % 24
    
    console.log('[calculateCost] Cross midnight calculation:', {
      fullDays,
      remainderHours
    })
    
    const firstDayCost = calculateSegmentCost(device, { start: sch.start, end: 24 }, prices, powerKw, frequencyMultiplier)
    const lastDayCost = calculateSegmentCost(device, { start: 0, end: remainderHours }, prices, powerKw, frequencyMultiplier)
    
    totalCost = firstDayCost.totalCost + lastDayCost.totalCost
    totalKwh = firstDayCost.totalKwh + lastDayCost.totalKwh
    
    breakdown.peak.cost = firstDayCost.breakdown.peak.cost + lastDayCost.breakdown.peak.cost
    breakdown.peak.kwh = firstDayCost.breakdown.peak.kwh + lastDayCost.breakdown.peak.kwh
    breakdown.flat.cost = firstDayCost.breakdown.flat.cost + lastDayCost.breakdown.flat.cost
    breakdown.flat.kwh = firstDayCost.breakdown.flat.kwh + lastDayCost.breakdown.flat.kwh
    breakdown.valley.cost = firstDayCost.breakdown.valley.cost + lastDayCost.breakdown.valley.cost
    breakdown.valley.kwh = firstDayCost.breakdown.valley.kwh + lastDayCost.breakdown.valley.kwh
    
    if (fullDays > 1) {
      const fullDaySchedule = { start: 0, end: 24 }
      const fullDayCost = calculateSegmentCost(device, fullDaySchedule, prices, powerKw, frequencyMultiplier)
      
      totalCost += fullDayCost.totalCost * (fullDays - 1)
      totalKwh += fullDayCost.totalKwh * (fullDays - 1)
      
      breakdown.peak.cost += fullDayCost.breakdown.peak.cost * (fullDays - 1)
      breakdown.peak.kwh += fullDayCost.breakdown.peak.kwh * (fullDays - 1)
      breakdown.flat.cost += fullDayCost.breakdown.flat.cost * (fullDays - 1)
      breakdown.flat.kwh += fullDayCost.breakdown.flat.kwh * (fullDays - 1)
      breakdown.valley.cost += fullDayCost.breakdown.valley.cost * (fullDays - 1)
      breakdown.valley.kwh += fullDayCost.breakdown.valley.kwh * (fullDays - 1)
    }
  } else {
    const result = calculateSegmentCost(device, sch, prices, powerKw, frequencyMultiplier)
    totalCost = result.totalCost
    totalKwh = result.totalKwh
    Object.assign(breakdown, result.breakdown)
  }
  
  const finalResult = {
    totalCost: Math.round(totalCost * 100) / 100,
    totalKwh: Math.round(totalKwh * 100) / 100,
    breakdown: {
      peak: {
        cost: Math.round(breakdown.peak.cost * 100) / 100,
        kwh: Math.round(breakdown.peak.kwh * 100) / 100
      },
      flat: {
        cost: Math.round(breakdown.flat.cost * 100) / 100,
        kwh: Math.round(breakdown.flat.kwh * 100) / 100
      },
      valley: {
        cost: Math.round(breakdown.valley.cost * 100) / 100,
        kwh: Math.round(breakdown.valley.kwh * 100) / 100
      }
    }
  }
  
  console.log('[calculateCost] FINAL RESULT:', finalResult)
  
  return finalResult
}

export function findOptimalSchedule(device, prices = electricityPrices) {
  const duration = device.duration
  const powerKw = device.power / 1000
  const frequencyMultiplier = device.frequency
  
  let bestSchedule = null
  let lowestCost = Infinity
  
  for (let start = 0; start <= 24 - duration; start += 0.5) {
    const schedule = { start, end: start + duration }
    const cost = calculateCost(device, schedule, prices)
    
    if (cost.totalCost < lowestCost) {
      lowestCost = cost.totalCost
      bestSchedule = { ...schedule, cost }
    }
  }
  
  return bestSchedule
}
