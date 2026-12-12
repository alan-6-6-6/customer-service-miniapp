<template>
	<view class="page">
		<!-- ==================== 会员 Hero 大卡 ==================== -->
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

		<!-- ==================== 公告 Banner ==================== -->
		<view class="banner">
			<view class="iconfont icon-bell"></view>
			<text class="banner-text">{{ banner.text }}</text>
		</view>

		<!-- ==================== 快捷服务 2×2 大卡网格 ==================== -->
		<view class="section quick-section">
			<view class="section-title">快捷服务</view>
			<view class="quick-grid">
				<!-- 主按钮：提交工单 -->
				<view class="quick-card primary" @tap="goCreate">
					<view class="qc-icon-wrap">
						<view class="iconfont icon-edit"></view>
					</view>
					<view class="qc-info">
						<view class="qc-title">提交请求</view>
						<view class="qc-desc">快速创建工单</view>
					</view>
					<view class="iconfont icon-arrow qc-arrow"></view>
				</view>
				<!-- 我的工单 -->
				<view class="quick-card" @tap="goTickets">
					<view class="qc-icon-wrap">
						<view class="iconfont icon-list"></view>
					</view>
					<view class="qc-info">
						<view class="qc-title">我的工单</view>
						<view class="qc-desc">查看处理进度</view>
					</view>
					<view class="iconfont icon-arrow qc-arrow"></view>
				</view>
				<!-- 在线客服 -->
				<view class="quick-card" @tap="csPlaceholder">
					<view class="qc-icon-wrap">
						<view class="iconfont icon-chat"></view>
					</view>
					<view class="qc-info">
						<view class="qc-title">在线客服</view>
						<view class="qc-desc">实时咨询</view>
					</view>
					<view class="iconfont icon-arrow qc-arrow"></view>
				</view>
				<!-- 联系电话 -->
				<view class="quick-card" @tap="csPlaceholder">
					<view class="qc-icon-wrap">
						<view class="iconfont icon-phone"></view>
					</view>
					<view class="qc-info">
						<view class="qc-title">联系电话</view>
						<view class="qc-desc">400-888-8888</view>
					</view>
					<view class="iconfont icon-arrow qc-arrow"></view>
				</view>
			</view>
		</view>

		<!-- ==================== 最近工单 ==================== -->
		<view class="section">
			<view class="section-header">
				<view class="section-title">最近工单</view>
				<view class="section-more" @tap="goTickets">查看全部</view>
			</view>

			<view v-if="latestTickets.length === 0" class="empty">
				<view class="iconfont icon-check empty-icon"></view>
				<text class="empty-text">暂无工单记录</text>
			</view>

			<view
				v-for="t in latestTickets"
				:key="t.id"
				class="ticket-card"
				@tap="comingSoon"
			>
				<!-- 左侧状态色竖条（对齐 tickets.vue）-->
				<view class="status-rail" :class="'rail-' + statusClass(t.status)"></view>

				<view class="tc-body">
					<!-- 标题 + 状态 badge -->
					<view class="tc-head">
						<view class="tc-title">{{ t.title }}</view>
						<view class="status-badge" :class="statusClass(t.status)">{{ statusLabel(t.status) }}</view>
					</view>
					<!-- 分类 + 优先级 chip -->
					<view class="tc-chips">
						<view class="chip cat">{{ t.category }}</view>
						<view v-if="t.priority === 'high'" class="chip prio-high">紧急</view>
						<view v-else-if="t.priority === 'medium'" class="chip prio-medium">较急</view>
					</view>
					<!-- 底部：时间 + 箭头 -->
					<view class="tc-foot">
						<view class="foot-left">
							<view class="iconfont icon-time time-icon"></view>
							<text class="tc-time">{{ t.updatedAt || t.createdAt }}</text>
						</view>
						<view class="iconfont icon-arrow"></view>
					</view>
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
	@import '@/static/icons/icons.css';

	// === Design Tokens ===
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

	// === 页面背景 ===
	.page { min-height: 100vh; background: #F8FAFC; padding-bottom: 200rpx; }

	// ==================== 会员 Hero 大卡 ====================
	.member-card {
		position: relative; margin: $spaceMd; border-radius: $radiusLg; overflow: hidden;
		box-shadow: 0 12rpx 36rpx rgba(91,108,255,0.18);
	}
	.member-bg {
		position: absolute; inset: 0;
		background: $brand;
	}
	.member-content { position: relative; padding: 48rpx $spaceLg $spaceLg; color: #fff; }
	.member-head { display: flex; align-items: center; gap: $spaceMd; }
	.avatar {
		width: 112rpx; height: 112rpx; border-radius: 50%;
		background: rgba(255,255,255,0.25);
		display: flex; align-items: center; justify-content: center;
		font-size: 44rpx; font-weight: 600;
		border: 3rpx solid rgba(255,255,255,0.5);
	}
	.member-info { flex: 1; }
	.member-name { font-size: 40rpx; font-weight: 600; }
	.member-level { display: flex; align-items: center; gap: $spaceSm; margin-top: $spaceXs; }
	.level-tag {
		font-size: 22rpx; padding: 4rpx 16rpx;
		background: rgba(255,255,255,0.22); border-radius: 20rpx;
		color: #fff; border: 1rpx solid rgba(255,255,255,0.45);
	}
	.member-phone { font-size: 24rpx; opacity: 0.85; }
	.member-stats {
		margin-top: $spaceLg; display: flex; align-items: center;
		background: rgba(255,255,255,0.12); border-radius: $radiusMd; padding: $spaceMd 0;
	}
	.stat { flex: 1; display: flex; flex-direction: column; align-items: center; gap: $spaceXs; }
	.stat-num { font-size: 36rpx; font-weight: 600; }
	.stat-label { font-size: 22rpx; opacity: 0.75; }
	.stat-divider { width: 1rpx; height: 64rpx; background: rgba(255,255,255,0.2); }

	// ==================== 公告 Banner ====================
	.banner {
		margin: 0 $spaceMd $spaceMd; padding: $spaceMd $spaceLg;
		background: #FFFBEB;
		border-radius: $radiusMd; border: 1rpx solid #FEF3C7;
		display: flex; align-items: center; gap: $spaceMd;
	}
	.banner .iconfont { width: 36rpx; height: 36rpx; flex-shrink: 0; }
	.banner-text { font-size: 26rpx; color: #92400E; flex: 1; }

	// ==================== Section 通用 ====================
	.section {
		margin: $spaceMd $spaceMd 0; background: #fff;
		border-radius: $radiusLg; padding: $spaceLg;
		border: 1rpx solid $divider;
	}
	.section-header { display: flex; justify-content: space-between; align-items: center; margin-bottom: $spaceLg; }
	.section-title { font-size: 30rpx; font-weight: 600; color: $ink; }
	.section-more { font-size: 24rpx; color: $ink4; }

	// ==================== 快捷服务 2×2 大卡网格 ====================
	.quick-section .section-title { margin-bottom: $spaceLg; }
	.quick-grid { display: flex; flex-direction: column; gap: $spaceMd; }

	.quick-card {
		display: flex; align-items: center; gap: $spaceMd;
		padding: $spaceMd; border-radius: $radiusMd;
		border: 1rpx solid $divider; background: #fff;
	}
	.quick-card.primary {
		border: 2rpx solid $brand;
		background: $brandSoft;
	}

	.qc-icon-wrap {
		width: 88rpx; height: 88rpx; border-radius: $radiusMd;
		background: $brandSoft; display: flex; align-items: center; justify-content: center;
		flex-shrink: 0;
	}
	.quick-card.primary .qc-icon-wrap { background: #fff; }
	.qc-icon-wrap .iconfont { width: 40rpx; height: 40rpx; }

	.qc-info { flex: 1; display: flex; flex-direction: column; gap: 4rpx; }
	.qc-title { font-size: 28rpx; font-weight: 600; color: $ink; }
	.qc-desc { font-size: 22rpx; color: $ink4; }
	.quick-card.primary .qc-title { color: $brand; }

	.qc-arrow { width: 32rpx; height: 32rpx; flex-shrink: 0; opacity: 0.6; }

	// ==================== 空状态 ====================
	.empty { display: flex; flex-direction: column; align-items: center; padding: 120rpx 0; gap: $spaceSm; }
	.empty-icon { width: 64rpx; height: 64rpx; margin-bottom: $spaceSm; opacity: 0.5; }
	.empty-text { font-size: 26rpx; color: $ink3; }

	// ==================== 最近工单卡片（对齐 tickets.vue 样式）====================
	.ticket-card {
		position: relative; margin-bottom: $spaceMd;
		background: #fff; border-radius: $radiusMd; overflow: hidden;
		border: 1rpx solid $divider; display: flex;
	}
	.ticket-card:last-child { margin-bottom: 0; }

	// 左侧状态色竖条
	.status-rail {
		width: 6rpx; flex-shrink: 0;
		&.rail-s0 { background: $statusPending; }
		&.rail-s2 { background: $statusResolved; }
		&.rail-s3 { background: $statusClosed; }
	}

	// 卡片主体
	.tc-body {
		flex: 1; padding: $spaceMd; display: flex; flex-direction: column; gap: $spaceXs;
	}

	// 第一行：标题 + 状态 badge
	.tc-head { display: flex; justify-content: space-between; align-items: flex-start; gap: $spaceSm; }
	.tc-title { font-size: 28rpx; font-weight: 600; color: $ink; flex: 1; line-height: 1.35; }
	.status-badge { font-size: 22rpx; padding: 4rpx 14rpx; border-radius: 20rpx; white-space: nowrap; flex-shrink: 0; }
	.status-badge.s0 { background: $brandSoft; color: $statusPending; }
	.status-badge.s2 { background: #ECFDF5; color: $statusResolved; }
	.status-badge.s3 { background: #F3F4F6; color: $statusClosed; }

	// 第二行：分类 + 优先级 chip
	.tc-chips { display: flex; align-items: center; gap: $spaceSm; margin-top: 4rpx; }
	.chip {
		font-size: 22rpx; padding: 2rpx 12rpx; border-radius: 20rpx;
		background: #F3F4F6; color: $ink4;
	}
	.chip.prio-high { background: #FEF2F2; color: $prioHigh; font-weight: 600; }
	.chip.prio-medium { background: #FFFBEB; color: $prioMedium; font-weight: 600; }

	// 底部：时间 + 箭头
	.tc-foot {
		display: flex; justify-content: space-between; align-items: center;
		margin-top: $spaceSm; padding-top: $spaceSm; border-top: 1rpx solid $divider;
	}
	.foot-left { display: flex; align-items: center; gap: $spaceXs; }
	.time-icon { width: 26rpx; height: 26rpx; }
	.tc-time { font-size: 22rpx; color: $ink4; }
	.tc-foot .iconfont { width: 32rpx; height: 32rpx; }
</style>
