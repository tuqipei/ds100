# Dinstar DS100 更新记录

更新日期：2026-12-28（Asia/Shanghai）

当前 FIP：**V9**；当前固件：**OpenWrt V9 + FanchmWrt V9（两种并行固件）**

发布页：<https://github.com/tuqipei/ds100-openwrt/releases/tag/ds100-v9-20261228>

## V9 — 删除 FIP 64m 布局与 128m 固件，文件名带版本（2026-12-28）

- **FIP V9**：只保留 `120m`、`230m` 两个 `/mtd-layout`，删除 `64m`
  （默认第一项变为 `120m`）。
  - Actions：run `52250885513`（成功）
  - U-Boot/ATF 源码提交：`15099371764c6092c4439c0b527383aa89270afc`
  - 文件：`DS100_V9_fip-mt7981_ds100_SP2-Yuzhii-dhcpd-fixed-parts-multi-layout_md5-1f42796e244cb690d60a75bdab50a87d.bin`
  - 988,968 字节；MD5 `1f42796e244cb690d60a75bdab50a87d`；
    SHA-256 `84602328c548abd83474e5b376c38a57a83aaeb3b652bd92d60a76354fa45cb2`
  - BL2：`DS100_V9_bl2-mt7981_ds100_SP2.bin`，172,544 字节；
    MD5 `f564a357a6a56263ea470349373d87f5`；
    SHA-256 `eac7b6e7c1c2cf1516003286008a4077c809ba6f2eb070e2c40b37e98320ff11`
- **OpenWrt V9**：删除 `128m` profile 和 DTS，只保留 `256m`；
  `Dinstar DS100 V9`、`/etc/ds100-release=V9`。
  - Actions：run `52250889140`（成功）
  - 源码：`tuqipei/openwrt@6670a393c2472f69e0ff72f2809bcd9430f4182f`
  - `DS100_V9_OpenWrt_256m_squashfs-sysupgrade.bin`：16,507,150 字节；
    SHA-256 `cfc44ffefe65d2a96dc9f5ebdfd09d0b634e5481e8cc945e4b6ba846e7bbce0c`
  - initramfs：15,458,012 字节；
    SHA-256 `22564bb613a5f15b38200acaee5aac4b6c881c9bb1cadb7c461c64f9286c0da4`
  - manifest：8,120 字节；
    SHA-256 `f0e7455986af0e39045fd157586535450fbb54d82d0057a58e15a7da52d193cb`
- **FanchmWrt V9**：删除 `128m` profile 和 DTS，只保留 `256m`；
  `Dinstar DS100 V9`、`/etc/ds100-release=V9`。
  - Actions：run `52250892844`（成功）
  - 源码：`tuqipei/fanchmwrt@699c173f9c9e807511698a0ff1100f79dbf90c8e`
  - `DS100_V9_FanchmWrt_256m_squashfs-sysupgrade.bin`：21,115,156 字节；
    SHA-256 `04d83c1452038fbb05815df2c4df500817b48606ff032fad8519ecb7b83e6968`
  - initramfs：19,636,376 字节；
    SHA-256 `8ea038c2480994a18c3d72ac3f155bae857db3822f46559a144b37ac58964fff`
  - manifest：13,243 字节；
    SHA-256 `60cd311adfa6deeddcb225541b169dc2f7c19b6b340d4828f33f3da12f6fffb1`
- 新增三个 V9 workflow（原 workflow 保留）：
  - `Build DS100 V9 FIP`：`.github/workflows/build-fip-v9.yml`
    → artifact `ds100-V9-fip`
  - `Build DS100 V9 OpenWrt Firmware`：`.github/workflows/build-firmware-v9-openwrt.yml`
    → artifact `ds100-V9-openwrt-firmware`
  - `Build DS100 V9 FanchmWrt Firmware`：`.github/workflows/build-firmware-v9-fanchmwrt.yml`
    → artifact `ds100-V9-fanchmwrt-firmware`
- V9 产物文件名均以 `DS100_V9_` 开头。
- **配对注意**：V9 固件只有 256m profile（内核 UBI 230MiB，0x5c0000 起），
  请选择 `230m` 布局；`120m` 布局仍在 FIP 中，但当前没有 V9 120m 固件 profile。
  `128m` 文件名固件已删除，不能在 128MiB NAND 上使用 V9 固件。
- 旧的 V7 FIP 归档已从仓库移除；旧 V8/V7 workflow 仍保留为手动触发。
## V8 FIP/BL2 修正：BL2 改用 NMBM raw FIP 加载（2026-12-28）

- 问题：此前 V8 BL2 用了 `_NAND_UBI=y`，启动时扫描 UBI 找 `fip` 卷并报
  `UBI error: No volume named fip could be found`，无法加载 FIP。
- 修复：ATF 配置改为 `_NAND_NMBM=y`（不再用 UBI 卷查找），保留
  `OVERRIDE_FIP_BASE=0x3c0000`、`OVERRIDE_FIP_SIZE=0x200000`。
- U-Boot/ATF 新提交 `d9e1bf7e1586578806400ed441fe8f83116759dc`；
  run `52244199287`（成功）。
- 新 V8 FIP：989,128 字节，MD5 `5eb58074b7719cd6e5ef11e53e1fdc17`，
  SHA-256 `30e81f3bbfb2e1f1b502b1a133fd5e164c65175e2ed9ef9bdf7834e40e3cc020`。
- 新 BL2：172,544 字节，MD5 `65f93e1ab0fe56fd77941c5cfadc9f3b`，
  SHA-256 `11042a26554dcd964e82e9d16ff4df348d19a2a5c7893085dfddb0cc6244ba36`。
- 旧的 V8 FIP/BL2（MD5 `c4388d6a...` / `6c05485b...`）已作废。

## 两种固件同步维护（2026-12-28）

- OpenWrt（V7 固件）和 FanchmWrt（V8 固件）是两种并行的固件，不是新旧替代。
  以后任何底层更新都必须同步更新两种固件，并分别运行两个 firmware workflow。
- OpenWrt V7：`tuqipei/openwrt@ba0602`；FanchmWrt V8：`tuqipei/fanchmwrt@fb267`。
- 两者共用 V8 FIP、配套 BL2 和相同的分区布局。

## 自动化编译 workflow（2026-12-28 保留）

- `Build DS100 V8 FIP`：`.github/workflows/build-fip-v8.yml`（V8 FIP + BL2）
- `Build DS100 V7 OpenWrt Firmware`：`.github/workflows/build-OpenWrt-v8.yml`
  （OpenWrt V7，`tuqipei/openwrt@ba0602`）
- `Build DS100 V8 FanchmWrt Firmware`：`.github/workflows/build-FanchmWrt-v8.yml`
  （FanchmWrt V8，`tuqipei/fanchmwrt@fb267`）

三个 workflow 均保留为手动触发（workflow_dispatch），不再在构建后删除。

## DS100 bdinfo 文件（2026-12-28）

- 新增 `bdinfo/DS100_bdinfo_256KiB.bin`：262,144 字节（0x40000），
  `0xde00`–`0xde05` 写入 `d4:0d:ab:2f:bc:08`（按要求使用 TR3000 的 MAC），
  其余全部 `0xFF`。
- 对应 LAN/WAN 按 `+2` / `+3` 派生（Factory 有独立字段时优先 Factory）。
- MD5 `9fded7465b77adf510513fd6699b8ea9`；
  SHA-256 `9d9597edbd395da0e7c4d98d8c2da2dbc075d30c4a1bf2c792f4c361b985b261`。
- 不保留 Cudy 的其它二进制数据；这是有意使用 TR3000 MAC，不是 DS100 原厂
  Factory `0x4` 的 `00:0c:43:26:60:18`。
- 写入 bdinfo 分区偏移 `0x380000` / 大小 `0x40000`；不需要重刷 FIP/BL2
  或 V7/V8 固件。附 `bdinfo/make_bdinfo.py` 生成脚本与 README。

## FanchmWrt 固件 V8 — 基于 tuqipei/fanchmwrt 25.12.7

- GitHub Actions：run `52124689144`（成功）
- 源码：`tuqipei/fanchmwrt` 分支 `ds100-firmware`，
  commit `fb267df9a36a4673f686bdd7f26027212591ce8e`
- 在 FanchmWrt 25.12.7 上移植 DS100：Factory 2MiB、bdinfo 0x380000、
  FIP 0x3c0000、UBI 0x5c0000 的 V8 布局；WiFi 默认开启；bdinfo MAC；
  luci-app-ds100；5G Modem 4.2.35。
- 保留 FanchmWrt 默认软件包：luci-theme-fanchmwrt、fwxd、luci-app-fwx-* 等
  （manifest 共 407 个包）；LuCI 使用 feeds 固定提交
  `4574ce50db23612dffab7edd4ea2c3ac4bdc72c6` 并叠加
  `feeds_patches/luci`。
- 固件（两个 sysupgrade 都 21,115,156 字节）：
  - 128m 文件名（配 120m 布局）：
    `26f4bdda58ffdce4bbadf3c762821eb537ac0cb0543bc4a47cb7a91cee258ce3`
  - 256m 文件名（配 230m 布局）：
    `0fbdddff963a0e923acc861a1e5241d9c381e084957522ab8f7bdd7879c5fb67`
- V8 FIP 和 BL2 不需要再次构建；继续使用 V8 FIP（run `52244199287`）及其
  配套 BL2，布局仍为 64m / 120m / 230m。
- 旧的纯 OpenWrt V7 固件（run `52111491948`）保留作回退。

## FIP V8 + 固件 V7 — Factory 2MiB + bdinfo 0x380000 + FIP 0x3c0000 + 120m 布局 + WiFi/bdinfo/LuCI

- FIP：989,128 字节，SHA-256
  `30e81f3bbfb2e1f1b502b1a133fd5e164c65175e2ed9ef9bdf7834e40e3cc020`，
  MD5 `5eb58074b7719cd6e5ef11e53e1fdc17`，run `52244199287`
- BL2：172,544 字节，MD5 `65f93e1ab0fe56fd77941c5cfadc9f3b`，
  SHA-256 `11042a26554dcd964e82e9d16ff4df348d19a2a5c7893085dfddb0cc6244ba36`
- U-Boot 源码提交 `d9e1bf7e1586578806400ed441fe8f83116759dc`
- OpenWrt 源码提交 `ba0602bb82bd3fbaad6458b5b2cc94d2cbdc834f`
- LuCI 源码提交 `f0ef4b4662ab7017d796907876c3f6748f987b98`
- luci-app-5gmodem 源码提交 `60b758c310501654afc03f811483fdae7fb9ab2e`
- 分区：BL2 0x0/1MiB、u-boot-env 0x100000/512KiB、Factory 0x180000/**2MiB**、
  bdinfo **0x380000/256KiB**、FIP **0x3c0000/2MiB**、ubi **0x5c0000** 起
- 布局：`64m`（ubi 0x4000000）、`120m`（ubi 0x7800000）、
  `230m`（ubi 0xe600000）；默认 64m
- ATF 配置启用 `OVERRIDE_FIP_BASE=0x3c0000`、`OVERRIDE_FIP_SIZE=0x200000`，
  BL2 跟着重新编译；必须把新 BL2 和 V8 FIP 一起用 UART/bootROM 写入。
- V7 固件（run `52111491948`）：
  - 128m 文件名：SHA-256 `433cfb63308edae31729f218a5050afd49a279233d51ea1a7cbd6d7daf498690`
  - 256m 文件名：SHA-256 `2fdb49e32b7c1a271f9f3ff60a6966c53a01ed51b9f17edd3c19d0fde8174375`
  - 内核 UBI：128m 文件名 = 0x5c0000 + 0x7800000（120MiB，配 120m 布局）；
    256m 文件名 = 0x5c0000 + 0xe600000（230MiB，配 230m 布局）
  - 新增 `bdinfo` nvmem MAC（0xde00），board.d 优先采用；无效回退 Factory 0x4
  - 新增 `/etc/uci-defaults/60-ds100-wireless`，首次启动启用 Wi-Fi（国家码 CN）
  - 5G Modem 升级到 4.2.35（含 Restart radio/QMI recovery），并新增
    `luci-app-ds100` 页面（板级 MAC 信息 + 重启 5G 射频按钮）
- 120m/230m 布局仅适用于 256MiB NAND（nmbm0 240MiB）；本次没有 64m 固件 profile。
- 因为 FIP 偏移改为 0x3c0000，旧 BL2 无法引导 V8 FIP；旧 U-Boot 网页升级也不能
  完成这次迁移，必须重刷 BL2 + FIP。

## FIP V7 + 固件 V5 — 256 KiB bdinfo 与 64m/122m/230m 布局

- FIP（run `52073729337`）：989,128 字节，
  SHA-256 `57b535f5a9412d4f5d852c084b56d1107b59607564bd41fbf39d06b0596f4474`，
  MD5 `81e0cc3c69339a8a82b934c03bf619f0`
- U-Boot 源码提交：`3770969b4a01c6046aa33760f9abee46e4aca445`
- OpenWrt V5 源码提交：`d68972be996ded72cbae684767c2e1278f9cb62b`
- 公共分区：`bl2` 1MiB、`u-boot-env` 512KiB、`factory` 1.75MiB（0x1c0000）、
  `bdinfo` **256KiB**（0x340000–0x380000）、`fip` 2MiB（0x380000 起）
- `/mtd-layout`：`64m`（ubi 0x4000000）、`122m`（ubi 0x7a00000）、
  `230m`（ubi 0xe600000）；默认 64m
- V5 固件（run `52079127608`）：
  - 128m profile：SHA-256 `8b7c8bd229de451ad40e31ca7a25306264e885bb22ca400217e1d29af634420e`，
    kernel DTS `ubi` = 0x580000 + 0x7a00000（122MiB，配 122m 布局）
  - 256m profile：SHA-256 `4336b53272f0e85a07d1b0064644e32b27793240c3ac52aaaa7a05ef6c0d01e3`，
    kernel DTS `ubi` = 0x580000 + 0xe600000（230MiB，配 230m 布局）
  - 两个 profile 均含 `factory` 1.75MiB + `bdinfo` 256KiB
- 122m / 230m 布局仅适用于 256MiB NAND（nmbm0 240MiB）；128MiB NAND 的
  nmbm0 只有 120MiB，不能使用 122m/230m 布局。本次没有 64m 布局的固件 profile。
- 保留 V6：SP2 / ATF 20260123、TELNETD=1、升级完不自动重启、布局缺失回退 64m、
  保存 mtdids/mtdparts、2.5G 链路等。
- 因加入 bdinfo 临时恢复的固件 workflow 已再次删除，仓库回到只编译 FIP。

## FIP V6 — 三布局、不自动重启、布局回退

- GitHub 重新构建 FIP：`d213f6d018e6d9a98e2463f7543cb617731315b1beb89bf6b60430e19d894c6e`
  （989,080 字节，MD5 `a0439ea7c116c60371a8c4f797023d04`，run `52061441348`）
- 线程本地同源码 FIP：`5f88248978b0bcf3e6b7c0888af9aacc5ba551ec9be1694bc7a6e41664bee28a`
  （MD5 `9ea7a6d426ef24ba0324644b517647aa`；哈希差异来自构建环境/时间）
- U-Boot 源码提交：`0b4f655842f04a484d2fdb3442b05f94ad8b1137`
- 配方：SP2 / ATF 20260123 + TELNETD=1 + MULTI_LAYOUT=1 + FIXED_MTDPARTS=1
- `/mtd-layout` 恢复三套：`64m`、`128m`、`256m`；默认 `64m`
- 升级完成后不自动重启，返回 failsafe 并提示手动断电/复位/网页重启；
  `setenv failsafe_auto_reboot 1` 可恢复自动重启
- `mtd_layout` 为空或 label 不存在时回退到第一个布局节点（64m），
  修复 `MTD partition 'fip' not found`（code 19）
- 保留 `mtdids`/`mtdparts` 生成结果与保存逻辑
- `files/` 增加 `failsafe/core.c`、`board/mediatek/common/mtd_layout.c`；
  U-Boot DTS、`upgrade.c` 同步为 V6
- 新增 `docs/DS100_FIP_更新记录.md`，整理 V1–V6 迭代及实机问题

## 当前交付（V3）

- FIP：`793881da9e0b0b9b16a9dad2ebb226b5f19f4bfe25e583564b5eda6322abbc62`
- 128MiB sysupgrade：`499986f3c51ba3989b7fced18bb76afc385dbdfefe378c14689a7000bdb39f4a`
- 256MiB sysupgrade：`7bb0b43f5c4cdee1767b22e2641142a7c9c2d090e23c7eb3160011849e51b354`
- GitHub Actions：https://github.com/tuqipei/ds100-openwrt/actions/runs/51919749115
- 自动编译仓库：https://github.com/tuqipei/ds100-openwrt

## V3 — 交换机端口重命名与 GitHub 编译整理

### 网络端口

- DTS 的 MT7531 交换机端口标签按物理顺序改为：
  `port@0 = wan`、`port@1 = lan1`、`port@2 = lan2`、`port@3 = lan3`
- `02_network` 同步为：默认 WAN = `wan`，LAN 网桥 = `lan1 lan2 lan3`
- 物理第一个 RJ45 口作为 WAN，其余三个口依次为 lan1、lan2、lan3

### 版本标识

- DTS model 改为 `Dinstar DS100 V3 ...`
- `/etc/ds100-release` 改为 `DS100_FIRMWARE_VERSION=V3`

### GitHub Actions

- `tuqipei/ds100-openwrt` 已整理为唯一的 DS100 编译仓库
- 自动编译拆成两个独立 workflow，且都只能手动触发（`workflow_dispatch`）：
  - `Build DS100 V3 FIP` → `ds100-V3-fip`
  - `Build DS100 V3 Firmware` → `ds100-V3-firmware`
- 旧的合并 workflow 已删除，不再同时编译 FIP 和固件
- `tuqipei/openwrt` 中旧的 DS100 编译 workflow 已手动禁用，只作为源码仓库
- 拆分后已实际运行 FIP-only workflow 验证成功（run `51932325488`）

### GitHub 仓库内容

- `.github/workflows/build-fip-v8.yml`
- `.github/workflows/build-firmware.yml`
- `README.md`、`VERSION.txt`、`version.json`
- `files/`：内核 DTS、U-Boot DTS、`02_network`、ds100 板级包、U-Boot/ATF 配置
- `patches/`：OpenWrt 与 U-Boot 的完整补丁

### V3 FIP 启动修复（只更新 FIP）

- 修复 U-Boot 启动日志中的：
  - `serial_mtk serial@11002000: baud clock not defined`
  - `No serial driver found`
  - `resetting ...`
- UART0 的 clocks 改用当前 U-Boot 支持的 `mediatek,mt7981-infracfg` provider
  和 `CLK_INFRA_UART0_CK`（clock id 31），并同步 assigned-clock parents
- SPI0 的 clocks 也改用当前 infracfg clock ID 和正确的 clock-names，避免后续
  SPI-NAND 环境加载时继续遇到旧 clock provider
- 只重新生成 FIP，V3 固件不需要重新编译或刷写
- U-Boot 源码提交：`4f0542b44d00805c4623e28ec722701800ff7e48`
- FIP 构建：https://github.com/tuqipei/ds100-openwrt/actions/runs/51952092253
- 新 FIP SHA-256：`7e1d300c2a83a9ff24b958c436d6d2404f4bb89393cb00370dc46e2416e7bb74`

### V3 FIP 链路修复（只更新 FIP）

- 现象：U-Boot 能打印菜单，但 TFTP 报 `ARP Retry count exceeded`，
  网页后台也无法打开
- 原因：原版 U-Boot DTB 将 GMAC0 与 MT7531 的 CPU 端口写成 sgmii / 1G；
  当前 MT7531 switch driver 需要 2500base-x / 2.5G 才会初始化
  SGMII CPU 端口
- 修改：`phy-mode = "2500base-x"`，`fixed-link speed = <2500>`（与内核 DTS 一致）
- U-Boot 源码提交：`74371aab98fea472993de956278ee6cace8a35c4`
- FIP 构建：https://github.com/tuqipei/ds100-openwrt/actions/runs/51958227686
- 新 FIP SHA-256：`77ced9fe152b408908efe7b05ec2a075b3528efcc330a121cb4812af5ac52bc2`
- 只更新 FIP，V3 固件不变

### V4 FIP NMBM 分区大小修复（只更新 FIP）

- 现象：升级时出现
  `mtd: partition "ubi" extends beyond the end of device "nmbm0" -- size truncated to 0xea80000`
  和 `ubi0 error: check_av: bad attaching information`，随后又回到 Web failsafe
- 原因：NMBM 会为自身管理预留 NAND 尾部块，上层 `nmbm0` 不是物理 NAND 全容量：
  - 256MiB NAND：`nmbm0` 为 240MiB，原 248M(ubi) 超出，被截断
  - 128MiB NAND：`nmbm0` 为 120MiB，原 120M(ubi) 也超出
- 修正 U-Boot `/mtd-layout`：
  - `128m` layout：`ubi` = `0x7280000`（从 0x580000 到 0x7800000）
  - `256m` layout：`ubi` = `0xea80000`（从 0x580000 到 0xf000000）
- U-Boot 源码提交：`daee08262d85f4b1f77af4dc037c6f931d9b3e5e`
- FIP 构建：https://github.com/tuqipei/ds100-openwrt/actions/runs/51960373316
- 新 FIP SHA-256：`0b7f253b8b07675d52121fc64166b4085ee7dfa99ea455aa65f71b93285b96e9`
- 按要求本次只编译 FIP，V4 固件未编译

### V4 FIP 自动重启与分区保留修复（只更新 FIP）

- 固件升级完成后不再停在 failsafe/命令行：bootstrap UI 下
  `failsafe_auto_reboot` 未设置时默认开启自动重启
- 保存 mtd layout 时不再清空 `mtdids`/`mtdparts`，并重新生成当前布局的分区表
- 修复升级后 `mtd list` 只有 spi-nand0/nmbm0、没有分区，导致
  `MTD partition 'fip'/'bl2'/'factory' not found` 的问题
- U-Boot 源码提交：`df54c77378d1994d0d8db6da51c45e4125b68d9f`
- FIP 构建：https://github.com/tuqipei/ds100-openwrt/actions/runs/51963773198
- 新 FIP SHA-256：`793881da9e0b0b9b16a9dad2ebb226b5f19f4bfe25e583564b5eda6322abbc62`
- 固件仍未重新编译

## V2 — U-Boot Ethernet 修复

- 修复 U-Boot 2025.07 的 Ethernet reset controller 问题：
  - 新增 `topmisc@11d10000`（`mediatek,mt7981-topmisc`）
  - Ethernet 节点增加 `mediatek,infracfg = <&topmisc>`
  - 解决 `Unable to get reset ctrl for frame engine` 与 `No ethernet found`
- DTS model 和 `/etc/ds100-release` 改为 V2
- 构建运行：固件 `51909117515`，FIP `51909069248`
- 固件 SHA-256：
  - 128MiB：`c04b000735820d039170c9fdecb60dcf8ad9352fe7c1e0ffc95798964d3aaaf4`
  - 256MiB：`33ee2c40b1715fb83d948a39aa4c52571ed6fae04eb5ac46d1d80030c98455bc`
- FIP SHA-256：`a6d046e33627bf9f4bcddb561f738a90c531e8a962002dce1b87b54571856c81`

## V1 — 第一个正式版本

- 首个带版本号的发布：model 为 `Dinstar DS100 V1 ...`，
  `/etc/ds100-release` 为 `DS100_FIRMWARE_VERSION=V1`
- U-Boot FIP 改为以原版备份 FIP 内嵌的 U-Boot DTB 为基线重建：
  - 补 `mediatek,hwver` 和 `0x08000000` hwver syscon，修复 `print_cpuinfo()` 失败
  - 补 `gpt_clk` / `timer@10008000`（`mediatek,mt7986-timer`）和 `tick-timer`
  - 补 `psci`、`bootph-all`、`u-boot,bootconf`
  - 加 `/mtd-layout` 的 `128m` 与 `256m` 条目
  - 保留原版 U-Boot 的时钟、pinctrl、SPI-NAND、MT7531 Ethernet 绑定
- 构建运行：固件 `51899864177`，FIP `51899805791`
- 固件 SHA-256：
  - 128MiB：`985aec157c87f849104182e2ba8428e4d3b8c71e21996af8cf9edf40855b8647`
  - 256MiB：`3387811a165a7d1800ef54f3976a33f9a88ab55489f51588a40834521d6b2ab5`
- FIP SHA-256：`8399f40c062adea649e3f7be1c6ffdd4700153fb92edf66c64367613b91a5dae`

## V1 之前的 DS100 初版改动

- 新增 DS100 128MiB / 256MiB 两个设备 profile 和独立 DTS
- 加入 `luci-app-5gmodem 4.2.32`、QMI connector 和 `fg360-mipc`
- 初始 root 密码改为 `root`（登录后请修改）
- 默认网络先配置为 `lan1` 作逻辑 WAN、`lan2`–`lan4` 为 LAN（V3 已改名为
  `wan` / `lan1`–`lan3`）
- 增加 USB 驱动：
  - USB3/XHCI、USB HID、USB 存储、UAS
  - vfat、exfat、ntfs3 文件系统
  - USB 串口：ch341、ch348、cp210x、ftdi、pl2303、simple、belkin 等
  - USB 网卡：asix、ax88179、rtl8150、rtl8152、aqc111、cdc-eem、cdc-subset、
    lan78xx、mcs7830、pegasus、smsc75xx、smsc95xx、dm9601、ipheth、hso 等
  - `usbutils`
- 早前 FIP 修复记录：
  - `66c19e93...`：CPU 缺少 `mediatek,hwver`，导致
    `initcall print_cpuinfo() failed`
  - `2cfc2a6e...`：缺少 MTK GPT timer 节点，导致
    `Could not initialize timer (err -19)`
  - 以上旧 FIP 均已废弃

## 当前固件行为

- 初始登录：`http://192.168.1.1/`，用户名 `root`，密码 `root`
- 默认 WAN：`wan`（第一个 RJ45 口）
- 默认 LAN：`lan1 lan2 lan3`（其余三个 RJ45 口，按顺序）
- 旧版 FIP、旧版固件均应以 V3 版本替代
