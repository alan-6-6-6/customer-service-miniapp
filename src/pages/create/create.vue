<template>
	<view class="page">
		<view class="form-card">
			<!-- 标题 -->
			<view class="form-item">
				<view class="form-label"><text class="required">*</text>问题标题</view>
				<input class="form-input" v-model="form.title" placeholder="简要描述您遇到的问题" maxlength="40" />
				<view class="char-count">{{ form.title.length }}/40</view>
			</view>

			<!-- 分类 -->
			<view class="form-item">
				<view class="form-label"><text class="required">*</text>问题分类</view>
				<view class="tag-list">
					<view
						v-for="c in categories"
						:key="c"
						class="tag"
						:class="{ active: form.category === c }"
						@tap="form.category = c"
					>{{ c }}</view>
				</view>
			</view>

			<!-- 优先级 -->
			<view class="form-item">
				<view class="form-label">紧急程度</view>
				<view class="priority-list">
					<view
						v-for="p in priorities"
						:key="p.value"
						class="priority-btn"
						:class="[p.value, { active: form.priority === p.value }]"
						@tap="form.priority = p.value"
					>
						<text class="p-dot"></text>
						<text>{{ p.label }}</text>
					</view>
				</view>
			</view>

			<!-- 详细描述 -->
			<view class="form-item">
				<view class="form-label"><text class="required">*</text>详细描述</view>
				<textarea
					class="form-textarea"
					v-model="form.description"
					placeholder="请详细说明问题表现、复现步骤、期望结果等，越详细越有助于快速定位"
					maxlength="500"
				/>
				<view class="char-count">{{ form.description.length }}/500</view>
			</view>

			<!-- 联系方式 -->
			<view class="form-item">
				<view class="form-label">联系电话</view>
				<input class="form-input" v-model="form.contact" placeholder="方便客服联系您" type="number" maxlength="11" />
			</view>
		</view>

		<!-- 提交按钮 -->
		<view class="submit-bar">
			<view
				class="submit-btn"
				:class="{ disabled: !canSubmit || submitting }"
				@tap="submit"
			>{{ submitting ? '提交中...' : '提交工单' }}</view>
			<view class="submit-hint">提交后可在「我的工单」中查看处理进度</view>
		</view>
	</view>
</template>

<script>
	import api from '@/utils/api.js'

	export default {
		data() {
			return {
				categories: ['账户问题', '订单服务', '支付问题', '功能建议', '其他'],
				priorities: [
					{ value: 'low', label: '一般' },
					{ value: 'medium', label: '较急' },
					{ value: 'high', label: '紧急' }
				],
				form: {
					title: '',
					category: '',
					priority: 'medium',
					description: '',
					contact: ''
				},
				submitting: false
			}
		},
		computed: {
			canSubmit() {
				return this.form.title.trim() && this.form.category && this.form.description.trim()
			}
		},
		methods: {
			async submit() {
				if (this.submitting) return   // ① 前端锁：防双击 / 网络重试
				if (!this.canSubmit) {
					uni.showToast({ title: '请填写必填项', icon: 'none' })
					return
				}

				this.submitting = true
				uni.showLoading({ title: '提交中...', mask: true })

				let ticket
				try {
					ticket = await api.createTicket({
						title: this.form.title,
						category: this.form.category,
						priority: this.form.priority,
						description: this.form.description,
						contact: this.form.contact
					})
				} catch (e) {
					uni.hideLoading()
					this.submitting = false  // 失败解锁
					console.error('[submit] createTicket 失败:', e)

					// ② 区分后端幂等拦截 (code=409) 和其他错误
					if (e.code === 409) {
						// 用户已有相同 pending 工单，引导去查看或取消旧的
						uni.showModal({
							title: '请勿重复提交',
							content: e.duplicateId
								? `您已有相同工单（${e.duplicateId}）正在处理中。\n\n如需重新提交，请先在工单列表中取消旧工单。`
								: e.message,
							confirmText: '查看工单',
							cancelText: '知道了',
							success: res => {
								if (res.confirm) uni.switchTab({ url: '/pages/tickets/tickets' })
							}
						})
					} else {
						uni.showModal({
							title: '提交失败',
							content: (e.message || String(e)),
							showCancel: false,
							confirmText: '知道了'
						})
					}
					return
				}

				uni.hideLoading()
				this.submitting = false  // 成功解锁
				uni.showModal({
					title: '提交成功',
					content: `工单号：${ticket.id}\n预计 2 小时内响应`,
					confirmText: '查看工单',
					cancelText: '继续提交',
					success: res => {
						if (res.confirm) {
							uni.switchTab({ url: '/pages/tickets/tickets' })
						} else {
							this.resetForm()
						}
					}
				})
			},
			resetForm() {
				this.form = { title: '', category: '', priority: 'medium', description: '', contact: '' }
			}
		}
	}
</script>

<style lang="scss">
	.page { min-height: 100vh; background: #f5f6fa; padding: 24rpx 24rpx 180rpx; }

	.form-card { background: #fff; border-radius: 20rpx; padding: 8rpx 28rpx; }
	.form-item { padding: 28rpx 0; border-bottom: 1rpx solid #f2f3f7; }
	.form-item:last-child { border-bottom: none; }

	.form-label { font-size: 26rpx; color: #333; margin-bottom: 18rpx; display: flex; align-items: center; }
	.required { color: #f56c6c; margin-right: 6rpx; }

	.form-input { width: 100%; font-size: 30rpx; color: #1a1a2e; height: 64rpx; }
	.form-textarea { width: 100%; font-size: 28rpx; color: #1a1a2e; height: 240rpx; line-height: 1.6; }
	.char-count { text-align: right; font-size: 22rpx; color: #c0c4cc; margin-top: 8rpx; }

	.tag-list { display: flex; flex-wrap: wrap; gap: 16rpx; }
	.tag {
		font-size: 26rpx; padding: 14rpx 32rpx; border-radius: 32rpx;
		background: #f5f6fa; color: #606266; border: 2rpx solid transparent;
		&.active { background: #ecf5ff; color: #409EFF; border-color: #409EFF; }
	}

	.priority-list { display: flex; gap: 20rpx; }
	.priority-btn {
		flex: 1; display: flex; align-items: center; justify-content: center; gap: 10rpx;
		padding: 20rpx 0; border-radius: 12rpx; background: #f5f6fa;
		font-size: 26rpx; color: #606266; border: 2rpx solid transparent;
		.p-dot { width: 16rpx; height: 16rpx; border-radius: 50%; background: #c0c4cc; }
		&.low.active { background: #f0f9eb; color: #67C23A; border-color: #67C23A; .p-dot { background: #67C23A; } }
		&.medium.active { background: #fdf6ec; color: #e6a23c; border-color: #e6a23c; .p-dot { background: #e6a23c; } }
		&.high.active { background: #fef0f0; color: #f56c6c; border-color: #f56c6c; .p-dot { background: #f56c6c; } }
	}

	.submit-bar {
		position: fixed; left: 0; right: 0; bottom: 0;
		padding: 24rpx 32rpx 48rpx; background: #fff;
		box-shadow: 0 -4rpx 24rpx rgba(0,0,0,0.05);
		display: flex; flex-direction: column; align-items: center; gap: 12rpx;
	}
	.submit-btn {
		width: 100%; height: 88rpx; border-radius: 44rpx;
		background: linear-gradient(135deg, #667eea, #764ba2);
		color: #fff; font-size: 32rpx; font-weight: 600;
		display: flex; align-items: center; justify-content: center;
		&.disabled { background: #dcdfe6; pointer-events: none; }
	}
	.submit-hint { font-size: 22rpx; color: #c0c4cc; }
</style>
