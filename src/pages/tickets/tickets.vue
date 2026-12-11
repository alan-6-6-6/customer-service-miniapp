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
	.page { min-height: 100vh; background: #f5f6fa; padding-bottom: 160rpx; }

	.filter-bar {
		position: sticky; top: 0; z-index: 10;
		display: flex; background: #fff; padding: 20rpx 16rpx;
		border-bottom: 1rpx solid #f0f0f5;
	}
	.filter-tab {
		flex: 1; display: flex; align-items: center; justify-content: center;
		gap: 8rpx; font-size: 28rpx; color: #606266; padding: 16rpx 0;
		border-radius: 12rpx; transition: all 0.2s;
		&.active { color: #667eea; background: #f0f0ff; font-weight: 600; }
	}
	.tab-count {
		font-size: 22rpx; background: #f5f6fa; color: #909399;
		padding: 2rpx 12rpx; border-radius: 20rpx;
		.active & { background: #667eea; color: #fff; }
	}

	.empty { display: flex; flex-direction: column; align-items: center; padding: 160rpx 60rpx; gap: 20rpx; }
	.empty-icon { font-size: 80rpx; }
	.empty-text { font-size: 28rpx; color: #909399; }
	.empty-btn {
		margin-top: 16rpx; padding: 18rpx 48rpx;
		background: linear-gradient(135deg, #667eea, #764ba2);
		color: #fff; font-size: 28rpx; border-radius: 32rpx;
	}

	.ticket-list { padding: 24rpx; }
	.ticket-card {
		background: #fff; border-radius: 20rpx; padding: 28rpx;
		margin-bottom: 20rpx; box-shadow: 0 2rpx 12rpx rgba(0,0,0,0.04);
	}
	.card-head { display: flex; justify-content: space-between; align-items: flex-start; gap: 16rpx; }
	.ticket-title { font-size: 30rpx; font-weight: 600; color: #1a1a2e; flex: 1; line-height: 1.4; }
	.status-badge { font-size: 22rpx; padding: 4rpx 16rpx; border-radius: 20rpx; white-space: nowrap; }
	.status-badge.s0 { background: #ecf5ff; color: #409EFF; }
	.status-badge.s2 { background: #f0f9eb; color: #67C23A; }
	.status-badge.s3 { background: #f4f4f5; color: #C0C4CC; }

	.card-meta { display: flex; align-items: center; gap: 10rpx; margin-top: 16rpx; font-size: 24rpx; color: #909399; }
	.ticket-id, .ticket-cat { color: #909399; }
	.dot { color: #d0d4dc; }

	.priority { font-size: 20rpx; padding: 2rpx 14rpx; border-radius: 8rpx; margin-left: auto; }
	.priority.urgent { background: #fef0f0; color: #f56c6c; }
	.priority.normal { background: #fdf6ec; color: #e6a23c; }

	.card-desc {
		margin-top: 16rpx; font-size: 26rpx; color: #606266; line-height: 1.5;
		display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden;
	}
	.card-foot { display: flex; justify-content: flex-end; margin-top: 20rpx; padding-top: 16rpx; border-top: 1rpx solid #f2f3f7; }
	.time { font-size: 22rpx; color: #c0c4cc; }

	.fab {
		position: fixed; right: 40rpx; bottom: 180rpx;
		width: 100rpx; height: 100rpx; border-radius: 50%;
		background: linear-gradient(135deg, #667eea, #764ba2);
		color: #fff; font-size: 56rpx; font-weight: 300;
		display: flex; align-items: center; justify-content: center;
		box-shadow: 0 8rpx 30rpx rgba(102,126,234,0.4); z-index: 20;
	}
</style>
