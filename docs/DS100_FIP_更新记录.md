# DS100 (MT7981) U-Boot FIP 更新记录

整理日期：2026-12-28

## 1. 目标与约束

| 项目 | 内容 |
|---|---|
| 设备 | Dinstar DS100，MT7981，SPI-NAND 256 MiB + NMBM |
| 目标 | 网页 failsafe 能更新 FIP / 固件；当前 V9 布局可选 120m / 230m（默认 120m）；升级完成不自动重启 |
| 唯一构建入口 | https://github.com/tuqipei/ds100-openwrt （BL_REF = 15099371764c6092c4439c0b527383aa89270afc） |
| 构建配方 | `BOARD=ds100 VERSION=SP2 VARIANT=default MULTI_LAYOUT=1 FIXED_MTDPARTS=1 TELNETD=1 COPY_BL2=0` |
| 组件版本 | ATF 20260123（SP2）、U-Boot uboot-mtk-20250711（2025.07.0-Mediatek） |

编译环境注意：需要 `env -u CC -u CXX`，否则 TF-A 会把宿主 gcc 当成 aarch64 交叉编译器报 `-mstrict-align`。

## 2. 版本一览

| 版本 | 日期 | 关键变化 | FIP 大小 | MD5 |
|---|---|---|---|---|
| V1 | 12-26 | 首版三布局，ubi 按内核 DT 对齐（0x7a80000 / 0xfa80000） | 985,148 | —（SHA-256 9611ab06…bab3） |
| V2 | 12-27 | 改用 ds100-openwrt 的 BL_REF，ubi 回落到 0x7280000 / 0xea80000 + ubi64 0x4000000 | 985,068 | 4a6ae07714c091990c69bf3acf24bee2 |
| V3 | 12-27 | 按 AX3000T 参考件配方升级到 SP2（ATF 20260123）+ telnetd | 988,632 | 8bbad95d32e9cafd88f0437a3014f551 |
| V4 | 12-27 | 按实机 `mtd list` 收敛为单布局，五分区，ubi 0x7200000 | 988,328 | 43e0b8d3a08ab54c324ea18b6858e3ba |
| V5 | 12-27 | 恢复三布局 64m/128m/256m（默认 64m）+ 升级后不自动重启 | 988,888 | b0e930c4ff836bf9c2d83cf358c3de5a |
| V6 | 12-27 | 修 `MTD partition 'fip' not found`（code 19）：布局 label 缺失时回退第一个节点 | 989,080 | 9ea7a6d426ef24ba0324644b517647aa |
| V7 | 12-27 | 添加 256KiB `bdinfo` 分区：factory 缩为 1.75MiB；布局 64m/122m/230m | 989,128 | 81e0cc3c69339a8a82b934c03bf619f0 |
| V8 | 12-27 | Factory 恢复 2MiB，bdinfo 移到 0x380000，FIP 移到 0x3c0000，UBI 起点 0x5c0000；布局 64m/120m/230m | 989,128 | c4388d6a14326efe14b18cfa2b600d10 |
| V8-fix | 12-28 | BL2 改回 NMBM raw FIP（FIP 0x3c0000），修复 `No volume named fip could be found`；run 52244199287 | 989,128 | 5eb58074b7719cd6e5ef11e53e1fdc17 |
| V9 | 12-28 | 删 64m 布局，保留 120m/230m；FIP/BL2 文件名加 DS100_V9；run 52250885513 | 988,968 | 1f42796e244cb690d60a75bdab50a87d |

BL2 随 ATF 版本变化：V1–V2 为 ATF 20250711 的 bl2（238,440 字节）；V3 起为 ATF 20260123 的 bl2（168,448 字节），V6 重编后 MD5 `b95ff3106f4396005e2c076f1c7a67c5`。

> 2026-12-28 修正：V8 初版 BL2 误用了 UBI FIP 卷查找，导致
> `UBI error: No volume named fip could be found`。修正版使用
> `_NAND_NMBM=y`，新 BL2 172,544 字节（MD5 `65f93e1ab0fe56fd77941c5cfadc9f3b`），
> 新 FIP MD5 `5eb58074b7719cd6e5ef11e53e1fdc17`。旧 V8 的
> c4388d6a / 6c05485b 版本已作废。

> V9（2026-12-28）：U-Boot 两个 DS100 DTS 删除 64m 布局节点（剩余 120m、230m）；新 FIP 988,968 字节，MD5 1f42796e244cb690d60a75bdab50a87d，SHA-256 84602328c548abd83474e5b376c38a57a83aaeb3b652bd92d60a76354fa45cb2；配套 BL2 172,544 字节，MD5 f564a357a6a56263ea470349373d87f5。

## 3. 各版改动说明

### V1（12-26）首版三布局
- 以 tuqipei/bl-mt798x-dhcpd@daee0826 源码树编译。
- 三套布局 ubi 分区按内核设备树的 `0x7a80000`（128m）/`0xfa80000`（256m）设定，另加 64m 的 `0x4000000`。
- 交付后实机验证失败，成为后续调整的起点。

### V2（12-27）切到 ds100-openwrt
- 按用户要求，只以 https://github.com/tuqipei/ds100-openwrt 为编译入口；其 build-fip.yml 钉住的 BL_REF 为 df54c77。
- 放弃 V1 的“顶到芯片末尾”取值：U-Boot 侧 nmbm0 可用区间受 NMBM 保留块限制，改用仓库 files/ 的 `0x7280000` / `0xea80000`。

### V3（12-27）照 AX3000T 参考件复刻配方
- 参考件 `fip-mt7981_xiaomi_ax3000t_SP2-...-multi-layout.bin`（971,672 字节）反查：BL31 大小 0xa294 与本地 SP2 编译结果一致，确认配方为 SP2 + fixed-parts + multi-layout + telnetd。
- 补齐 `TELNETD=1`，得到可 telnet 进 U-Boot 的版本。
- 已知差异：DS100 的 U-Boot 横幅只能为 2025.07.0，参考件是 2025.07.1（master 无 DS100 板级文件，无法对齐）。

### V4（12-27）单布局收敛
- 依据实机 `mtd list`：nmbm0 = 0x0–0xf000000（240 MiB），ubi 止于 0x7780000（0x7200000 = 114 MiB）。
- DTS 改为单一 `label="default"`，mtdparts = `nmbm0:1024k(bl2),512k(u-boot-env),2048k(factory),2048k(fip),0x7200000(ubi)`。
- 遗留：0x7780000 之后约 120.5 MiB 未使用。

### V5（12-27）三布局 + 刷完不重启
- DTS 恢复三布局：64m `0x4000000`（止于 0x4580000）、128m `0x7280000`（止于 0x7800000）、256m `0xea80000`（止于 0xf000000，正好铺满 nmbm0）。
- `failsafe/modules/upgrade.c`：`failsafe_auto_reboot_enabled()` 默认值 true 改为 false，可用 `setenv failsafe_auto_reboot 1` 恢复。
- `failsafe/core.c`：`do_httpd()` 在升级完成分支去掉 `do_reset()`，改为打印
  `*** Firmware upgrade finished - auto reboot disabled ***` /
  `*** Power-cycle or press reset, or use the web reboot button ***` 后重新进入 failsafe；网页手动重启通道保留。

### V6（12-27）修 code 19 分区缺失
- 现象：网页刷 FIP 报 `*** MTD partition 'fip' not found! ***`，`Failsafe: 'ATF FIP' image write FAILED (code 19)`。
- 原因链：FIP 升级按小写分区名 `fip` 查找（`bootmenu_mtd.c` 中 `.abbr = "fip"`，`get_mtd_device_nm()` 大小写敏感）→ 分区表由 `board_mtdparts_default()` 依据 env `mtd_layout` 精确匹配 `/mtd-layout` 子节点 label 生成 → 三个 label 只有 64m/128m/256m，缺 `default`，而 env 中 `mtd_layout` 一旦被清（例如执行 `env default -a`），`get_mtd_layout_label()` 回落为字符串 `"default"` → 匹配不到节点 → mtdids/mtdparts 为空 → 一个分区都不创建。（原厂 DTS 的分区名是大写 `FIP`，同样不满足小写查找。）
- 修复：`board/mediatek/common/mtd_layout.c` 的 `board_mtdparts_default()` 增加回退——请求的 label 在设备树中不存在时，取第一个布局节点（layout@0 = 64m），把 `mtd_layout` / `mtd_layout_label` 写回该 label，并打印
  `MTD layout: 'xxx' not found, falling back to 'yyy'`。
- 结果：不再存在“零分区”状态，`env default -a` 之后也能正常更新 FIP。

### V7（12-27）添加 bdinfo 分区（配套 V5 固件）
- `factory` 从 0x180000–0x380000（2MiB）缩为 0x180000–0x340000（1.75MiB）。
- 新增只读 `bdinfo` 分区：0x340000–0x380000（0x40000，256KiB）。
- `FIP` 仍从 0x380000 开始，`ubi` 仍从 0x580000 开始；三套布局的 UBI 容量改为
  0x4000000（64MiB）/ 0x7a00000（122MiB）/ 0xe600000（230MiB）。
- 原厂 factory 内容只用到约 0x9f000，尾部 0x340000–0x380000 原本为全 0xFF，
  拆分不会覆盖原厂 WiFi 校准数据。
- U-Boot 源码提交 `3770969b4a01c6046aa33760f9abee46e4aca445`；
  OpenWrt V5 源码提交 `d68972be996ded72cbae684767c2e1278f9cb62b`（内核 DTS 的 UBI
  也改为 0x7a00000 / 0xe600000，与 122m / 230m 布局一致）。
- V7 FIP（GitHub Actions run `52073729337`）：989,128 字节，
  SHA-256 `57b535f5a9412d4f5d852c084b56d1107b59607564bd41fbf39d06b0596f4474`，
  MD5 `81e0cc3c69339a8a82b934c03bf619f0`。

### V8（12-27）按实机 /proc/mtd 顺序调整分区与 FIP 偏移
- 分区顺序：`BL2` 0x0/1MiB、`u-boot-env` 0x100000/512KiB、
  `Factory` 0x180000/**2MiB**、`bdinfo` **0x380000/256KiB**、
  `FIP` **0x3c0000/2MiB**、`ubi` **0x5c0000** 起。
- 三套布局：`64m`（0x4000000）、`120m`（0x7800000）、`230m`（0xe600000）。
- 因为 FIP 偏移改变，ATF 配置加入 `OVERRIDE_FIP_BASE=0x3c0000`、
  `OVERRIDE_FIP_SIZE=0x200000`，并重新编译 BL2。
- U-Boot 源码提交 `d250b8b2df6bacf100629c09b49c5c3f28552449`；
  OpenWrt V7 源码提交 `ba0602bb82bd3fbaad6458b5b2cc94d2cbdc834f`。
- V8 FIP：989,128 字节，MD5 `c4388d6a14326efe14b18cfa2b600d10`，
  SHA-256 `e2a30bb95bfd7ec4889fdbb8c6ec19a2f497c7dab316bc7b5198546498d758d5`，
  run `52111487187`。
- V8 FIP 偏移改变了 bootROM/BL2 找 FIP 的位置，旧的 BL2 无法引导 V8 FIP；
  需要将本次构建的 BL2 和 V8 FIP 一起写入。

## 4. 实机问题与处置

| 现象 | 判断 | 处置 |
|---|---|---|
| 刷 128m sysupgrade 后 `vtbl_check: too large reserved_pebs 1703, good PEBs 960`（record 2 = rootfs_data） | 1703 个 LEB ≈ 213 MiB，只有 ubi ≥ ~218 MiB 才放得下；该机原为 256m 口径，新 FIP 却按 128m 建分区 | 自动 `Rebuilding UBI` 可写成功；但需把布局与固件口径对齐 |
| 刷完固件重启又进 Web failsafe | 写盘成功，失败发生在重启后的 boot 阶段；defconfig 中 `CONFIG_MTK_WEB_FAILSAFE_AFTER_BOOT_FAILURE=y`，boot 失败即拉 web | 尚未闭环，需 reset 之后的完整串口启动日志定位 |
| 刷 FIP 报 `MTD partition 'fip' not found`（code 19） | `mtd_layout` 丢失导致零分区 | 现场用 setenv 补回；V6 已从代码修复 |

现场恢复命令（旧 U-Boot 里执行，128m 为例）：

```
setenv mtd_layout 128m
setenv mtd_layout_label 128m
setenv mtdids nmbm0=nmbm0
setenv mtdparts 'nmbm0:1024k(bl2),512k(u-boot-env),2048k(factory),2048k(fip),0x7280000(ubi)'
saveenv
reset
```

## 5. 附录

### 5.1 布局表（三版共用前四段）

| label | mtdparts | ubi 区间 | 说明 |
|---|---|---|---|
| 64m | `nmbm0:1024k(bl2),512k(u-boot-env),2048k(factory),2048k(fip),0x4000000(ubi)` | 0x580000–0x4580000 | 任意容量闪存都放得下，V5/V6 默认项 |
| 128m | 同上，`0x7280000(ubi)` | 0x580000–0x7800000 | nmbm0 为 120 MiB 的片 |
| 256m | 同上，`0xea80000(ubi)` | 0x580000–0xf000000 | nmbm0 为 240 MiB 的片，刚好铺满 |

### 5.2 分区与 env 关键点
- 原厂分区：BL2 0x0/0x100000、u-boot-env 0x100000/0x80000、factory 0x180000/0x200000、fip 0x380000/0x200000、ubi 0x580000/0x4000000。
- 分区表优先级：env 变量 `mtdparts` 存在时直接使用；否则由 `board_mtdparts_default()` 按 `mtd_layout` 从 DTS 生成并写回 env。
- `CONFIG_ENV_SIZE=0x20000`、`ENV_SIZE_REDUND=0x80000`、`ENV_MTD_NAME="u-boot-env"`。

### 5.3 校验方法
- FIP 头 magic `0xAA640001`；TOC 自偏移 0x20 起每项 `<QQQ>`；最后一族 `offset + 0x28` 应等于文件长度。
- 内嵌 DTB 以 `0xd00dfeed` 定位，可用 `dtc -I dtb -O dts` 反编译核对 `/mtd-layout` 各节点 label 与 mtdparts。
- V6 实测：TOC 首项 0xb0 / 0xa294（BL31 41,620 字节），末族 0xf1770 + 0x28 = 0xf1798 = 989,080；DTB @0xcce78，11,824 字节。

### 5.4 产物位置

| 版本 | 目录 |
|---|---|
| V1 | `F:\7981-rg200u\DS100_FIP_3layout_20261226\` |
| V2 | `F:\7981-rg200u\DS100_FIP_V4_3layout\` |
| V3 | `F:\7981-rg200u\DS100_FIP_SP2_3layout\` |
| V4 | `F:\7981-rg200u\DS100_FIP_SP2_single_layout\` |
| V5 | `F:\7981-rg200u\DS100_FIP_3layout_noreboot\` |
| V6 | `F:\7981-rg200u\DS100_FIP_layoutfallback_20261227\` |
