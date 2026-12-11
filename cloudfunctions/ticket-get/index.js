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
    const openid = cloud.getWXContext().OPENID

    // 严格隔离：必须同时匹配 id 和 userId
    // 注意：userId 不存在的旧工单/种子 —— where 匹配不到 → 返回 null
    //       前端看到"工单不存在"是合理降级，比泄露"这个工单存在但不属于你"安全
    const res = await db.collection(COLL).where({ id, userId: openid }).get()
    const ticket = res.data && res.data[0] ? res.data[0] : null
    return { code: 0, data: ticket }
  } catch (e) {
    console.error('[ticket-get] error:', e)
    return { code: 500, error: e.errMsg || e.message || 'unknown' }
  }
}
