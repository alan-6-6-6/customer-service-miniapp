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

			<!-- 图片上传 -->
			<view class="form-item">
				<view class="form-label">上传凭证（最多 6 张）</view>
				<view class="image-grid">
					<!-- 已上传的图片 -->
					<view v-for="(img, idx) in images" :key="idx" class="image-cell">
						<image class="image-thumb" :src="img.localPath" mode="aspectFill" @tap="previewImage(idx)" />
						<view class="image-remove" @tap="removeImage(idx)">×</view>
						<view v-if="img.uploading" class="image-mask">
							<text class="image-loading">上传中...</text>
						</view>
						<view v-else-if="img.error" class="image-mask error">
							<text class="image-loading">上传失败</text>
						</view>
					</view>
					<!-- 添加按钮 -->
					<view v-if="images.length < 6" class="image-add" @tap="chooseImage">
						<text class="add-icon">+</text>
						<text class="add-text">添加图片</text>
					</view>
				</view>
				<view class="form-hint">支持问题截图、异常提示等，帮助客服更快定位</view>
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
				:class="{ disabled: !canSubmit || submitting || hasUploading }"
				@tap="submit"
			>{{ submitting ? '提交中...' : (hasUploading ? '图片上传中' : '提交工单') }}</view>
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
				images: [],   // [{ localPath, fileID, uploading, error }]
				submitting: false
			}
		},
		computed: {
			canSubmit() {
				return this.form.title.trim() && this.form.category && this.form.description.trim()
			},
			hasUploading() {
				return this.images.some(i => i.uploading)
			},
			hasUploadError() {
				return this.images.some(i => i.error)
			}
		},
		methods: {
			chooseImage() {
				const remaining = 6 - this.images.length
				uni.chooseImage({
					count: remaining,
					sizeType: ['compressed'],
					sourceType: ['album', 'camera'],
					success: async res => {
						for (const filePath of res.tempFilePaths) {
							const idx = this.images.length
							this.images.push({ localPath: filePath, fileID: '', uploading: true, error: false })
							try {
								const fileID = await api.uploadImage(filePath)
								this.images[idx].fileID = fileID
								this.images[idx].uploading = false
							} catch (e) {
								console.error('[upload] 失败:', e)
								this.images[idx].uploading = false
								this.images[idx].error = true
								uni.showToast({ title: '图片上传失败', icon: 'none' })
							}
						}
					}
				})
			},
			removeImage(idx) {
				this.images.splice(idx, 1)
			},
			previewImage(idx) {
				// 用本地路径预览（因为上传完成前只有本地路径）
				const urls = this.images.map(i => i.localPath)
				uni.previewImage({ current: urls[idx], urls })
			},
			async submit() {
				if (this.submitting) return
				if (this.hasUploading) {
					uni.showToast({ title: '图片上传中，请稍候', icon: 'none' })
					return
				}
				if (this.hasUploadError) {
					uni.showToast({ title: '请移除上传失败的图片', icon: 'none' })
					return
				}
				if (!this.canSubmit) {
					uni.showToast({ title: '请填写必填项', icon: 'none' })
					return
				}

				this.submitting = true
				uni.showLoading({ title: '提交中...', mask: true })

				// 只传上传成功的 fileID
				const fileIDs = this.images.filter(i => i.fileID).map(i => i.fileID)

				let ticket
				try {
					ticket = await api.createTicket({
						title: this.form.title,
						category: this.form.category,
						priority: this.form.priority,
						description: this.form.description,
						contact: this.form.contact,
						images: fileIDs
					})
				} catch (e) {
					uni.hideLoading()
					this.submitting = false
					console.error('[submit] createTicket 失败:', e)

					if (e.code === 409) {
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
							content: e.message || String(e),
							showCancel: false,
							confirmText: '知道了'
						})
					}
					return
				}

				uni.hideLoading()
				this.submitting = false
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
				this.images = []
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
	$prioHigh: #EF4444;
	$prioMedium:#F59E0B;
	$prioLow:  #10B981;
	$radiusSm: 12rpx;
	$radiusMd: 16rpx;
	$radiusLg: 24rpx;
	$spaceXs:  8rpx;
	$spaceSm:  16rpx;
	$spaceMd:  24rpx;
	$spaceLg:  32rpx;
	$spaceXl:  48rpx;

	.page { min-height: 100vh; background: #F8FAFC; padding: $spaceMd $spaceMd 180rpx; }

	.form-card {
		background: #fff; border-radius: $radiusLg;
		padding: $spaceLg; display: flex; flex-direction: column;
		box-shadow: 0 1rpx 2rpx rgba(0,0,0,0.04);
	}
	.form-item {
		padding-bottom: $spaceXl;
		&:last-child { padding-bottom: 0; }
	}

	.form-label { font-size: 26rpx; color: $ink2; margin-bottom: $spaceMd; display: flex; align-items: center; font-weight: 500; }
	.required { color: $prioHigh; margin-right: $spaceXs; }
	.form-hint { font-size: 22rpx; color: $ink4; margin-top: $spaceSm; }

	.form-input { width: 100%; font-size: 30rpx; color: $ink; height: 64rpx; }
	.form-textarea { width: 100%; font-size: 28rpx; color: $ink; height: 240rpx; line-height: 1.6; }
	.char-count { text-align: right; font-size: 22rpx; color: $ink4; margin-top: $spaceXs; }

	// 分类 tag
	.tag-list { display: flex; flex-wrap: wrap; gap: $spaceSm; }
	.tag {
		font-size: 26rpx; padding: 14rpx 32rpx; border-radius: 999rpx;
		background: #F3F4F6; color: $ink3; border: 2rpx solid transparent;
		transition: all 0.18s ease;
		&.active { background: $brandSoft; color: $brand; border-color: $brand; font-weight: 500; }
	}

	// 优先级按钮 — 反转：激活时浅底色 + 深文字
	.priority-list { display: flex; gap: $spaceMd; }
	.priority-btn {
		flex: 1; display: flex; align-items: center; justify-content: center; gap: $spaceXs;
		padding: 20rpx 0; border-radius: $radiusSm;
		background: #F3F4F6; color: $ink3;
		border: 2rpx solid transparent;
		transition: all 0.18s ease;
		.p-dot { width: 16rpx; height: 16rpx; border-radius: 50%; background: #D1D5DB; transition: background 0.18s; }
		&.low.active    { background: #ECFDF5; color: $prioLow;    border-color: $prioLow;    .p-dot { background: $prioLow; } }
		&.medium.active { background: #FFFBEB; color: $prioMedium; border-color: $prioMedium; .p-dot { background: $prioMedium; } }
		&.high.active   { background: #FEF2F2; color: $prioHigh;   border-color: $prioHigh;   .p-dot { background: $prioHigh; } }
	}

	// 图片上传区
	.image-grid { display: flex; flex-wrap: wrap; gap: $spaceSm; }
	.image-cell {
		position: relative; width: 160rpx; height: 160rpx; border-radius: $radiusMd; overflow: hidden;
		.image-thumb { width: 100%; height: 100%; display: block; }
		.image-remove {
			position: absolute; top: -4rpx; right: -4rpx;
			width: 40rpx; height: 40rpx; border-radius: 50%;
			background: rgba(0,0,0,0.55); color: #fff; font-size: 28rpx;
			display: flex; align-items: center; justify-content: center;
		}
		.image-mask {
			position: absolute; inset: 0; background: rgba(0,0,0,0.5);
			display: flex; align-items: center; justify-content: center;
			.image-loading { font-size: 22rpx; color: #fff; }
			&.error { background: rgba(239,68,68,0.75); }
		}
	}
	.image-add {
		width: 160rpx; height: 160rpx; border-radius: $radiusMd;
		border: 2rpx dashed $brand; background: $brandSoft;
		display: flex; flex-direction: column; align-items: center; justify-content: center; gap: $spaceXs;
		.add-icon { font-size: 44rpx; color: $brand; line-height: 1; }
		.add-text { font-size: 22rpx; color: $brand; }
	}

	.submit-bar {
		position: fixed; left: 0; right: 0; bottom: 0;
		padding: $spaceMd $spaceMd $spaceXl; background: #fff;
		border-top: 1rpx solid $divider;
		display: flex; flex-direction: column; align-items: center; gap: $spaceXs;
	}
	.submit-btn {
		width: 100%; height: 88rpx; border-radius: 44rpx;
		background: $brand;
		color: #fff; font-size: 32rpx; font-weight: 600;
		display: flex; align-items: center; justify-content: center;
		box-shadow: 0 4rpx 16rpx rgba(91,108,255,0.3);
		&.disabled { background: #E5E7EB; box-shadow: none; pointer-events: none; }
	}
	.submit-hint { font-size: 22rpx; color: $ink4; }
</style>
