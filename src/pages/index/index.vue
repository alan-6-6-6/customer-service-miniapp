<template>
	<view class="page">
		<!-- 会员卡片 -->
		<view class="member-card">
			<view class="member-bg"></view>
			<view class="member-content">
				<view class="member-head">
					<view class="avatar">{{ avatarText }}</view>
					<view class="member-info">
						<view class="member-name">{{ member.name }}</view>
						<view class="member-level">
							<text class="level-tag">{{ member.level }}</text>
							<text class="member-phone">{{ member.phone }}</text>
						</view>
					</view>
				</view>
				<view class="member-stats">
					<view class="stat">
						<text class="stat-num">{{ member.points }}</text>
						<text class="stat-label">积分</text>
					</view>
					<view class="stat-divider"></view>
					<view class="stat">
						<text class="stat-num">{{ member.coupons }}</text>
						<text class="stat-label">优惠券</text>
					</view>
					<view class="stat-divider"></view>
					<view class="stat">
						<text class="stat-num">{{ tickets.length }}</text>
						<text class="stat-label">我的工单</text>
					</view>
				</view>
			</view>
		</view>

		<!-- 公告 Banner -->
		<view class="banner">
			<text class="banner-icon">📢</text>
			<text class="banner-text">{{ banner.text }}</text>
		</view>

		<!-- 快捷服务 -->
		<view class="section">
			<view class="section-title">快捷服务</view>
			<view class="quick-grid">
				<view class="quick-item" @tap="goCreate">
					<view class="quick-icon q1">✏️</view>
					<text class="quick-label">提交请求</text>
				</view>
				<view class="quick-item" @tap="goTickets">
					<view class="quick-icon q2">📋</view>
					<text class="quick-label">我的工单</text>
				</view>
				<view class="quick-item" @tap="csPlaceholder">
					<view class="quick-icon q3">💬</view>
					<text class="quick-label">在线客服</text>
				</view>
				<view class="quick-item" @tap="csPlaceholder">
					<view class="quick-icon q4">📞</view>
					<text class="quick-label">联系电话</text>
				</view>
			</view>
		</view>

		<!-- 最近工单 -->
		<view class="section">
			<view class="section-header">
				<view class="section-title">最近工单</view>
				<view class="section-more" @tap="goTickets">查看全部 →</view>
			</view>

			<view v-if="latestTickets.length === 0" class="empty">
				<text class="empty-icon">🎉</text>
				<text class="empty-text">暂无工单记录</text>
			</view>

			<view
				v-for="t in latestTickets"
				:key="t.id"
				class="ticket-card"
				@tap="comingSoon"
			>
				<view class="ticket-top">
					<view class="ticket-title">{{ t.title }}</view>
					<view class="status-badge" :class="statusClass(t.status)">{{ statusLabel(t.status) }}</view>
				</view>
				<view class="ticket-bottom">
					<text class="ticket-time">🕐 {{ t.updatedAt }}</text>
					<text v-if="t.priority === 'high'" class="priority urgent">紧急</text>
					<text v-else-if="t.priority === 'medium'" class="priority normal">较急</text>
				</view>
			</view>
		</view>
	</view>
</template>

<script>
	import api from '@/utils/api.js'

	export default {
		data() {
			return {
				member: { name: '', phone: '', level: '', points: 0, coupons: 0 },
				banner: { text: '' },
				tickets: []
			}
		},
		computed: {
			avatarText() {
				return this.member.name.charAt(0)
			},
			latestTickets() {
				return this.tickets.slice(0, 3)
			}
		},
		onShow() {
			this.member = api.getMember()
			this.banner = api.getBanner()
			api.listTickets().then(list => {
				this.tickets = list
			}).catch(e => {
				console.warn('[首页] 工单加载失败:', e.message)
			})
		},
		methods: {
			statusClass(status) {
				const map = { pending: 's0', resolved: 's2', closed: 's3' }
				return map[status] || 's0'
			},
			statusLabel(status) {
				const map = { pending: '待处理', resolved: '已解决', closed: '已关闭' }
				return map[status] || status
			},
			goCreate() {
				uni.navigateTo({ url: '/pages/create/create' })
			},
			goTickets() {
				uni.switchTab({ url: '/pages/tickets/tickets' })
			},
			csPlaceholder() {
				uni.showToast({ title: '开发中', icon: 'none' })
			},
			openDetail(t) {
				uni.navigateTo({ url: `/pages/detail/detail?id=${t.id}` })
			}
		}
	}
</script>

<style lang="scss">
	.page { min-height: 100vh; background: #f5f6fa; padding-bottom: 120rpx; }

	/* 会员卡片 */
	.member-card {
		position: relative; margin: 24rpx; border-radius: 20rpx; overflow: hidden;
		box-shadow: 0 8rpx 30rpx rgba(80, 120, 200, 0.15);
	}
	.member-bg {
		position: absolute; inset: 0;
		background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
	}
	.member-content { position: relative; padding: 40rpx 32rpx 32rpx; color: #fff; }
	.member-head { display: flex; align-items: center; gap: 24rpx; }
	.avatar {
		width: 96rpx; height: 96rpx; border-radius: 50%;
		background: rgba(255,255,255,0.25);
		display: flex; align-items: center; justify-content: center;
		font-size: 40rpx; font-weight: 600;
		border: 3rpx solid rgba(255,255,255,0.5);
	}
	.member-info { flex: 1; }
	.member-name { font-size: 36rpx; font-weight: 600; }
	.member-level { display: flex; align-items: center; gap: 16rpx; margin-top: 8rpx; }
	.level-tag {
		font-size: 22rpx; padding: 4rpx 14rpx;
		background: rgba(255,215,100,0.25); border-radius: 20rpx;
		color: #ffe58a; border: 1rpx solid rgba(255,220,120,0.5);
	}
	.member-phone { font-size: 24rpx; opacity: 0.85; }
	.member-stats {
		margin-top: 36rpx; display: flex; align-items: center;
		background: rgba(255,255,255,0.12); border-radius: 16rpx; padding: 24rpx 0;
	}
	.stat { flex: 1; display: flex; flex-direction: column; align-items: center; gap: 6rpx; }
	.stat-num { font-size: 34rpx; font-weight: 600; }
	.stat-label { font-size: 22rpx; opacity: 0.8; }
	.stat-divider { width: 1rpx; height: 56rpx; background: rgba(255,255,255,0.25); }

	/* 公告 Banner */
	.banner {
		margin: 0 24rpx 24rpx; padding: 20rpx 24rpx;
		background: linear-gradient(90deg, #fff7e6, #fffbe6);
		border-radius: 14rpx; border: 1rpx solid #ffe58f;
		display: flex; align-items: center; gap: 12rpx;
	}
	.banner-icon { font-size: 28rpx; }
	.banner-text { font-size: 24rpx; color: #8c6b00; flex: 1; }

	/* section 通用 */
	.section { margin: 24rpx 24rpx 0; background: #fff; border-radius: 20rpx; padding: 28rpx; }
	.section-header { display: flex; justify-content: space-between; align-items: center; margin-bottom: 24rpx; }
	.section-title { font-size: 30rpx; font-weight: 600; color: #1a1a2e; }
	.section-more { font-size: 24rpx; color: #909399; }

	/* 快捷入口 */
	.quick-grid { display: flex; justify-content: space-between; }
	.quick-item { display: flex; flex-direction: column; align-items: center; gap: 12rpx; }
	.quick-icon {
		width: 88rpx; height: 88rpx; border-radius: 24rpx;
		display: flex; align-items: center; justify-content: center; font-size: 40rpx;
	}
	.q1 { background: linear-gradient(135deg, #ff9a9e, #fad0c4); }
	.q2 { background: linear-gradient(135deg, #a1c4fd, #c2e9fb); }
	.q3 { background: linear-gradient(135deg, #a8edea, #fed6e3); }
	.q4 { background: linear-gradient(135deg, #ffecd2, #fcb69f); }
	.quick-label { font-size: 24rpx; color: #4a4a6a; }

	/* 工单卡片 */
	.empty { display: flex; flex-direction: column; align-items: center; padding: 60rpx 0; gap: 12rpx; }
	.empty-icon { font-size: 56rpx; }
	.empty-text { font-size: 26rpx; color: #909399; }

	.ticket-card { border: 1rpx solid #f0f0f5; border-radius: 16rpx; padding: 24rpx; margin-bottom: 20rpx; }
	.ticket-card:last-child { margin-bottom: 0; }
	.ticket-top { display: flex; justify-content: space-between; align-items: center; }
	.ticket-title { font-size: 28rpx; font-weight: 600; color: #1a1a2e; flex: 1; margin-right: 16rpx; }
	.status-badge { font-size: 22rpx; padding: 4rpx 16rpx; border-radius: 20rpx; white-space: nowrap; }
	.status-badge.s0 { background: #ecf5ff; color: #409EFF; }
	.status-badge.s2 { background: #f0f9eb; color: #67C23A; }
	.status-badge.s3 { background: #f4f4f5; color: #C0C4CC; }
	.ticket-bottom { display: flex; justify-content: space-between; align-items: center; margin-top: 14rpx; }
	.ticket-time { font-size: 22rpx; color: #b0b3b8; }
	.priority { font-size: 20rpx; padding: 2rpx 12rpx; border-radius: 8rpx; }
	.priority.urgent { background: #fef0f0; color: #f56c6c; }
	.priority.normal { background: #fdf6ec; color: #e6a23c; }
</style>
