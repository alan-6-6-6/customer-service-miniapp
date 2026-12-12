// DEPLOY_MARK: fix/40-ticket-list-sort PR#41-patched
const cloud = require('wx-server-sdk')
cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV })

const db = cloud.database()
const _ = db.command
const COLL = 'cs_tickets'

const CN_OFFSET_MS = 8 * 60 * 60 * 1000

// 统一把 updatedAt 转成时间戳（毫秒）
// 兼容 4 种类型：number / Date / ISO字符串 / v1历史UTC字符串
function toTs(val) {
  if (val == null) return 0
  if (typeof val === 'number') return val
  if (val instanceof Date) return val.getTime()
  if (typeof val === 'string') {
    if (/[TZ]/.test(val)) {
      const t = Date.parse(val)
      if (!isNaN(t)) return t
    }
    const m = val.match(/^(\d{4})-(\d{1,2})-(\d{1,2})[T ](\d{1,2}):(\d{1,2})/)
    if (m) {
      const utcTs = Date.UTC(+m[1], +m[2] - 1, +m[3], +m[4], +m[5])
      return utcTs + CN_OFFSET_MS
    }
    const t = Date.parse(val)
    if (!isNaN(t)) return t
  }
  return 0
}

exports.main = async () => {
  console.log('[ticket-list] DEPLOY_MARK: PR#41-patched fix/40-ticket-list-sort')
  try {
    const openid = cloud.getWXContext().OPENID
    console.log('[ticket-list] openid prefix:', String(openid || '').substring(0, 6))

    const where = _.or([
      { userId: openid },
      { userId: _.exists(false) }
    ])

    const res = await db.collection(COLL)
      .where(where)
      .limit(100)
      .get()

    const rawTickets = res.data || []
    console.log('[ticket-list] DB returned', rawTickets.length, 'tickets')

    // 统一 parse 时间戳 + 排序
    const tickets = rawTickets.map(t => {
      const rawTime = t.updatedAt || t.createdAt
      const type = rawTime instanceof Date ? 'Date' : typeof rawTime
      const ts = toTs(rawTime)
      console.warn('[ticket-list] ts-diagnostic',
        'id=' + t.id,
        'type=' + type,
        'raw=' + (typeof rawTime === 'string' ? rawTime.substring(0, 24) : String(rawTime).substring(0, 30)),
        '→ ts=' + ts)
      return { ...t, _ts: ts }
    })

    tickets.sort((a, b) => b._ts - a._ts)
    tickets.forEach(t => delete t._ts)

    console.log('[ticket-list] sorted first 3 ids:',
      tickets.slice(0, 3).map(t => t.id + '(ts=' + toTs(t.updatedAt || t.createdAt) + ')').join(', '))

    return { code: 0, data: tickets, _sortVersion: 41 }
  } catch (e) {
    console.error('[ticket-list] ⚠️ SORT_FALLBACK triggered:', e && (e.errMsg || e.message || String(e)))
    return { code: 500, error: e.errMsg || e.message || 'unknown', _sortVersion: 41 }
  }
}
