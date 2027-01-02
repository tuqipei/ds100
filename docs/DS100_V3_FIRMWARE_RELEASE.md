# DS100 ImmortalWrt 固件 V3 — GitHub Actions 编译成功

> **历史版本**：当前为 [ImmortalWrt V4 RG200U-CN 精简固件](DS100_V4_FIRMWARE_RELEASE.md)（Release `ds100-v4-20270102`）。V4 删除60个不必要软件包（包括 qfirehose），并将Linux DTS model改为V4、WPS改低有效。V3 Release已不在GitHub远端发布列表；历史构建资料仍保存在本地outputs。

构建日期：2027-01-01（Asia/Shanghai）  
Workflow run：[53098269399](https://github.com/tuqipei/ds100/actions/runs/53098269399) · `completed / success`

## 本次工作

- 修复你上传的 V3 workflow 的 feed pin 拉取：`scripts/feeds update` 默认是浅克隆；`packages` master 已前进，直接 checkout 固定旧提交 `2ae29a3…` 会报 `fatal: unable to read tree`。改为对 `luci`、`packages`、`qmodem` 先 `git fetch --depth=1 origin <固定SHA>`，再 detached checkout。
- 整理为正式 workflow 文件名 `build-firmware-v3-immortalwrt.yml`，删除上传的 `(1)` 重复文件和过时的 V2 firmware workflow；提交 `98d66670440c2600df910b25e629d0621a3b98c8`，已触发并完成编译。
- 未修改 ImmortalWrt 源码 pin 或你 workflow 中的编译配置；所有原有源码断言、manifest 断言均通过。

## 编译输入

- Profile: `mediatek/filogic` · `dinstar_ds100-256m`（仅256MiB NAND，230m UBI布局）。
- ImmortalWrt `tuqipei/immortalwrt:ds100-firmware` @ `685c1c807b089185b18979466c3b93303dad7fca`。
- LuCI `d350e7c51abb1a82488bc9c90ba65e4c5604e8b9`；packages `2ae29a3b91592a597af54299b48e99dd47d888fd`；QModem `cf4185da37e4b4c55d91508b359baaccb0ed8a86`。
- QModem 3.4.0_rc3；qfirehose 1.4.17-r1。
- 注意：按上传 workflow 原设定，Linux 源码 pin 仍是 `685c1c80…`，其 Linux DTS `model` 仍为 `Dinstar DS100 V2 256MiB SPI-NAND`，WPS Linux gpios 仍为 `GPIO_ACTIVE_HIGH`；本次 V3 是构建产物版本，未改 Linux 源。U-Boot FIP V3 的低有效修复属于 FIP，不等同于此固件源码已改。

## 产物校验

| 文件 | 大小 | SHA-256 |
|---|---:|---|
| `DS100_V3_ImmortalWrt_256m_squashfs-sysupgrade.bin` | 15,974,674 | `e03144efaac54b6d96f0a419d2a759f65f51a20e05b25b7b69c37f83152e881d` |
| `DS100_V3_ImmortalWrt_256m_initramfs-kernel.bin` | 15,126,980 | `ce099110699e7e6fa7b5cee36070f2f5d91f619c11572a2e7aed807fda01f62e` |
| `DS100_V3_ImmortalWrt_256m.manifest` | 8,700 | `6a555c6248fc50537d4c075c2414094463bf664da17f2b230d8be8d141da428c` |

- GitHub Actions firmware artifact digest：`sha256:d837e32060f31e94b900f81b30b1fb91b3b96c7848c0c04c16d595606de834a9`，本地下载 ZIP 的 SHA-256 与之相同。
- GitHub Actions build-log artifact digest：`sha256:55e9955660f6bc3f3823e4e740b1d71fb4718fa3c99b5d83b0c1394d100b1432`，`DS100_V3_ImmortalWrt_build-log.zip`（3,318,572 字节）与之相同。
- `sha256sums` 清单（固件3个文件）与 `packages/sha256sums`（APK）共11项全部校验通过。
- workflow 构建/收集阶段通过：sysupgrade、manifest、initramfs、`qmodem`、`qmodem`相关、`qfirehose`、`ds100`、`luci-app-ds100`、`luci-app-qmodem-next`、中文本地化包均在 manifest/产物中。没有生成独立 buildinfo（workflow 为可选）。

## 软件包（APK）

`DS100_V3_ImmortalWrt_256m_packages.zip` 内含：

- `qmodem-3.4.0_rc3-r1.apk`
- `qmodem-seal-3.4.0_rc3-r1.apk`
- `qmodem-settings-3.4.0_rc3-r1.apk`
- `qmodem-smsd-3.4.0_rc3-r1.apk`
- `qmodem-sms-3.4.0_rc3-r1.apk`（包名 libqmodem-sms）
- `luci-app-qmodem-next-3.4.0_rc3-r4.apk`
- `luci-i18n-qmodem-next-zh-cn-26.326.28011~cf4185d.apk`
- `qfirehose-1.4.17-r1.apk`
- `sha256sums`

这些 APK 是从本次构建树 `bin/` 收集的附加验证产物；主 sysupgrade/initramfs 已包含 manifest 中列出的包。

## 安装提醒

- 这是 **ImmortalWrt 固件 sysupgrade**，不是 FIP。不要把它写到 `0x3c0000` FIP 分区；FIP 仍使用 `DS100_FIP_V3…` 发布。
- 在当前可启动的 DS100 ImmortalWrt 上用 `sysupgrade -n DS100_V3_ImmortalWrt_256m_squashfs-sysupgrade.bin`（或 LuCI 固件升级，清除旧配置以避免跨版本残留）；保留配置升级需自行确认兼容。
- 仅 256MiB SPI-NAND DS100，230m 布局。先备份 bdinfo/Factory/重要配置；刷机有风险。
- `initramfs-kernel.bin` 供临时/恢复用途；正常持久升级用 squashfs-sysupgrade。
