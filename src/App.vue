<script>
	export default {
		onLaunch: function() {
			console.log('App Launch')
			// #ifdef MP-WEIXIN
			if (typeof wx !== 'undefined' && wx.cloud) {
				wx.cloud.init({
					env: 'cloud1-d3grs9dh418cd39a5',
					traceUser: true
				})
				console.log('云开发初始化成功，环境: cloud1-d3grs9dh418cd39a5')
			} else {
				console.warn('当前微信基础库版本不支持云开发')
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
