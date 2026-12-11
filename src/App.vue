<script>
	const CLOUD_ENV = 'tnt-2li3ywl4o'

	export default {
		onLaunch: function() {
			console.log('App Launch')
			// #ifdef MP-WEIXIN
			if (typeof wx !== 'undefined' && wx.cloud) {
				try {
					wx.cloud.init({
						env: CLOUD_ENV,
						traceUser: true
					})
					console.log('[CloudBase] 初始化成功，环境:', CLOUD_ENV)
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
