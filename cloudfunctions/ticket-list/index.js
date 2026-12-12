const cloud = require('wx-server-sdk')
cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV })

const db = cloud.database()
const _ = db.command
const COLL = 'cs_tickets'

// 统一把 updatedAt 转成 UTC 毫秒时间戳（用于排序基准）
// 兼容 4 种类型：
//   number 时间戳      → 直接用（本来就是 UTC 毫秒）
//   Date 对象           → getTime()（本来就是 UTC 毫秒）
//   ISO Z 字符串        → Date.parse()（本来就是 UTC 毫秒）
//   v1 历史 "YYYY-MM-DD HH:mm" → 按 UTC 解析（这个字符串本身就是 UTC 时间表示，
//                                   v1 云函数在 UTC 时区 getHours 拼的，不要再补 8h！）
function toTs(val) {
  if (val == null) return 0
  if (typeof val === 'number') return val
  if (val instanceof Date) return val.getTime()
  if (typeof val === 'string') {
    if (/[TZ]/.test(val)) {
      const t = Date.parse(val)
      if (!isNaN(t)) return t
    }
    // v1 历史字符串 → 按 UTC 解析，不加偏移！
    const m = val.match(/^(\d{4})-(\d{1,2})-(\d{1,2})[T ](\d{1,2}):(\d{1,2})/)
    if (m) {
      return Date.UTC(+m[1], +m[2] - 1, +m[3], +m[4], +m[5])
    }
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

    // 不使用 MongoDB orderBy —— Number/String 混合类型排序失效，
    // 先拉全量，内存统一 parse 成 UTC 毫秒时间戳再排序
    const res = await db.collection(COLL)
      .where(where)
      .limit(100)
      .get()

    const tickets = (res.data || []).map(t => ({
      ...t,
      _ts: toTs(t.updatedAt || t.createdAt || 0)
    }))
    tickets.sort((a, b) => b._ts - a._ts)
    tickets.forEach(t => delete t._ts)

    return { code: 0, data: tickets }
  } catch (e) {
    console.error('[ticket-list] error:', e && (e.errMsg || e.message || String(e)))
    return { code: 500, error: e.errMsg || e.message || 'unknown' }
  }
}
