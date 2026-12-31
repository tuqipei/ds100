# Dinstar DS100 自动化编译仓库（ImmortalWrt + 参考版按键 FIP）

仓库地址：<https://github.com/tuqipei/ds100>（由 `tuqipei/ds100-openwrt` 改名）
更新记录：[CHANGELOG.md](CHANGELOG.md) · 固件说明：[docs/DS100_V2_RELEASE.md](docs/DS100_V2_RELEASE.md) · FIP 说明：[docs/DS100_FIP_RELEASE.md](docs/DS100_FIP_RELEASE.md)

当前 **FIP V11（移植已验证的 360T7 按键功能）** 发布页：<https://github.com/tuqipei/ds100/releases/tag/ds100-fip-v11-20261231>

## 当前维护范围（2026-12-31）

| workflow | 文件 | 产物 | 说明 |
|---|---|---|---|
| **Build DS100 V2 ImmortalWrt Firmware** | `.github/workflows/build-firmware-v2-immortalwrt.yml` | `ds100-V2-immortalwrt-firmware` | ImmortalWrt V2，含 QModem、中文和 **qfirehose** |
| **Build DS100 FIP (verified 360T7 reset/mesh button logic)** | `.github/workflows/build-fip.yml` | **`ds100-V11-fip`（唯一 FIP）** | 单个 FIP：`reset-button` 与 `mesh-button` 均低有效；`glbtn` 始终检查 reset/mesh 作兜底 |

**FanchmWrt 与 OpenWrt 支持已删除**。两个 workflow 都是 `workflow_dispatch`，push 不自动构建。Actions：<https://github.com/tuqipei/ds100/actions>。

### 版本号规则

- FIP 独立编号、每次新编译/发布顺序 +1，不复用。V1 旧版 → V2/V3–V5（撤回）→ V6–V8（分别编译未发布）→ V9（撤回，仍无法触发）→ V10（未发布，构建树未含 glbtn 更新）→ **V11（当前最终版）** → 下一次从 **V12** 开始。
- ImmortalWrt 当前已发布 V2；下一次重编按规则升 V3。`ds100-v2-20261229` 仍是历史归档。

## 1. DS100 V2 ImmortalWrt 固件（含 qfirehose）

| 输入 | 固定位置 |
|---|---|
| ImmortalWrt | `tuqipei/immortalwrt` 分支 `ds100-firmware` @ `685c1c807b089185b18979466c3b93303dad7fca` |
| LuCI feed | `immortalwrt/luci@d350e7c51abb1a82488bc9c90ba65e4c5604e8b9` |
| Packages feed | `immortalwrt/packages@2ae29a3b91592a597af54299b48e99dd47d888fd` |
| QModem | `tuqipei/QModem@cf4185da37e4b4c55d91508b359baaccb0ed8a86`，`3.4.0_rc3`，`qmodem` + `luci-app-qmodem-next` |
| qfirehose | vendored 在 ImmortalWrt `package/qfirehose/`，`1.4.17-r1`；C 源 `nippynetworks/qfirehose@fbbb4feeea19c265a1ed01d5eedf72e33974bac5`，经 `tuqipei/qfirehose@81b0964` 固定 |

workflow 固定源码/feeds，选择 `CONFIG_PACKAGE_qfirehose=y`、qmodem、luci-app-qmodem-next、ds100、luci-app-ds100、`CONFIG_LUCI_LANG_zh_Hans=y` 和 5 个中文包；defconfig 后断言，编译后断言 manifest 含 qfirehose/qmodem 并收集 qmodem/qfirehose `.apk`。产物为 `DS100_V2_ImmortalWrt_256m_squashfs-sysupgrade.bin`、`…initramfs-kernel.bin`、`….manifest`、`packages/`、`sha256sums` 和日志。

**qfirehose 仅用于刷写 Quectel 5G 模组固件，不是刷写 DS100 主固件的工具。** 固件内 `/usr/bin/qfirehose`：

```sh
mkdir -p /tmp/qfirehose-fw
# 解压与你的模组型号/版本完全匹配的 Quectel 固件到该目录
qfirehose -f /tmp/qfirehose-fw/
```

仅在 RM520N-GL 验证；必须用匹配的官方模组固件，刷错/断电可能使模组变砖；上游 v1.4.11 有风险，本包固定 1.4.17。详见 `files-v2/immortalwrt/package/qfirehose/`。2026-12-29 V2 release 早于 qfirehose，不含该工具；下一次重编为 V3。

## 2. FIP V11：移植已确认能进 Web 的 360T7 按键功能

参考文件：`d:\Users\Administrator\Downloads\fip-mt7981_qihoo_360t7_SP2-Yuzhii-dhcpd-fixed-parts_md5-5b5aef09b64a15540374c4286c8ed61a_20261030-121357.bin`（MD5 `5b5aef09b64a15540374c4286c8ed61a`，SHA-256 `b7d31a8d9f7167b4cace6177131beaf5e955970ebe17d67ec5799665efffea09`）。解包其 U-Boot DTB 和二进制后确认：

- DTB 的 `gpio-keys` 有两个节点：`reset-button { label="reset"; linux,code=<0x198>; gpios=<0x0a 0x01 0x01>; }` 与 `mesh-button { label="mesh"; linux,code=<0x109>; gpios=<0x0a 0x00 0x01>; }`，**二者都低电平有效**。360T7 的 GPIO controller phandle 是 `0x0a`；DS100 U-Boot 为 `0x0b`，对应为 `<0x0b 0x01 0x01>`、`<0x0b 0x00 0x01>`。
- 参考 U-Boot 的 `glbtn` 帮助/二进制字符串含 “reset key is always included as a fallback check item”，并在启动时设置默认 `glbtn_key=reset,wps,mesh`。也就是说，即使环境里留有旧的 `glbtn_key`，reset 仍会被检查；默认还同时检查 mesh。

V11 把这两点都移植到 DS100：一个 `gpio-keys/bootph-all` 节点同时包含 `reset-button`（label reset，PIO1，低有效）和 `mesh-button`（label mesh，PIO0，低有效）；DS100 的 `glbtn.c` 无条件预置 reset 与 mesh 两个硬件检查项，再追加 env 指定的额外键。因此旧的 `glbtn_key` 不再能屏蔽恢复键，单次编译、单个 FIP 即可用 RESET 或原 WPS/MESH 物理键进入 Web。WPS 与 MESH 是同一物理 PIO0 键，参考实现的软件节点为 `mesh`。

**使用**：断电 → 按住 **RESET 或 WPS/MESH**（任选其一）→ 上电并保持，直到串口 `glbtn` 完成约 4 秒计数并启动 httpd（建议至少保持 10 秒，不要上电满 4 秒就松开）。网线接 LAN，访问 `http://192.168.1.1/`（DHCP 从 `192.168.1.100` 起）。正常启动不要按键；原有启动失败自动进入/菜单进入 Web 保留。串口重点：`glbtn: checking …`、`is pressed for`。参考 FIP 已在 360T7 上证明可进 Web；本 V11 完成本地编译和静态验证，**尚待 DS100 实机确认**。此前 V9 使用 reset+wps 高有效和旧 glbtn，用户反馈仍无法进入，已撤回。

### 固定源码、构建和验证

- `tuqipei/bl-mt798x-dhcpd` 分支 `ds100-fip` commit `37e810a07177096fdafc8d49160d8cec73c6028c`（父 `02ac9ae1…`）。
- 快照：`files-v2/bl-mt798x-dhcpd/` 含合并 `mt7981-ds100.dts` 两份和修改后的 `cmd/glbtn.c`。
- `.github/workflows/build-fip.yml` 单 job、`DS100_VERSION=V11`、`BL_REF=37e810a…`：断言两节点/键码/都低有效/`bootph-all`、`glbtn.c` 无条件预置 reset+mesh；编译后解编译 DTB 复核；只收集一个 `DS100_V11_fip-…bin` + `DS100_V11_bl2-…bin`，artifact `ds100-V11-fip`。
- 构建参数：`BOARD=ds100 VERSION=SP2 VARIANT=default MULTI_LAYOUT=1 FIXED_MTDPARTS=1 COPY_BL2=0 SILENT=Y TELNETD=1`
- ATF：`atf-20260123` 的 DS100 defconfig，`_NAND_NMBM=y`、FIP `0x3c0000`/2 MiB。U-Boot 944,368 字节、DTB 11,936 字节；解编译只有 `reset-button`、`mesh-button` 两节点，GPIO cell 与参考一致；DTB 字节在 `u-boot.bin` 及 FIP，`u-boot.bin` 也在 FIP；FIP 含新 glbtn 的 DS100 fallback 帮助字符串。
- 分区：BL2 `0x0`、u-boot-env `0x100000`、Factory `0x180000`、bdinfo `0x380000`、FIP `0x3c0000`、ubi `0x5c0000` 起。UART/bootROM 写 **BL2→`0x0`，FIP→`0x3c0000`**。
- 仅 256 MiB NAND；当前 V2 固件只有 `256m` profile，必须选 **`230m`** 布局；`120m` 无匹配固件；128 MiB NAND 不支持。不要将 FIP 当普通固件刷写。
- 完整哈希见 [docs/DS100_FIP_RELEASE.md](docs/DS100_FIP_RELEASE.md)。

## 3. 固定源码总表

| 组件 | 仓库 | 分支 | commit |
|---|---|---|---|
| ImmortalWrt | `tuqipei/immortalwrt` | `ds100-firmware` | `685c1c807b089185b18979466c3b93303dad7fca` |
| QModem | `tuqipei/QModem` | `main` | `cf4185da37e4b4c55d91508b359baaccb0ed8a86` |
| LuCI feed | `immortalwrt/luci` | — | `d350e7c51abb1a82488bc9c90ba65e4c5604e8b9` |
| Packages feed | `immortalwrt/packages` | — | `2ae29a3b91592a597af54299b48e99dd47d888fd` |
| FIP / BL2（V11） | `tuqipei/bl-mt798x-dhcpd` | `ds100-fip` | `37e810a07177096fdafc8d49160d8cec73c6028c` |

## 4. MAC 与 bdinfo

- 接口 MAC 由 bdinfo 偏移 `0xde00` 的 6 字节基址派生：GMAC0=base，GMAC1=base+1，LAN=base+2，WAN=base+3，WiFi2.4G=base+4，WiFi5G=base+5。
- `bdinfo/TR3000.mtd3.bdinfo.bin` 与 `bdinfo/DS100_bdinfo_256KiB.bin` 为 256 KiB 备份（SHA-256 `24424c1d92aa7f4ef9fa2d36063ecc13982060bdaa7c758ae82f2e1e67b1e690`），仅参考不编入固件；写入偏移 `0x380000`，仅用于兼容的 256 MiB DS100/TR3000。
- 默认 root 密码 `root`，首次登录后立即修改。
