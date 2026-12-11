// 数据访问层（Facade）—— v2 云函数代理版
// 所有写操作走 wx.cloud.callFunction，云函数负责：
//   1) DB 读写（云函数端是管理员权限，不受集合权限限制）
//   2) 种子数据兜底（ticket-list 首次 count=0 时种入）
//   3) openid 从 cloud.getWXContext() 拿（后续 #21 隔离用）

// ==== 静态常量（不进云函数）====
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

// ==== callFunction 封装 ====
/**
 * 调云函数，统一解析 { code, data | error } 结构
 * 云函数不可用 / code !== 0 时 throw，禁止静默
 */
async function call(name, data) {
  // #ifdef MP-WEIXIN
  if (typeof wx === 'undefined' || !wx.cloud) {
    throw new Error('[CloudBase] wx.cloud 不可用，请在微信开发者工具开启云开发')
  }
  let res
  try {
    res = await wx.cloud.callFunction({ name, data })
  } catch (e) {
    console.error(`[api.js] callFunction(${name}) 网络/调用失败:`, e)
    throw new Error(`[云函数 ${name}] 调用失败: ${e.errMsg || e.message}`)
  }
  const result = res && res.result
  if (!result) {
    throw new Error(`[云函数 ${name}] 返回为空`)
  }
  if (result.code !== 0) {
    // 让 Error 对象带上 code，前端可以 catch 后 e.code === 409 区分幂等拦截等
    const err = new Error(result.error || `[云函数 ${name}] code=${result.code}`)
    err.code = result.code
    if (result.duplicateId) err.duplicateId = result.duplicateId
    throw err
  }
  return result.data
  // #endif

  // #ifndef MP-WEIXIN
  throw new Error('[CloudBase] 云函数仅在微信小程序端可用')
  // #endif
}

// ==== 对外接口 ====

export function getMember() {
  return SEED_MEMBER
}

export function getBanner() {
  return SEED_BANNER
}

export async function listTickets() {
  return call('ticket-list')
}

export async function getTicket(id) {
  return call('ticket-get', { id })
}

export async function createTicket(data) {
  return call('ticket-create', {
    title: data.title,
    category: data.category,
    priority: data.priority,
    description: data.description,
    contact: data.contact
  })
}

export async function cancelTicket(id) {
  return call('ticket-cancel', { id })
}

export default {
  getMember,
  getBanner,
  listTickets,
  getTicket,
  createTicket,
  cancelTicket
}
