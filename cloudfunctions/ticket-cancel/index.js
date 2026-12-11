const cloud = require('wx-server-sdk')
cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV })

const db = cloud.database()
const COLL = 'cs_tickets'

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
    const findRes = await db.collection(COLL).where({ id }).get()
    if (!findRes.data || findRes.data.length === 0) {
      return { code: 404, error: `工单 ${id} 不存在` }
    }
    const doc = findRes.data[0]
    const now = nowString()
    await db.collection(COLL).doc(doc._id).update({
      data: { status: 'closed', updatedAt: now }
    })
    console.log('[ticket-cancel] ✅ id=%s', id)
    return { code: 0, data: { ...doc, status: 'closed', updatedAt: now } }
  } catch (e) {
    console.error('[ticket-cancel] error:', e)
    return { code: 500, error: e.errMsg || e.message || 'unknown' }
  }
}
