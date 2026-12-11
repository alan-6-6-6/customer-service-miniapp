// 数据访问层（Facade）—— v2 云函数代理版
// 所有写操作走 wx.cloud.callFunction，云函数负责：
//   1) DB 读写（云函数端是管理员权限，不受集合权限限制）
//   2) openid 从 cloud.getWXContext() 拿
//   3) 图片上传走 wx.cloud.uploadFile（客户端直连云存储）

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

// ==== 云存储上传 ====
/**
 * 上传单张图片到 CloudBase 云存储
 * @param {string} tempFilePath - uni.chooseImage 返回的临时文件路径
 * @returns {Promise<string>} cloud fileID
 */
export function uploadImage(tempFilePath) {
  // #ifdef MP-WEIXIN
  if (typeof wx === 'undefined' || !wx.cloud) {
    throw new Error('[CloudBase] wx.cloud 不可用')
  }
  const ext = (tempFilePath.split('.').pop() || 'jpg').toLowerCase()
  // 云存储路径：tickets/{timestamp}-{rand}.{ext}
  // 不用 openid 前缀（前端拿不到 openid），fileID 本身全局唯一
  const cloudPath = `tickets/${Date.now()}-${Math.floor(Math.random() * 9000 + 1000)}.${ext}`
  return new Promise((resolve, reject) => {
    wx.cloud.uploadFile({
      cloudPath,
      filePath: tempFilePath,
      success: res => resolve(res.fileID),
      fail: e => {
        console.error('[api.js] uploadFile 失败:', e)
        reject(new Error(e.errMsg || '图片上传失败'))
      }
    })
  })
  // #endif

  // #ifndef MP-WEIXIN
  throw new Error('[CloudBase] 仅在微信小程序端可用')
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
    contact: data.contact,
    images: data.images || []   // v2 新增：CloudBase fileID 数组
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
  cancelTicket,
  uploadImage
}
