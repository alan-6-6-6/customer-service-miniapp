const cloud = require('wx-server-sdk')
cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV })

const db = cloud.database()
const _ = db.command
const COLL = 'cs_tickets'

exports.main = async () => {
  try {
    const openid = cloud.getWXContext().OPENID

    // 隔离策略：自己创建的 + 历史无 userId 数据
    // （种子数据已移除，无 userId 的仅为 v1.5 历史遗留）
    const where = _.or([
      { userId: openid },
      { userId: _.exists(false) }
    ])

    const res = await db.collection(COLL)
      .where(where)
      .orderBy('updatedAt', 'desc')
      .limit(100)
      .get()
    return { code: 0, data: res.data || [] }
  } catch (e) {
    console.error('[ticket-list] error:', e)
    return { code: 500, error: e.errMsg || e.message || 'unknown' }
  }
}
