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
	// === Design Tokens（与 PR #31 统一）===
	$brand:     #5B6CFF;
	$brandSoft: #EEF0FF;
	$ink:       #111827;
	$ink2:      #374151;
	$ink3:      #6B7280;
	$ink4:      #9CA3AF;
	$divider:   #F3F4F6;
	$statusPending:  #5B6CFF;
	$statusResolved: #10B981;
	$statusClosed:   #9CA3AF;
	$prioHigh:   #EF4444;
	$prioMedium: #F59E0B;
	$radiusSm: 12rpx;
	$radiusMd: 16rpx;
	$radiusLg: 24rpx;
	$spaceXs:  8rpx;
	$spaceSm:  16rpx;
	$spaceMd:  24rpx;
	$spaceLg:  32rpx;
	$spaceXl:  48rpx;

	.page { min-height: 100vh; background: #F8FAFC; padding-bottom: 120rpx; }

	// === 会员卡片（hero）—— 去紫色渐变，改纯色 ===
	.member-card {
		position: relative; margin: $spaceMd; border-radius: $radiusLg; overflow: hidden;
		box-shadow: 0 8rpx 24rpx rgba(91,108,255,0.12);
	}
	.member-bg {
		position: absolute; inset: 0;
		background: $brand;
	}
	.member-content { position: relative; padding: 40rpx $spaceLg $spaceLg; color: #fff; }
	.member-head { display: flex; align-items: center; gap: $spaceMd; }
	.avatar {
		width: 96rpx; height: 96rpx; border-radius: 50%;
		background: rgba(255,255,255,0.25);
		display: flex; align-items: center; justify-content: center;
		font-size: 40rpx; font-weight: 600;
		border: 3rpx solid rgba(255,255,255,0.5);
	}
	.member-info { flex: 1; }
	.member-name { font-size: 36rpx; font-weight: 600; }
	.member-level { display: flex; align-items: center; gap: $spaceSm; margin-top: $spaceXs; }
	.level-tag {
		font-size: 22rpx; padding: 4rpx 14rpx;
		background: rgba(255,255,255,0.22); border-radius: 20rpx;
		color: #fff; border: 1rpx solid rgba(255,255,255,0.45);
	}
	.member-phone { font-size: 24rpx; opacity: 0.85; }
	.member-stats {
		margin-top: $spaceLg; display: flex; align-items: center;
		background: rgba(255,255,255,0.1); border-radius: $radiusMd; padding: $spaceMd 0;
	}
	.stat { flex: 1; display: flex; flex-direction: column; align-items: center; gap: $spaceXs; }
	.stat-num { font-size: 34rpx; font-weight: 600; }
	.stat-label { font-size: 22rpx; opacity: 0.75; }
	.stat-divider { width: 1rpx; height: 56rpx; background: rgba(255,255,255,0.2); }

	// === 公告 Banner（浅黄底保留，tokens 对齐）===
	.banner {
		margin: 0 $spaceMd $spaceMd; padding: $spaceSm $spaceMd;
		background: linear-gradient(90deg, #fff7e6, #fffbe6);
		border-radius: $radiusMd; border: 1rpx solid #ffe58f;
		display: flex; align-items: center; gap: $spaceSm;
	}
	.banner-icon { font-size: 28rpx; }
	.banner-text { font-size: 24rpx; color: #8c6b00; flex: 1; }

	// === section 通用 ===
	.section {
		margin: $spaceMd $spaceMd 0; background: #fff;
		border-radius: $radiusLg; padding: $spaceLg;
		border: 1rpx solid $divider;
	}
	.section-header { display: flex; justify-content: space-between; align-items: center; margin-bottom: $spaceLg; }
	.section-title { font-size: 30rpx; font-weight: 600; color: $ink; }
	.section-more { font-size: 24rpx; color: $ink4; }

	// === 快捷入口 —— 去彩色渐变，统一 $brandSoft/$brand ===
	.quick-grid { display: flex; justify-content: space-between; }
	.quick-item { display: flex; flex-direction: column; align-items: center; gap: $spaceSm; }
	.quick-icon {
		width: 88rpx; height: 88rpx; border-radius: $radiusMd;
		display: flex; align-items: center; justify-content: center;
		font-size: 40rpx;
		background: $brandSoft; color: $brand;
	}
	.q1, .q2, .q3, .q4 {
		background: $brandSoft; color: $brand;
	}
	.quick-label { font-size: 24rpx; color: $ink3; }

	// === 最近工单卡片 ===
	.empty { display: flex; flex-direction: column; align-items: center; padding: 60rpx 0; gap: $spaceSm; }
	.empty-icon { font-size: 56rpx; }
	.empty-text { font-size: 26rpx; color: $ink3; }

	.ticket-card {
		border: 1rpx solid $divider; border-radius: $radiusMd;
		padding: $spaceMd; margin-bottom: $spaceMd;
	}
	.ticket-card:last-child { margin-bottom: 0; }
	.ticket-top { display: flex; justify-content: space-between; align-items: center; }
	.ticket-title { font-size: 28rpx; font-weight: 600; color: $ink; flex: 1; margin-right: $spaceSm; }
	.status-badge { font-size: 22rpx; padding: 4rpx 16rpx; border-radius: 20rpx; white-space: nowrap; }
	.status-badge.s0 { background: $brandSoft; color: $statusPending; }
	.status-badge.s2 { background: #ECFDF5; color: $statusResolved; }
	.status-badge.s3 { background: #F3F4F6; color: $statusClosed; }
	.ticket-bottom { display: flex; justify-content: space-between; align-items: center; margin-top: 14rpx; }
	.ticket-time { font-size: 22rpx; color: $ink4; }
	.priority { font-size: 20rpx; padding: 2rpx 12rpx; border-radius: 8rpx; }
	.priority.urgent { background: #FEF2F2; color: $prioHigh; }
	.priority.normal { background: #FFFBEB; color: $prioMedium; }
</style>
