<script>
	export default {
		onLaunch: function() {
			console.log('App Launch')
			// #ifdef MP-WEIXIN
			if (typeof wx !== 'undefined' && wx.cloud) {
				try {
					// 不传 env → 默认使用微信开发者工具/生产环境当前绑定的云开发环境
					// 好处：换环境不用改代码，开发工具面板一键切换即可
					wx.cloud.init({ traceUser: true })
					console.log('[CloudBase] 初始化成功（使用当前绑定环境）')
					// 触发 api.js 首次种子写入（验证连通性）
					import('./utils/api.js').then(m => {
						m.listTickets().then(list => {
							console.log('[CloudBase] 连通性验证 OK，当前工单数:', list.length)
						}).catch(e => {
							console.error('[CloudBase] 连通性验证失败:', e)
						})
					}).catch(e => console.error('[CloudBase] api.js 加载失败:', e))
				} catch (e) {
					console.error('[CloudBase] wx.cloud.init 异常:', e)
				}
			} else {
				console.warn('[CloudBase] 当前微信基础库版本不支持云开发，请升级到 2.2.3+')
			}
			// #endif
		},
		onShow: function() {
			console.log('App Show')
		},
		onHide: function() {
			console.log('App Hide')
		}
	}
</script>

<style>
	/*每个页面公共css */
</style>
