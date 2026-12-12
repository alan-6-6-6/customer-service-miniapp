const cloud = require('wx-server-sdk')
cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV })

const db = cloud.database()
const _ = db.command
const COLL = 'cs_tickets'

// 把各种 updatedAt 格式统一 parse 成时间戳（毫秒）
// 兼容 4 种输入：
//   1) 数字时间戳（Date.now()，PR #39 后新工单）
//   2) Date 对象（MongoDB BSON Date，CloudBase SDK 返回的 Date 实例）
//   3) ISO Z 字符串 "2026-12-12T07:53:00.000Z"
//   4) v1 历史 UTC 格式化字符串 "2026-12-12 07:53"（无 T/Z，需补 +8h）
const CN_OFFSET_MS = 8 * 60 * 60 * 1000
function toTs(val) {
  if (val == null) return 0
  // 类型 1：数字时间戳
  if (typeof val === 'number') return val
  // 类型 2：MongoDB BSON Date 对象（typeof === 'object'）
  if (val instanceof Date) return val.getTime()
  // 类型 3/4：字符串
  if (typeof val === 'string') {
    if (/[TZ]/.test(val)) {
      const t = Date.parse(val)
      if (!isNaN(t)) return t
    }
    // v1 历史 "YYYY-MM-DD HH:mm"（UTC 字符串，补 +8h）
    const m = val.match(/^(\d{4})-(\d{1,2})-(\d{1,2})[T ](\d{1,2}):(\d{1,2})/)
    if (m) {
      const utcTs = Date.UTC(+m[1], +m[2] - 1, +m[3], +m[4], +m[5])
      return utcTs + CN_OFFSET_MS
    }
    const t = Date.parse(val)
    if (!isNaN(t)) return t
  }
  // 其他（比如 ObjectId 里带时间）→ 0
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

    // 诊断日志：每条工单的时间类型 + parse 结果（用于定位排序 bug）
    tickets.forEach(t => {
      const raw = t.updatedAt ?? t.createdAt ?? '(none)'
      const type = raw instanceof Date ? 'Date' : typeof raw
      console.warn('[ticket-list] ts-diagnostic:',
        'type=' + type,
        'raw=' + (typeof raw === 'string' ? raw.substring(0, 24) : String(raw)),
        '→ _ts=' + t._ts,
        'id=' + t.id)
    })

    tickets.sort((a, b) => b._ts - a._ts)
    tickets.forEach(t => delete t._ts)

    return { code: 0, data: tickets }
  } catch (e) {
    console.error('[ticket-list] error:', e.errMsg || e.message || 'unknown')
    return { code: 500, error: e.errMsg || e.message || 'unknown' }
  }
}
