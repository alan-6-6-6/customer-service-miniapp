// 数据访问层（Facade）—— v1.5 版
// 页面 import 方式不变：import api from '@/utils/api.js'
//
// v1：内部用本地 storage（同步）
// v1.5：内部用 CloudBase 数据库（异步 Promise）
//
// 对外接口签名不变（getMember/getBanner 仍同步返回常量，
// listTickets/getTicket/createTicket/cancelTicket 现在返回 Promise）

// ==== CloudBase 集合名 ====
const COLL_TICKETS = 'cs_tickets'

// ==== 本地标记：避免每次启动都查 CloudBase ====
const FLAG_SEEDED = 'cs_seeded_v1'

// ==== 种子数据（首次 CloudBase 空时自动种入） ====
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

// ==== 单例 db 引用（MP-WEIXIN 平台）====
let _db = null
function getDb() {
  // #ifdef MP-WEIXIN
  if (!_db && typeof wx !== 'undefined' && wx.cloud) {
    _db = wx.cloud.database()
  }
  // #endif
  return _db
}

// ==== 首次运行种子 ====
async function ensureSeeded() {
  // #ifdef MP-WEIXIN
  try {
    const flag = wx.getStorageSync(FLAG_SEEDED)
    if (flag) return
  } catch (e) {}

  const db = getDb()
  if (!db) return

  try {
    const countRes = await db.collection(COLL_TICKETS).count()
    if (countRes.total === 0) {
      for (const t of SEED_TICKETS) {
        await db.collection(COLL_TICKETS).add({ data: t })
      }
      console.log('[api.js] CloudBase 种子数据已种入 cs_tickets')
    }
    try { wx.setStorageSync(FLAG_SEEDED, true) } catch (e) {}
  } catch (e) {
    console.warn('[api.js] 种子初始化失败（可能集合不存在或权限问题）:', e)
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

/** 会员信息 — 同步常量（v1.5 仍写死） */
export function getMember() {
  return SEED_MEMBER
}

/** 公告 Banner — 同步常量（v1.5 仍写死） */
export function getBanner() {
  return SEED_BANNER
}

/** 工单列表 — Promise，按 updatedAt 倒序（最多 100 条） */
export async function listTickets() {
  await ensureSeeded()
  const db = getDb()
  if (!db) return []
  try {
    const res = await db.collection(COLL_TICKETS)
      .orderBy('updatedAt', 'desc')
      .limit(100)
      .get()
    return res.data || []
  } catch (e) {
    console.warn('[api.js] listTickets 失败:', e)
    return []
  }
}

/** 单个工单 — Promise */
export async function getTicket(id) {
  await ensureSeeded()
  const db = getDb()
  if (!db) return null
  try {
    const res = await db.collection(COLL_TICKETS).where({ id }).get()
    return res.data && res.data[0] ? res.data[0] : null
  } catch (e) {
    console.warn('[api.js] getTicket 失败:', e)
    return null
  }
}

/** 创建工单 — Promise，自动生成 id / createdAt / updatedAt / status=pending */
export async function createTicket(data) {
  await ensureSeeded()
  const db = getDb()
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
  if (db) {
    try {
      await db.collection(COLL_TICKETS).add({ data: ticket })
    } catch (e) {
      console.warn('[api.js] createTicket 写入失败:', e)
    }
  }
  return ticket
}

/** 取消工单 — Promise，status → closed + 更新 updatedAt */
export async function cancelTicket(id) {
  await ensureSeeded()
  const db = getDb()
  const now = nowString()
  if (!db) return null
  try {
    // 先查到原始数据（含 _id）
    const findRes = await db.collection(COLL_TICKETS).where({ id }).get()
    if (!findRes.data || findRes.data.length === 0) return null
    const doc = findRes.data[0]
    await db.collection(COLL_TICKETS).doc(doc._id).update({
      data: { status: 'closed', updatedAt: now }
    })
    return { ...doc, status: 'closed', updatedAt: now }
  } catch (e) {
    console.warn('[api.js] cancelTicket 失败:', e)
    return null
  }
}

// Facade default export
export default {
  getMember,
  getBanner,
  listTickets,
  getTicket,
  createTicket,
  cancelTicket
}
