const cloud = require('wx-server-sdk')
cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV })

const db = cloud.database()
const _ = db.command
const COLL = 'cs_tickets'

// 把各种 updatedAt 格式统一 parse 成时间戳（毫秒）
// 兼容三种输入（PR #39 后新工单、PR #39 前历史工单）：
//   1) 数字时间戳（Date.now()，PR #39 新工单）
//   2) ISO Z 字符串 "2026-12-12T07:53:00.000Z"
//   3) v1 历史 UTC 格式化字符串 "2026-12-12 07:53"（无 T/Z，需补 +8h）
const CN_OFFSET_MS = 8 * 60 * 60 * 1000
function toTs(val) {
  if (val == null) return 0
  if (typeof val === 'number') return val
  if (typeof val === 'string') {
    // ISO 格式：让 Node.js 原生解析
    if (/[TZ]/.test(val)) {
      const t = Date.parse(val)
      if (!isNaN(t)) return t
    }
    // v1 历史 "YYYY-MM-DD HH:mm"（UTC 字符串，要补 +8h 才能和时间戳在同一基准比较）
    const m = val.match(/^(\d{4})-(\d{1,2})-(\d{1,2})[T ](\d{1,2}):(\d{1,2})/)
    if (m) {
      // 先当 UTC 解析，再加 8h → 北京时间时间戳
      const utcTs = Date.UTC(+m[1], +m[2] - 1, +m[3], +m[4], +m[5])
      return utcTs + CN_OFFSET_MS
    }
    // 兜底：让 Date 尝试
    const t = Date.parse(val)
    if (!isNaN(t)) return t
  }
  return 0
}

exports.main = async () => {
  try {
    const openid = cloud.getWXContext().OPENID

    // 隔离策略：自己创建的 + 历史无 userId 数据
    const where = _.or([
      { userId: openid },
      { userId: _.exists(false) }
    ])

    const res = await db.collection(COLL)
      .where(where)
      .limit(100)   // 先拉全量，内存排序（混合类型 MongoDB orderBy 失效）
      .get()

    // 内存统一 parse + 时间倒序
    const tickets = (res.data || []).map(t => ({
      ...t,
      _ts: toTs(t.updatedAt || t.createdAt || 0)
    }))
    tickets.sort((a, b) => b._ts - a._ts)
    tickets.forEach(t => delete t._ts)

    return { code: 0, data: tickets }
  } catch (e) {
    console.error('[ticket-list] error:', e.errMsg || e.message || 'unknown')
    return { code: 500, error: e.errMsg || e.message || 'unknown' }
  }
}
