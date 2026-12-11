// 数据访问层（Facade）
// 页面只能 import 此文件，不直接碰 storage / wx.cloud
//
// 当前实现：本地 storage（wx.setStorageSync / wx.getStorageSync）
// v2 切换 CloudBase 时：仅修改本文件内部实现，页面代码零改动

// ==== storage keys ====
const KEY_TICKETS = 'cs_tickets'
const KEY_MEMBER = 'cs_member'
const KEY_BANNER = 'cs_banner'

// ==== 种子数据 ====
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

// ==== storage 读写封装 ====
function storageGet(key) {
  // #ifdef MP-WEIXIN
  try { return wx.getStorageSync(key) } catch (e) { return null }
  // #endif
  // #ifndef MP-WEIXIN
  try { return JSON.parse(localStorage.getItem(key) || 'null') } catch (e) { return null }
  // #endif
}

function storageSet(key, value) {
  // #ifdef MP-WEIXIN
  try { wx.setStorageSync(key, value) } catch (e) {}
  // #endif
  // #ifndef MP-WEIXIN
  try { localStorage.setItem(key, JSON.stringify(value)) } catch (e) {}
  // #endif
}

function seedIfEmpty(key, seed) {
  const existing = storageGet(key)
  if (!existing || (Array.isArray(existing) && existing.length === 0)) {
    storageSet(key, seed)
    return seed
  }
  return existing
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

/** 会员信息（v1 写死） */
export function getMember() {
  return seedIfEmpty(KEY_MEMBER, SEED_MEMBER)
}

/** 公告 Banner（v1 写死） */
export function getBanner() {
  return seedIfEmpty(KEY_BANNER, SEED_BANNER)
}

/** 工单列表，按 updatedAt 倒序 */
export function listTickets() {
  seedIfEmpty(KEY_TICKETS, SEED_TICKETS)
  const list = storageGet(KEY_TICKETS) || []
  return list.slice().sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))
}

/** 单个工单 */
export function getTicket(id) {
  seedIfEmpty(KEY_TICKETS, SEED_TICKETS)
  const list = storageGet(KEY_TICKETS) || []
  return list.find(t => t.id === id) || null
}

/** 创建工单（自动生成 id / createdAt / updatedAt / status=pending） */
export function createTicket(data) {
  seedIfEmpty(KEY_TICKETS, SEED_TICKETS)
  const list = storageGet(KEY_TICKETS) || []
  const now = nowString()
  const ticket = {
    id: nextTicketId(),
    title: data.title.trim(),
    category: data.category,
    priority: data.priority || 'medium',
    status: 'pending',
    description: data.description.trim(),
    contact: data.contact || getMember().phone,
    createdAt: now,
    updatedAt: now
  }
  list.unshift(ticket)
  storageSet(KEY_TICKETS, list)
  return ticket
}

/** 取消工单（status → closed + 更新 updatedAt） */
export function cancelTicket(id) {
  seedIfEmpty(KEY_TICKETS, SEED_TICKETS)
  const list = storageGet(KEY_TICKETS) || []
  const idx = list.findIndex(t => t.id === id)
  if (idx === -1) return null
  list[idx].status = 'closed'
  list[idx].updatedAt = nowString()
  storageSet(KEY_TICKETS, list)
  return list[idx]
}

// Facade default export — 页面统一使用 import api from '@/utils/api.js'
export default {
  getMember,
  getBanner,
  listTickets,
  getTicket,
  createTicket,
  cancelTicket
}
