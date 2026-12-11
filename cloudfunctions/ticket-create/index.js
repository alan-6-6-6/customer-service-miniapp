const cloud = require('wx-server-sdk')
cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV })

const db = cloud.database()
const COLL = 'cs_tickets'

// === 日志脱敏工具 ===
// openid 是微信匿名用户标识符（PIPL 下不属于敏感个人信息），
// 但 CloudBase 日志长期留存且跨云函数串联，脱敏可避免日志中完整暴露。
// 取前 6 位 + *** 足够区分用户，不泄露完整标识。
function redactOpenid(openid) {
  if (!openid) return 'unknown'
  return openid.slice(0, 6) + '***'
}
function truncate(str, n) {
  if (!str) return ''
  return str.length > n ? str.slice(0, n) + '...' : str
}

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

exports.main = async (event) => {
  const openid = cloud.getWXContext().OPENID

  const title = (event.title || '').trim()
  const description = (event.description || '').trim()
  const category = event.category || '其他'
  const priority = event.priority || 'medium'
  const contact = event.contact || ''

  // 图片数组：前端已上传到云存储，这里只存 fileID
  let images = event.images || []
  if (!Array.isArray(images)) images = []
  if (images.length > 6) images = images.slice(0, 6)  // 后端兜底上限

  // 参数校验
  if (!title)    return { code: 400, error: '标题不能为空' }
  if (!description) return { code: 400, error: '描述不能为空' }

  // ===== 后端幂等检查 =====
  try {
    const dupRes = await db.collection(COLL).where({
      userId: openid,
      title,
      description,
      status: 'pending'
    }).get()
    if (dupRes.data && dupRes.data.length > 0) {
      // 安全审计日志：保留可追溯但脱敏
      console.warn('[ticket-create] 幂等拦截: openid=%s title=%s', redactOpenid(openid), truncate(title, 15))
      return {
        code: 409,
        error: '您有相同的工单正在处理中，请勿重复提交',
        duplicateId: dupRes.data[0].id
      }
    }
  } catch (e) {
    console.warn('[ticket-create] 幂等检查跳过:', e.errMsg || e.message)
  }

  const now = nowString()
  const ticket = {
    id: nextTicketId(),
    title,
    category,
    priority,
    status: 'pending',
    description,
    contact,
    images,
    userId: openid,
    createdAt: now,
    updatedAt: now
  }

  try {
    const addRes = await db.collection(COLL).add({ data: ticket })
    ticket._id = addRes._id
    console.log('[ticket-create] ✅ openid=%s id=%s images=%d', redactOpenid(openid), ticket.id, images.length)
    return { code: 0, data: ticket }
  } catch (e) {
    // 只打错误类型，不打完整 error 对象（避免 event 上下文泄露）
    console.error('[ticket-create] error:', e.errMsg || e.message || 'unknown')
    return { code: 500, error: e.errMsg || e.message || 'unknown' }
  }
}
