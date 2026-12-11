// 数据访问层（Facade）—— v1.5 bugfix 版
// 关键修复：CloudBase 不可用 / 操作失败时必须 reject/throw，禁止吞异常

// ==== CloudBase 集合名 ====
const COLL_TICKETS = 'cs_tickets'

// ==== 本地标记 ====
const FLAG_SEEDED = 'cs_seeded_v1'

// ==== 种子数据 ====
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

const SEED_MEMBER = {
  name: '王先生',
  phone: '138****8888',
  level: '黄金会员',
  levelCode: 2,
  points: 2680,
  coupons: 3,
  joinedAt: '2025-03-15'
}

const SEED_BANNER = {
  text: '客服在线时间 9:00 - 21:00，节假日照常值班'
}

// ==== db 单例 ====
let _db = null
let _dbReady = false

function getDb() {
  // #ifdef MP-WEIXIN
  if (!_db && typeof wx !== 'undefined' && wx.cloud) {
    try {
      _db = wx.cloud.database()
      _dbReady = true
    } catch (e) {
      console.error('[api.js] wx.cloud.database() 初始化失败:', e)
    }
  }
  // #endif
  return _db
}

/** CloudBase 不可用时抛出明确错误（禁止静默） */
function assertDb() {
  const db = getDb()
  if (!db) {
    throw new Error('[CloudBase] 未初始化，请在微信开发者工具开启云开发并绑定到正确环境')
  }
  return db
}

// ==== 首次种子 ====
async function ensureSeeded() {
  // #ifdef MP-WEIXIN
  try {
    const flag = wx.getStorageSync(FLAG_SEEDED)
    if (flag) return
  } catch (e) {}

  const db = assertDb()
  try {
    const countRes = await db.collection(COLL_TICKETS).count()
    if (countRes.total === 0) {
      for (const t of SEED_TICKETS) {
        await db.collection(COLL_TICKETS).add({ data: t })
      }
      console.log('[api.js] ✅ CloudBase 种子数据已种入 cs_tickets')
    }
    try { wx.setStorageSync(FLAG_SEEDED, true) } catch (e) {}
  } catch (e) {
    console.error('[api.js] ❌ 种子初始化失败:', e)
    // 不 throw 种子失败，但暴露警告
  }
  // #endif
}

// ==== 工具 ====
function nowString() {
  const d = new Date()
  const pad = n => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}`
}

function nextTicketId() {
  const d = new Date()
  const pad = n => String(n).padStart(2, '0')
  const rand = Math.floor(Math.random() * 900 + 100)
  return `T${d.getFullYear()}${pad(d.getMonth() + 1)}${pad(d.getDate())}${rand}`
}

// ==== 对外接口 ====

export function getMember() {
  return SEED_MEMBER
}

export function getBanner() {
  return SEED_BANNER
}

/** 工单列表 — 失败时 throw */
export async function listTickets() {
  await ensureSeeded()
  const db = assertDb()
  const res = await db.collection(COLL_TICKETS)
    .orderBy('updatedAt', 'desc')
    .limit(100)
    .get()
  return res.data || []
}

/** 单个工单 — 失败时 throw */
export async function getTicket(id) {
  await ensureSeeded()
  const db = assertDb()
  const res = await db.collection(COLL_TICKETS).where({ id }).get()
  return res.data && res.data[0] ? res.data[0] : null
}

/** 创建工单 — 写入失败必须 throw，不允许假成功 */
export async function createTicket(data) {
  await ensureSeeded()
  const db = assertDb()

  const now = nowString()
  const ticket = {
    id: nextTicketId(),
    title: data.title.trim(),
    category: data.category,
    priority: data.priority || 'medium',
    status: 'pending',
    description: data.description.trim(),
    contact: data.contact || SEED_MEMBER.phone,
    createdAt: now,
    updatedAt: now
  }

  // 写入 CloudBase —— 失败会 throw，让前端 catch
  const addRes = await db.collection(COLL_TICKETS).add({ data: ticket })
  console.log('[api.js] ✅ 创建工单成功，_id:', addRes._id)

  // 把 _id 也挂到返回对象（前端可能需要）
  ticket._id = addRes._id
  return ticket
}

/** 取消工单 — 失败时 throw */
export async function cancelTicket(id) {
  await ensureSeeded()
  const db = assertDb()
  const now = nowString()

  const findRes = await db.collection(COLL_TICKETS).where({ id }).get()
  if (!findRes.data || findRes.data.length === 0) {
    throw new Error(`工单 ${id} 不存在`)
  }
  const doc = findRes.data[0]
  await db.collection(COLL_TICKETS).doc(doc._id).update({
    data: { status: 'closed', updatedAt: now }
  })
  console.log('[api.js] ✅ 取消工单成功:', id)
  return { ...doc, status: 'closed', updatedAt: now }
}

export default {
  getMember,
  getBanner,
  listTickets,
  getTicket,
  createTicket,
  cancelTicket
}
