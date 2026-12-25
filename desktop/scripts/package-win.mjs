#!/usr/bin/env node
/**
 * 用 @electron/packager 打出 Windows x64 便携目录，再压成 zip。
 * 在 Linux / Windows 都能跑；Windows 图标与元数据需要 wine（Linux 上）。
 */
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { execFileSync } from 'node:child_process'
import { createRequire } from 'node:module'
import { packager } from '@electron/packager'

const require = createRequire(import.meta.url)
const __dirname = path.dirname(fileURLToPath(import.meta.url))
const desktopDir = path.resolve(__dirname, '..')
const releaseDir = path.join(desktopDir, 'release')
const pkg = JSON.parse(fs.readFileSync(path.join(desktopDir, 'package.json'), 'utf8'))
const productName = 'StarBridge'

async function main() {
  fs.rmSync(path.join(releaseDir, 'packager'), { recursive: true, force: true })
  const [appPath] = await packager({
    dir: desktopDir,
    name: productName,
    platform: 'win32',
    arch: 'x64',
    out: path.join(releaseDir, 'packager'),
    overwrite: true,
    asar: true,
    prune: true,
    icon: path.join(desktopDir, 'assets', 'icon.ico'),
    appVersion: pkg.version,
    buildVersion: pkg.version,
    appCopyright: 'Copyright © 2026 badhope',
    win32metadata: {
      CompanyName: 'badhope',
      FileDescription: 'StarBridge 星桥 — 开源项目互助社区',
      ProductName: 'StarBridge',
      InternalName: 'StarBridge',
      OriginalFilename: 'StarBridge.exe',
    },
    ignore: [/node_modules/, /release/, /scripts/, /\.gitignore$/, /package-lock\.json$/],
  })
  console.log('packaged:', appPath)
  const zipName = `StarBridge-${pkg.version}-win-x64-portable.zip`
  const zipPath = path.join(releaseDir, zipName)
  fs.rmSync(zipPath, { force: true })
  execFileSync('zip', ['-q', '-r', zipPath, path.basename(appPath)], {
    cwd: path.dirname(appPath),
    stdio: 'inherit',
  })
  console.log('zip:', zipPath)
}

main().catch((err) => {
  console.error(err)
  process.exit(1)
})