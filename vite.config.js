import { defineConfig } from 'vite'
import uni from '@dcloudio/vite-plugin-uni'
import fs from 'fs'
import path from 'path'

/**
 * uni-app 构建完成后，把源码根目录的 cloudfunctions/ 复制到：
 *   - unpackage/dist/dev/mp-weixin/cloudfunctions/   (HBuilderX dev 模式)
 *   - dist/build/mp-weixin/cloudfunctions/            (CLI build 模式)
 * 这样微信开发者工具打开构建产物目录时，就能看到云函数并右键部署。
 */
function copyCloudfunctionsPlugin() {
  const projectRoot = __dirname
  const srcCf = path.join(projectRoot, 'cloudfunctions')

  function copyDirSync(src, dest) {
    if (!fs.existsSync(src)) return
    fs.mkdirSync(dest, { recursive: true })
    for (const entry of fs.readdirSync(src, { withFileTypes: true })) {
      const s = path.join(src, entry.name)
      const d = path.join(dest, entry.name)
      if (entry.isDirectory()) {
        copyDirSync(s, d)
      } else {
        fs.copyFileSync(s, d)
      }
    }
  }

  function doCopy() {
    if (!fs.existsSync(srcCf)) return
    const targets = [
      path.join(projectRoot, 'unpackage', 'dist', 'dev', 'mp-weixin', 'cloudfunctions'),
      path.join(projectRoot, 'dist', 'build', 'mp-weixin', 'cloudfunctions')
    ]
    for (const t of targets) {
      // 每次构建都先清空目标目录再复制，避免残留旧文件
      try { fs.rmSync(t, { recursive: true, force: true }) } catch (_) {}
      copyDirSync(srcCf, t)
      console.log(`[copy-cloudfunctions] ✅ → ${path.relative(projectRoot, t)}`)
    }
  }

  return {
    name: 'copy-cloudfunctions',
    closeBundle() {
      // 延迟一拍，确保 uni-app 自己的产物先写完
      setTimeout(doCopy, 200)
    }
  }
}

export default defineConfig({
  plugins: [uni(), copyCloudfunctionsPlugin()]
})
