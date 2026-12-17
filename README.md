# clipo-plugin-drawio

使用 Node.js 24.18 和 pnpm 9.14.4，将 `clipo-plugin-sdk` 放在本仓库同级目录。需要 Rust 和 Cargo。首次构建下载 Draw.io 32.8.8 官方 draw.war 并校验 SHA-256。离线时可预先放入 `target/drawio/32.8.8.war`。仅提取静态资源，许可文件保留在资源包内。

```sh
pnpm install --frozen-lockfile
pnpm build
pnpm test
```

输出位于 `dist/`。构建与测试使用本地 SDK，不依赖 Clipo 源码。当前仅支持官方同版本发行包。请保留配套的摘要、授权记录、脚本哈希和资源索引。宿主校验通过后可导入 .clpx，启用需用户授权。发布和上架需另外审核。

新版在绘图区增加可访问名称，画稿格式与授权范围保持不变。当前版本在 `dist/`，原兼容版在 `dist/bundled/`。在「设置 → 插件 → 插件市场」选择「导入插件包」。切换后须重新启用。

本地安装使用 `dist/clipo.drawio.clpx`。这是标准 ZIP32 / Deflate 压缩包，根目录为 manifest.json 和 index.html。2,789 个离线资源文件及许可位于 assets/，其中包含 Draw.io 框架页面。可用 `unzip -t dist/clipo.drawio.clpx` 校验压缩数据。配套 .clipoview 和 .sha256 供原市场及兼容验证使用，旧摘要不适用于 ZIP 文件。
