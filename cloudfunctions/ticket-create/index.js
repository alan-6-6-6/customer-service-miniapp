const cloud = require('wx-server-sdk')
cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV })

const db = cloud.database()
const COLL = 'cs_tickets'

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
      console.warn('[ticket-create] 幂等拦截: openid=%s title=%s', openid, title)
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
    images,   // v2 新增：CloudBase fileID 数组
    userId: openid,
    createdAt: now,
    updatedAt: now
  }

  try {
    const addRes = await db.collection(COLL).add({ data: ticket })
    ticket._id = addRes._id
    console.log('[ticket-create] ✅ openid=%s id=%s images=%d', openid, ticket.id, images.length)
    return { code: 0, data: ticket }
  } catch (e) {
    console.error('[ticket-create] error:', e)
    return { code: 500, error: e.errMsg || e.message || 'unknown' }
  }
}
