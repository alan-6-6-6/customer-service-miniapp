const cloud = require('wx-server-sdk')
cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV })

const db = cloud.database()
const _ = db.command
const COLL = 'cs_tickets'

// v1.5 种子数据（首次云函数启动时种入，兜底）
const SEED_TICKETS = [
  {
    id: 'T20261210001',
    title: '会员登录异常',
    category: '账户问题',
    priority: 'high',
    status: 'pending',
    description: '用手机号验证码登录时一直提示"系统繁忙"，已尝试 3 次。',
    contact: '138****8888',
    createdAt: '2026-12-10 15:22',
    updatedAt: '2026-12-10 15:22'
  },
  {
    id: 'T20261209003',
    title: '订单无法支付',
    category: '支付问题',
    priority: 'medium',
    status: 'resolved',
    description: '下单后点击微信支付没有反应，等待 5 分钟后自动关闭。',
    contact: '138****8888',
    createdAt: '2026-12-09 09:10',
    updatedAt: '2026-12-09 11:30'
  },
  {
    id: 'T20261208012',
    title: '发票抬头修改',
    category: '其他',
    priority: 'low',
    status: 'pending',
    description: '订单 T20261205007 的发票抬头需要从"北京科技公司"改为"上海科技公司"。',
    contact: '138****8888',
    createdAt: '2026-12-08 20:15',
    updatedAt: '2026-12-08 20:15'
  }
]

// 确保集合存在且有种子（种子不带 userId，视为"公共示例"）
async function ensureSeeded() {
  try {
    const { total } = await db.collection(COLL).count()
    if (total === 0) {
      for (const t of SEED_TICKETS) {
        await db.collection(COLL).add({ data: t })
      }
      console.log('[ticket-list] 种子数据已种入 cs_tickets（无 userId，视为公共示例）')
    }
  } catch (e) {
    console.warn('[ticket-list] 种子检查跳过:', e.errMsg || e.message)
  }
}

exports.main = async () => {
  try {
    await ensureSeeded()
    const openid = cloud.getWXContext().OPENID

    // 隔离策略：
    //   ① userId === 当前 openid 的工单（自己创建的）
    //   ② userId 字段不存在的工单（v1.5 历史数据 + 种子，兼容过渡）
    // 注意：ticket-get / ticket-cancel 对 userId 不存在的工单是 403，
    //       只有 list 让用户能"看到"它们，不能操作。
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
