<template>
	<view class="page">
		<!-- 筛选 Tab -->
		<view class="filter-bar">
			<view
				v-for="tab in tabs"
				:key="tab.value"
				class="filter-tab"
				:class="{ active: activeTab === tab.value }"
				@tap="activeTab = tab.value"
			>
				{{ tab.label }}
				<view v-if="tab.count > 0" class="tab-count">{{ tab.count }}</view>
			</view>
		</view>

		<!-- 空状态 -->
		<view v-if="filteredTickets.length === 0" class="empty">
			<text class="empty-icon">📭</text>
			<text class="empty-text">{{ emptyHint }}</text>
			<view class="empty-btn" @tap="goCreate">提交第一个工单</view>
		</view>

		<!-- 工单列表 -->
		<view v-else class="ticket-list">
			<view
				v-for="t in filteredTickets"
				:key="t.id"
				class="ticket-card"
				@tap="openDetail(t)"
			>
				<view class="card-head">
					<view class="ticket-title">{{ t.title }}</view>
					<view class="status-badge" :class="statusClass(t.status)">{{ statusLabel(t.status) }}</view>
				</view>
				<view class="card-meta">
					<text class="ticket-id">{{ t.id }}</text>
					<text class="dot">·</text>
					<text class="ticket-cat">{{ t.category }}</text>
					<view
						v-if="t.priority === 'high'"
						class="priority urgent"
					>紧急</view>
					<view
						v-else-if="t.priority === 'medium'"
						class="priority normal"
					>较急</view>
				</view>
				<view class="card-desc">{{ t.description }}</view>
				<view class="card-foot">
					<text class="time">{{ t.updatedAt || t.createdAt }}</text>
				</view>
			</view>
		</view>

		<!-- 悬浮 + -->
		<view class="fab" @tap="goCreate">+</view>
	</view>
</template>

<script>
	import api from '@/utils/api.js'

	export default {
		data() {
			return {
				tickets: [],
				activeTab: 'all'
			}
		},
		computed: {
			tabs() {
				const all = this.tickets
				return [
					{ value: 'all', label: '全部', count: all.length },
					{ value: 'pending', label: '待处理', count: all.filter(t => t.status === 'pending').length },
					{ value: 'resolved', label: '已解决', count: all.filter(t => t.status === 'resolved').length }
				]
			},
			filteredTickets() {
				if (this.activeTab === 'all') return this.tickets
				return this.tickets.filter(t => t.status === this.activeTab)
			},
			emptyHint() {
				const map = { all: '还没有工单记录', pending: '没有待处理工单', resolved: '没有已解决工单', closed: '没有已关闭工单' }
				return map[this.activeTab] || '暂无数据'
			}
		},
		onShow() {
			api.listTickets().then(list => {
				this.tickets = list
			}).catch(e => {
				console.warn('[工单列表] 加载失败:', e.message)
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
			openDetail(t) {
				uni.navigateTo({ url: `/pages/detail/detail?id=${t.id}` })
			}
		}
	}
</script>

<style lang="scss">
	// === Design Tokens ===
	$brand:     #5B6CFF;
	$brandSoft:#EEF0FF;
	$ink:       #111827;
	$ink2:     #374151;
	$ink3:     #6B7280;
	$ink4:     #9CA3AF;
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

	.page { min-height: 100vh; background: #F8FAFC; padding-bottom: 160rpx; }

	.filter-bar {
		position: sticky; top: 0; z-index: 10;
		display: flex; background: #fff; padding: $spaceSm $spaceSm;
		border-bottom: 1rpx solid $divider;
	}
	.filter-tab {
		flex: 1; display: flex; align-items: center; justify-content: center;
		gap: $spaceXs; font-size: 28rpx; color: $ink3; padding: $spaceSm 0;
		border-radius: $radiusSm; transition: all 0.18s ease;
		&.active { color: $brand; background: $brandSoft; font-weight: 600; }
	}
	.tab-count {
		font-size: 22rpx; background: #F3F4F6; color: $ink4;
		padding: 2rpx 12rpx; border-radius: 20rpx;
		.active & { background: $brand; color: #fff; }
	}

	.empty { display: flex; flex-direction: column; align-items: center; padding: 160rpx 60rpx; gap: $spaceMd; }
	.empty-icon { font-size: 80rpx; }
	.empty-text { font-size: 28rpx; color: $ink3; }
	.empty-btn {
		margin-top: $spaceSm; padding: 18rpx 48rpx;
		background: $brand; color: #fff; font-size: 28rpx; border-radius: 32rpx;
		box-shadow: 0 4rpx 16rpx rgba(91,108,255,0.25);
	}

	.ticket-list { padding: $spaceMd; }
	.ticket-card {
		background: #fff; border-radius: $radiusLg; padding: $spaceLg;
		margin-bottom: $spaceMd; border: 1rpx solid $divider;
	}
	.card-head { display: flex; justify-content: space-between; align-items: flex-start; gap: $spaceSm; }
	.ticket-title { font-size: 30rpx; font-weight: 600; color: $ink; flex: 1; line-height: 1.4; }
	.status-badge { font-size: 22rpx; padding: 4rpx 16rpx; border-radius: 20rpx; white-space: nowrap; }
	.status-badge.s0 { background: $brandSoft; color: $statusPending; }
	.status-badge.s2 { background: #ECFDF5; color: $statusResolved; }
	.status-badge.s3 { background: #F3F4F6; color: $statusClosed; }

	.card-meta { display: flex; align-items: center; gap: $spaceXs; margin-top: $spaceSm; font-size: 24rpx; color: $ink4; }
	.ticket-id, .ticket-cat { color: $ink4; }
	.dot { color: #D1D5DB; }

	.priority { font-size: 20rpx; padding: 4rpx 16rpx; border-radius: 8rpx; margin-left: auto; position: relative; }
	.priority.urgent {
		background: #FEF2F2; color: $prioHigh;
		border-left: 3rpx solid $prioHigh;
	}
	.priority.normal {
		background: #FFFBEB; color: $prioMedium;
		border-left: 3rpx solid $prioMedium;
	}

	.card-desc {
		margin-top: $spaceSm; font-size: 26rpx; color: $ink2; line-height: 1.55;
		display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden;
	}
	.card-foot { display: flex; justify-content: flex-end; margin-top: $spaceMd; padding-top: $spaceMd; border-top: 1rpx solid $divider; }
	.time { font-size: 22rpx; color: $ink4; }

	.fab {
		position: fixed; right: $spaceLg; bottom: 180rpx;
		width: 100rpx; height: 100rpx; border-radius: 50%;
		background: #fff; color: $brand; font-size: 56rpx; font-weight: 400;
		display: flex; align-items: center; justify-content: center;
		border: 2rpx solid $divider;
		box-shadow: 0 8rpx 24rpx rgba(0,0,0,0.08); z-index: 20;
	}
</style>
