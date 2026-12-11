const cloud = require('wx-server-sdk')
cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV })

const db = cloud.database()
const COLL = 'cs_tickets'

// openid 脱敏：前 6 位 + ***
function redactOpenid(openid) {
  if (!openid) return 'unknown'
  return openid.slice(0, 6) + '***'
}

function nowString() {
  const d = new Date()
  const pad = n => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}`
}

exports.main = async (event) => {
  const { id } = event
  if (!id) {
    return { code: 400, error: '缺少 id 参数' }
  }
  try {
    const openid = cloud.getWXContext().OPENID

    // 先按 id 找到工单
    const findRes = await db.collection(COLL).where({ id }).get()
    if (!findRes.data || findRes.data.length === 0) {
      return { code: 404, error: `工单 ${id} 不存在` }
    }
    const doc = findRes.data[0]

    // 权限校验：只有创建者能取消
    // userId 字段不存在的旧工单（v1.5 历史/种子），任何人都不能取消
    if (doc.userId !== openid) {
      // 安全审计日志：越权尝试必须记录（可追溯），但脱敏 openid
      console.warn('[ticket-cancel] 越权尝试: openid=%s ticketId=%s owner=%s', redactOpenid(openid), id, redactOpenid(doc.userId))
      return { code: 403, error: '无权操作此工单' }
    }

    const now = nowString()
    await db.collection(COLL).doc(doc._id).update({
      data: { status: 'closed', updatedAt: now }
    })
    console.log('[ticket-cancel] ✅ id=%s openid=%s', id, redactOpenid(openid))
    return { code: 0, data: { ...doc, status: 'closed', updatedAt: now } }
  } catch (e) {
    console.error('[ticket-cancel] error:', e.errMsg || e.message || 'unknown')
    return { code: 500, error: e.errMsg || e.message || 'unknown' }
  }
}
