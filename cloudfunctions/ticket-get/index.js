const cloud = require('wx-server-sdk')
cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV })

const db = cloud.database()
const COLL = 'cs_tickets'

exports.main = async (event) => {
  const { id } = event
  if (!id) {
    return { code: 400, error: '缺少 id 参数' }
  }
  try {
    const res = await db.collection(COLL).where({ id }).get()
    const ticket = res.data && res.data[0] ? res.data[0] : null
    return { code: 0, data: ticket }
  } catch (e) {
    console.error('[ticket-get] error:', e)
    return { code: 500, error: e.errMsg || e.message || 'unknown' }
  }
}
