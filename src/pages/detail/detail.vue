<template>
	<view class="page">
		<view v-if="!ticket" class="empty">
			<text class="empty-icon">🤔</text>
			<text class="empty-text">工单不存在或已删除</text>
			<view class="empty-btn" @tap="goBack">返回列表</view>
		</view>

		<view v-else class="detail">
			<!-- 状态头部 -->
			<view class="status-hero" :class="'hero-' + ticket.status">
				<view class="status-big">{{ statusLabel(ticket.status) }}</view>
				<view class="ticket-id">工单号 {{ ticket.id }}</view>
			</view>

			<!-- 信息区块 -->
			<view class="info-block">
				<view class="info-row">
					<text class="info-label">问题标题</text>
					<text class="info-value title">{{ ticket.title }}</text>
				</view>

				<view class="info-row two-col">
					<view class="col">
						<text class="info-label">分类</text>
						<view class="chip cat">{{ ticket.category }}</view>
					</view>
					<view class="col">
						<text class="info-label">优先级</text>
						<view class="chip" :class="'prio-' + ticket.priority">{{ priorityLabel(ticket.priority) }}</view>
					</view>
				</view>

				<view class="info-row">
					<text class="info-label">详细描述</text>
					<text class="info-value desc">{{ ticket.description }}</text>
				</view>

				<!-- 图片预览区（v2 新增） -->
				<view v-if="ticket.images && ticket.images.length" class="info-row">
					<text class="info-label">凭证图片（{{ ticket.images.length }} 张）</text>
					<view class="image-grid">
						<image
							v-for="(fileID, idx) in ticket.images"
							:key="idx"
							class="image-thumb"
							:src="fileID"
							mode="aspectFill"
							@tap="previewImage(idx)"
						/>
					</view>
				</view>

				<view class="info-row">
					<text class="info-label">联系方式</text>
					<text class="info-value">{{ ticket.contact || '未填写' }}</text>
				</view>

				<view class="info-row">
					<text class="info-label">创建时间</text>
					<text class="info-value muted">{{ ticket.createdAt }}</text>
				</view>

				<view class="info-row">
					<text class="info-label">最后更新</text>
					<text class="info-value muted">{{ ticket.updatedAt || ticket.createdAt }}</text>
				</view>
			</view>

			<!-- 取消按钮 -->
			<view v-if="ticket.status === 'pending'" class="action-bar">
				<view class="cancel-btn" @tap="cancel">取消工单</view>
			</view>
		</view>
	</view>
</template>

<script>
	import api from '@/utils/api.js'

	export default {
		data() {
			return {
				ticket: null
			}
		},
		async onLoad(options) {
			const id = options.id
			if (id) {
				try {
					this.ticket = await api.getTicket(id)
				} catch (e) {
					console.error('[详情] 加载失败:', e.message)
					uni.showToast({ title: '加载失败', icon: 'none' })
				}
			}
		},
		methods: {
			statusLabel(status) {
				const map = { pending: '待处理', resolved: '已解决', closed: '已关闭' }
				return map[status] || status
			},
			priorityLabel(p) {
				const map = { low: '一般', medium: '较急', high: '紧急' }
				return map[p] || p
			},
			previewImage(idx) {
				uni.previewImage({
					current: this.ticket.images[idx],
					urls: this.ticket.images
				})
			},
			cancel() {
				uni.showModal({
					title: '取消工单',
					content: '确定要取消这条工单吗？取消后无法再恢复。',
					confirmText: '确认取消',
					confirmColor: '#f56c6c',
					success: async res => {
						if (!res.confirm) return
						try {
							await api.cancelTicket(this.ticket.id)
							uni.showToast({ title: '已取消', icon: 'success' })
							setTimeout(() => uni.navigateBack(), 800)
						} catch (e) {
							console.error('[取消] 失败:', e.message)
							uni.showModal({
								title: '取消失败',
								content: e.message || '云开发连接不可用，请在微信开发者工具开启云开发并绑定正确的云环境',
								showCancel: false,
								confirmText: '知道了'
							})
						}
					}
				})
			},
			goBack() {
				uni.switchTab({ url: '/pages/tickets/tickets' })
			}
		}
	}
</script>

<style lang="scss">
	// === Design Tokens ===
	$brand:     #5B6CFF;
	$brandSoft: #EEF0FF;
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
	$prioLow:    #10B981;
	$radiusSm: 12rpx;
	$radiusMd: 16rpx;
	$radiusLg: 24rpx;
	$spaceXs:  8rpx;
	$spaceSm:  16rpx;
	$spaceMd:  24rpx;
	$spaceLg:  32rpx;
	$spaceXl:  48rpx;

	.page { min-height: 100vh; background: #F8FAFC; padding-bottom: 60rpx; }

	.empty { display: flex; flex-direction: column; align-items: center; padding: 160rpx 60rpx; gap: $spaceMd; }
	.empty-icon { font-size: 80rpx; }
	.empty-text { font-size: 28rpx; color: $ink3; }
	.empty-btn {
		margin-top: $spaceSm; padding: 18rpx 48rpx;
		background: $brand; color: #fff; font-size: 28rpx; border-radius: 32rpx;
		box-shadow: 0 4rpx 16rpx rgba(91,108,255,0.25);
	}

	// Hero 区：去渐变，纯色更专业
	.status-hero {
		text-align: center; padding: 60rpx $spaceLg 48rpx; color: #fff;
		background: $statusPending;
	}
	.status-hero.hero-resolved { background: $statusResolved; }
	.status-hero.hero-closed   { background: $statusClosed; }

	.status-big { font-size: 44rpx; font-weight: 600; letter-spacing: 2rpx; }
	.ticket-id { font-size: 24rpx; opacity: 0.85; margin-top: $spaceXs; }

	.info-block {
		margin: -20rpx $spaceMd 0; background: #fff;
		border-radius: $radiusLg; padding: 0 $spaceLg;
		border: 1rpx solid $divider;
	}
	.info-row { padding-top: $spaceLg; padding-bottom: $spaceLg; }
	.info-row:first-child { padding-top: $spaceLg; }
	.info-row.two-col { display: flex; gap: $spaceLg; }
	.info-row.two-col .col { flex: 1; }

	.info-label { display: block; font-size: 22rpx; color: $ink3; margin-bottom: $spaceSm; }
	.info-value { font-size: 28rpx; color: $ink; line-height: 1.55; }
	.info-value.title { font-size: 32rpx; font-weight: 600; color: $ink; }
	.info-value.desc { white-space: pre-wrap; color: $ink2; }
	.info-value.muted { color: $ink4; font-size: 26rpx; }

	.chip { display: inline-block; font-size: 24rpx; padding: 6rpx 20rpx; border-radius: 16rpx; }
	.chip.cat { background: $brandSoft; color: $brand; }
	.chip.prio-low    { background: #ECFDF5; color: $prioLow; }
	.chip.prio-medium { background: #FFFBEB; color: $prioMedium; }
	.chip.prio-high   { background: #FEF2F2; color: $prioHigh; }

	.image-grid { display: flex; flex-wrap: wrap; gap: $spaceSm; margin-top: $spaceXs; }
	.image-thumb {
		width: 160rpx; height: 160rpx; border-radius: $radiusMd;
		background: #F3F4F6;
	}

	.action-bar { padding: $spaceXl $spaceMd 0; }
	// 取消按钮：红色边框按钮，视觉重量比主提交按钮轻
	.cancel-btn {
		width: 100%; height: 88rpx; border-radius: 44rpx;
		background: #FEF2F2; color: $prioHigh;
		font-size: 30rpx; font-weight: 500;
		display: flex; align-items: center; justify-content: center;
		border: 2rpx solid $prioHigh;
	}
</style>
