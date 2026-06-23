/**
 * 点评分数计算引擎 (前端版本)
 *
 * 新旧规则合并版 (2026-06-17 起):
 * - 6月17日之前(旧数据): 优=3分, 良=1分, 中=-1分, 差=-3分
 * - 6月17日及之后(新数据): 优=5分, 良=4分, 中=3分, 差=1分
 * - 旧数据用旧公式 + 新数据用新公式 → 按加权总数加权平均合并
 */

// 新旧规则分界日期
export const CUTOFF_DATE = '2026-06-17'

// 180天点评 >= 50 时使用的权重表 (18个周期)
export const WEIGHT_TABLE_180 = [
  [100],
  [58.60, 41.40],
  [43.80, 30.90, 25.30],
  [35.90, 25.40, 20.80, 17.90],
  [30.90, 21.90, 17.90, 15.50, 13.80],
  [27.50, 19.40, 15.90, 13.70, 12.40, 11.10],
  [24.90, 17.60, 14.40, 12.40, 11.20, 10.10, 9.40],
  [22.80, 16.20, 13.20, 11.40, 10.30, 9.30, 8.60, 8.20],
  [21.20, 15.00, 12.30, 10.60, 9.50, 8.60, 8.00, 7.60, 7.20],
  [19.90, 14.10, 11.50, 9.90, 8.90, 8.10, 7.50, 7.10, 6.70, 6.30],
  [18.80, 13.30, 10.90, 9.40, 8.40, 7.60, 7.10, 6.70, 6.30, 5.90, 5.60],
  [17.80, 12.60, 10.30, 8.90, 8.00, 7.30, 6.70, 6.40, 6.00, 5.60, 5.30, 5.10],
  [17.00, 12.00, 9.80, 8.50, 7.60, 6.90, 6.40, 6.10, 5.70, 5.30, 5.10, 4.80, 4.80],
  [16.20, 11.50, 9.40, 8.10, 7.30, 6.60, 6.10, 5.80, 5.50, 5.10, 4.90, 4.60, 4.50, 4.40],
  [15.60, 11.00, 9.00, 7.80, 7.00, 6.30, 5.90, 5.60, 5.20, 4.90, 4.70, 4.50, 4.30, 4.10, 4.10],
  [15.00, 10.60, 8.70, 7.50, 6.80, 6.10, 5.70, 5.40, 5.00, 4.70, 4.50, 4.30, 4.20, 4.00, 3.90, 3.60],
  [14.50, 10.20, 8.40, 7.20, 6.50, 5.90, 5.50, 5.20, 4.90, 4.60, 4.30, 4.10, 4.00, 3.80, 3.70, 3.60, 3.60],
  [14.00, 9.90, 8.10, 7.00, 6.30, 5.70, 5.30, 5.00, 4.70, 4.40, 4.20, 4.00, 3.90, 3.70, 3.60, 3.50, 3.40, 3.30],
]

// 180天点评 < 50 时使用的权重表 (19个周期, 含181-360天)
export const WEIGHT_TABLE_360 = [
  [100],
  [58.60, 41.40],
  [43.80, 30.90, 25.30],
  [35.90, 25.40, 17.90, 17.90],
  [30.90, 21.90, 17.90, 15.50, 13.80],
  [27.50, 19.40, 15.90, 13.70, 12.40, 11.10],
  [24.90, 17.60, 14.40, 12.40, 11.20, 10.10, 9.40],
  [22.80, 16.20, 13.20, 11.40, 10.30, 9.30, 8.60, 8.20],
  [21.20, 15.00, 12.30, 10.60, 9.50, 8.60, 8.00, 7.60, 7.20],
  [19.90, 14.10, 11.50, 9.90, 8.90, 8.10, 7.50, 7.10, 6.70, 6.30],
  [18.80, 13.30, 10.90, 9.40, 8.40, 7.60, 7.10, 6.70, 6.30, 5.90, 5.60],
  [17.80, 12.60, 10.30, 8.90, 8.00, 7.30, 6.70, 6.40, 6.00, 5.60, 5.30, 5.10],
  [17.00, 12.00, 9.80, 8.50, 7.60, 6.90, 6.40, 6.10, 5.70, 5.30, 5.10, 4.80, 4.80],
  [16.20, 11.50, 9.40, 8.10, 7.30, 6.60, 6.10, 5.80, 5.50, 5.10, 4.90, 4.60, 4.50, 4.40],
  [15.60, 11.00, 9.00, 7.80, 7.00, 6.30, 5.90, 5.60, 5.20, 4.90, 4.70, 4.50, 4.30, 4.10, 4.10],
  [15.00, 10.60, 8.70, 7.50, 6.80, 6.10, 5.70, 5.40, 5.00, 4.70, 4.50, 4.30, 4.20, 4.00, 3.90, 3.60],
  [14.50, 10.20, 8.40, 7.20, 6.50, 5.90, 5.50, 5.20, 4.90, 4.60, 4.30, 4.10, 4.00, 3.80, 3.70, 3.60, 3.60],
  [14.00, 9.90, 8.10, 7.00, 6.30, 5.70, 5.30, 5.00, 4.70, 4.40, 4.20, 4.00, 3.90, 3.70, 3.60, 3.50, 3.40, 3.30],
  [13.60, 9.60, 7.80, 6.80, 6.10, 5.50, 5.10, 4.80, 4.50, 4.30, 4.10, 3.90, 3.80, 3.60, 3.50, 3.40, 3.30, 3.20, 3.10],
]

export function getWeightRow(daysSinceOpening, totalReviews180) {
  let periodIndex = Math.floor((daysSinceOpening - 1) / 10)
  if (daysSinceOpening <= 0) periodIndex = 0

  const useExtended = daysSinceOpening > 180 && totalReviews180 < 50
  const table = useExtended ? WEIGHT_TABLE_360 : WEIGHT_TABLE_180
  const maxIndex = table.length - 1

  if (periodIndex > maxIndex) periodIndex = maxIndex

  return {
    weights: table[periodIndex],
    useExtended,
    periodCount: table[periodIndex].length,
  }
}

export function calculateWeightedSums(reviewRows, weights, referenceDate) {
  let a = 0, b = 0, c = 0, d = 0
  let totalRaw = 0

  const refTime = new Date(referenceDate)
  refTime.setHours(0, 0, 0, 0)

  for (const row of reviewRows) {
    const reviewDate = new Date(row.review_date || row.date)
    reviewDate.setHours(0, 0, 0, 0)

    const daysAgo = Math.floor((refTime - reviewDate) / (1000 * 60 * 60 * 24))
    if (daysAgo < 0) continue

    const periodIdx = Math.floor(daysAgo / 10)
    if (periodIdx >= weights.length) continue

    const weight = weights[periodIdx] / 100
    const exc = Number(row.excellent) || 0
    const gd = Number(row.good) || 0
    const fr = Number(row.fair) || 0
    const pr = Number(row.poor) || 0

    a += exc * weight
    b += gd * weight
    c += fr * weight
    d += pr * weight
    totalRaw += exc + gd + fr + pr
  }

  return { a, b, c, d, totalRaw }
}

/**
 * 旧公式: 5 * (3a + b - c - 3d) / [3 * (a + b + c + d)]
 * 用于 6月17日之前的历史数据
 * @returns {number|null} 分数 (0-5), 无数据时返回 null
 */
export function calculateOldScore(a, b, c, d) {
  const denominator = 3 * (a + b + c + d)
  if (denominator === 0) return null

  const numerator = 5 * (3 * a + b - c - 3 * d)
  let score = numerator / denominator
  score = Math.max(0, Math.min(5, score))
  return Math.round(score * 10000) / 10000
}

/**
 * 新公式: (5a + 4b + 3c + d) / (a + b + c + d)
 * 用于 6月17日及之后的新数据
 * @returns {number|null} 分数 (0-5), 无数据时返回 null
 */
export function calculateNewScore(a, b, c, d) {
  const denominator = a + b + c + d
  if (denominator === 0) return null

  const score = (5 * a + 4 * b + 3 * c + d) / denominator
  return Math.max(0, Math.min(5, Math.round(score * 10000) / 10000))
}

/**
 * 计算最终分数 (旧公式, 向后兼容)
 * 公式: 5 * (3a + b - c - 3d) / [3 * (a + b + c + d)]
 * @returns {number|null} 分数 (0-5), 无数据时返回 null
 */
export function calculateScore(a, b, c, d) {
  return calculateOldScore(a, b, c, d)
}

/**
 * 合并评分: 旧数据(旧公式) + 新数据(新公式) → 按加权总数加权平均
 *
 * 逻辑:
 * 1. 将点评数据按分界日期(CUTOFF_DATE)分为旧数据和新数据
 * 2. 分别计算各自的加权总和 (a,b,c,d)
 * 3. 旧数据用旧公式算分, 新数据用新公式算分
 * 4. 按各自的加权总数 (a+b+c+d) 加权平均得到最终分
 *
 * @param {Array} reviewRows - 点评数据数组，每项含 review_date/date, excellent, good, fair, poor
 * @param {number[]} weights - 权重数组
 * @param {Date|string} referenceDate - 参考日期
 * @param {string} [cutoffDate=CUTOFF_DATE] - 新旧分界日期 (YYYY-MM-DD)
 * @returns {{ score: number|null, oldScore: number|null, newScore: number|null, oldWeighted: number, newWeighted: number, totalRaw: number }}
 */
export function calculateCombinedScore(reviewRows, weights, referenceDate, cutoffDate = CUTOFF_DATE) {
  // 分割数据
  const oldRows = []
  const newRows = []
  for (const row of reviewRows) {
    const d = row.review_date || row.date
    if (d < cutoffDate) {
      oldRows.push(row)
    } else {
      newRows.push(row)
    }
  }

  // 计算旧数据的加权总和 (用相同的时间权重)
  const oldSums = calculateWeightedSums(oldRows, weights, referenceDate)
  // 计算新数据的加权总和
  const newSums = calculateWeightedSums(newRows, weights, referenceDate)

  // 旧数据用旧公式
  const oldScore = calculateOldScore(oldSums.a, oldSums.b, oldSums.c, oldSums.d)
  // 新数据用新公式
  const newScore = calculateNewScore(newSums.a, newSums.b, newSums.c, newSums.d)

  // 各自的加权总数作为权重
  const oldWeighted = oldSums.a + oldSums.b + oldSums.c + oldSums.d
  const newWeighted = newSums.a + newSums.b + newSums.c + newSums.d
  const totalWeighted = oldWeighted + newWeighted

  let score = null
  if (totalWeighted > 0) {
    const oldVal = oldScore !== null ? oldScore * oldWeighted : 0
    const newVal = newScore !== null ? newScore * newWeighted : 0
    score = Math.round((oldVal + newVal) / totalWeighted * 10000) / 10000
  }

  return {
    score,
    oldScore,
    newScore,
    oldWeighted,
    newWeighted,
    totalRaw: oldSums.totalRaw + newSums.totalRaw,
  }
}

/**
 * 根据分数获取桃心星级
 * @param {number|null} score - 评分 (0-5)
 * @returns {string|null} 桃心星级, 如 "5♥", "4.5♥", 无数据返回 null
 */
export function getStarLevel(score) {
  if (score === null || score === undefined) return null
  if (score <= 3.6) return '3♥'
  if (score <= 4.0) return '3.5♥'
  if (score <= 4.3) return '4♥'
  if (score <= 4.6) return '4.5♥'
  return '5♥'
}

export function calculateNeededExcellent(a, b, c, d, targetScore, latestWeight) {
  if (targetScore >= 5) return null
  if (targetScore <= 0) return 0

  const w = latestWeight / 100
  const S = targetScore
  const total = a + b + c + d

  const denom = w * (15 - 3 * S)
  if (denom <= 0) return null

  const x = (3 * S * total - 5 * (3 * a + b - c - 3 * d)) / denom
  if (x <= 0) return 0
  return Math.ceil(x)
}
