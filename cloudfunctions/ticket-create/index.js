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

exports.main = async (event, context) => {
  const wxContext = cloud.getWXContext()
  const openid = wxContext.OPENID

  const { title, category, priority, description, contact } = event

  // 参数校验
  if (!title || !title.trim()) {
    return { code: 400, error: '标题不能为空' }
  }
  if (!description || !description.trim()) {
    return { code: 400, error: '描述不能为空' }
  }

  const now = nowString()
  const ticket = {
    id: nextTicketId(),
    title: title.trim(),
    category: category || '其他',
    priority: priority || 'medium',
    status: 'pending',
    description: description.trim(),
    contact: contact || '',
    userId: openid,
    createdAt: now,
    updatedAt: now
  }

  try {
    const addRes = await db.collection(COLL).add({ data: ticket })
    ticket._id = addRes._id
    console.log('[ticket-create] ✅ openid=%s id=%s', openid, ticket.id)
    return { code: 0, data: ticket }
  } catch (e) {
    console.error('[ticket-create] error:', e)
    return { code: 500, error: e.errMsg || e.message || 'unknown' }
  }
}
