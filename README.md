# Dinstar DS100 自动化编译仓库（ImmortalWrt + 原厂 reset/wps FIP V13）

仓库：<https://github.com/tuqipei/ds100> · 更新记录：[CHANGELOG.md](CHANGELOG.md) · 固件：[docs/DS100_V2_RELEASE.md](docs/DS100_V2_RELEASE.md) · FIP：[docs/DS100_FIP_RELEASE.md](docs/DS100_FIP_RELEASE.md)

当前 **FIP V13** 发布页：<https://github.com/tuqipei/ds100/releases/tag/ds100-fip-v13-20261231>

## 当前维护范围

| workflow | 文件 | 产物 | 说明 |
|---|---|---|---|
| Build DS100 V2 ImmortalWrt Firmware | `.github/workflows/build-firmware-v2-immortalwrt.yml` | `ds100-V2-immortalwrt-firmware` | ImmortalWrt V2，QModem、中文、qfirehose |
| Build DS100 FIP (verbatim reset/wps, phandle 0x0d, FIP version in model) | `.github/workflows/build-fip.yml` | **`ds100-V13-fip`（唯一 FIP）** | 用户给的 reset/wps 节点原样编入（phandle `0x0d` 不改）；glbtn 无条件检查 reset+wps；型号字符串追加 `FIP V13` |

FanchmWrt/OpenWrt 支持已删除；两个 workflow 均 `workflow_dispatch`，push 不自动构建。

### 版本规则

- FIP 独立递增、不复用：V1 旧；V2、V3–V5、V9、V11、V12 已撤回；V6–V8、V10 未发布；**V13 当前**；下一次 **V14**。每次递增同时更新 **U-Boot 型号字符串中的 `FIP Vxx`**、workflow `DS100_VERSION`、产物文件名/artifact/Release、README/docs、`version.json`。
- ImmortalWrt 当前已发布 V2，下一次重编升 V3；`ds100-v2-20261229` 仅历史归档。

## 1. DS100 V2 ImmortalWrt 固件（qfirehose）

- ImmortalWrt `tuqipei/immortalwrt:ds100-firmware` @ `685c1c807b089185b18979466c3b93303dad7fca`
- LuCI `immortalwrt/luci@d350e7c51abb1a82488bc9c90ba65e4c5604e8b9`；Packages `immortalwrt/packages@2ae29a3b91592a597af54299b48e99dd47d888fd`
- QModem `tuqipei/QModem@cf4185da37e4b4c55d91508b359baaccb0ed8a86`（`3.4.0_rc3`，`qmodem` + `luci-app-qmodem-next`）
- qfirehose vendored `package/qfirehose/` `1.4.17-r1`；C 源 `nippynetworks/qfirehose@fbbb4feeea19c265a1ed01d5eedf72e33974bac5`，经 `tuqipei/qfirehose@81b0964` 固定。

workflow 固定源码/feeds，显式选择 `CONFIG_PACKAGE_qfirehose=y`、qmodem、luci-app-qmodem-next、ds100、luci-app-ds100、`CONFIG_LUCI_LANG_zh_Hans=y` 与 5 个中文包；defconfig 后断言，编译后断言 manifest 含 qfirehose/qmodem 并收集 qmodem/qfirehose `.apk`。产物：`DS100_V2_ImmortalWrt_256m_squashfs-sysupgrade.bin`、`…initramfs-kernel.bin`、`….manifest`、`packages/`、`sha256sums`、日志。

**qfirehose 只用于刷写 Quectel 5G 模组，不是刷写 DS100 主固件的工具。** 固件内 `/usr/bin/qfirehose`：匹配的模组固件解压到 `/tmp/qfirehose-fw/` 后 `qfirehose -f /tmp/qfirehose-fw/`。错配/断电可能使模组变砖；仅在 RM520N-GL 验证。V2 release 早于 qfirehose，不含它；下一次重编为 V3。

## 2. FIP V13：用户原厂 reset/wps 片段原样编译

目标设备：**Dinstar DS100 V4 (128/256MiB SPI-NAND)，256 MiB 内存，MTD 布局 230m**。内存节点 `reg=<0x40000000 0x10000000>` 即 256 MiB；`/mtd-layout` 保留 `120m`/`230m`，当前 V2 固件必须选择 **230m**。

用户要求原样编入的节点（现已在两份 `mt7981-ds100.dts` 的同一 `gpio-keys/bootph-all` 中，**0x0d、代码、极性均未改**）：

```dts
reset {
    label = "reset";
    linux,code = <0x198>;
    gpios = <0x0d 0x01 0x01>;
};

wps {
    label = "wps";
    linux,code = <0x211>;
    gpios = <0x0d 0x00 0x00>;
};
```

- 不再改你的片段为 `0x0b`。为了让它**原样可用**，把 U-Boot `pinctrl` 的 `gpio-controller` 子节点 phandle 由 `0x0b` 改为 `0x0d`，并把原有 `reset-gpios=<0x0b 0x27 0x00>` 同步为 `<0x0d 0x27 0x00>`；DTC 成功、无重复 phandle。这样 `0x0d` 确实指向 GPIO controller。`reset` = PIO1 低有效；`wps` = PIO0 高有效。
- `cmd/glbtn.c` 保持已验证参考 FIP 的兜底思路并匹配原厂标签：读取 env 前无条件加入 reset、wps 两个 by-label 检查项，随后追加 env 的额外键/GPIO。旧 `glbtn_key`（含 none）不能屏蔽两键。help：`DS100 always checks the hardware reset and wps keys as a fallback.`。
- **板卡显示版本**：`model = "Dinstar DS100 V4 (128/256MiB SPI-NAND) FIP V13";`。以后每次 FIP 递增都改这个 `FIP Vxx`（本次起生效）；硬件型号 V4 与内存大小保持实际值。
- 使用：断电 → 按住 RESET 或 WPS/MESH → 上电后继续按住，直到 U-Boot 串口 `glbtn` 完成约 4 秒计数并启动 httpd。建议上电后至少保持 **10 秒**，不要满 4 秒就松开。网线接 LAN，访问 `http://192.168.1.1/`（DHCP 从 `192.168.1.100` 起）。正常启动不要按键；原有失败自动进入/菜单进入 Web 保留。若仍失败请保存完整串口日志（`glbtn: checking …`、`is pressed for`）。
- 固定源码：`tuqipei/bl-mt798x-dhcpd:ds100-fip` @ `9454e01efbd22f3fbbbf64ed9d66776ee626ba2c`（父 `a205ef63…`）。快照 `files-v2/bl-mt798x-dhcpd/` 包含 verbatim DTS 两份与增强 glbtn.c。
- workflow 单 job `DS100_VERSION=V13`、`BL_REF=9454e01e…`：断言 reset/wps 名/label/code/gpios `<0x0d ...>`、`gpio-controller phandle 0x0d`、既有 `reset-gpios` 同步、`bootph-all`、model 含 `FIP V13`；检查 glbtn reset/wps 无条件兜底；构建后解 DTB 再验证；唯一 FIP+BL2，artifact `ds100-V13-fip`。
- 构建参数：`BOARD=ds100 VERSION=SP2 VARIANT=default MULTI_LAYOUT=1 FIXED_MTDPARTS=1 COPY_BL2=0 SILENT=Y TELNETD=1`。ATF `_NAND_NMBM=y`、FIP `0x3c0000`/2MiB。U-Boot 944,368 字节、DTB 11,928 字节；解编译有且仅有 reset、wps；phandle 0x0d 为 gpio-controller；DTB→u-boot.bin→FIP 嵌入链成立；u-boot.bin 含兜底 help 与 `FIP V13` model；尚未实机确认。
- 完整 FIP/BL2 哈希见 [docs/DS100_FIP_RELEASE.md](docs/DS100_FIP_RELEASE.md)。V12 的 0x0b 改写方案不符合“不要修改片段”，已撤回；V11 双低有效参考节点也撤回；V2/V3–V5/V9 撤回；V6–V8/V10 未发布，旧号不复用。

### 刷写约束

仅 256 MiB NAND DS100。UART/bootROM：BL2→`0x0`（1MiB），FIP→`0x3c0000`（2MiB）；u-boot-env `0x100000`、Factory `0x180000`、bdinfo `0x380000`、ubi `0x5c0000` 起。当前 V2 ImmortalWrt 只有 `256m` profile，必须选 `230m`；`120m` 无匹配固件，128MiB NAND 不支持。使用同包 FIP+BL2，不要把 FIP 当普通固件写入。

## 3. 固定源码总表

| 组件 | 仓库 | 分支 | commit |
|---|---|---|---|
| ImmortalWrt（下次重编） | `tuqipei/immortalwrt` | `ds100-firmware` | `685c1c807b089185b18979466c3b93303dad7fca` |
| QModem | `tuqipei/QModem` | `main` | `cf4185da37e4b4c55d91508b359baaccb0ed8a86` |
| LuCI feed | `immortalwrt/luci` | — | `d350e7c51abb1a82488bc9c90ba65e4c5604e8b9` |
| Packages feed | `immortalwrt/packages` | — | `2ae29a3b91592a597af54299b48e99dd47d888fd` |
| FIP/BL2（V13） | `tuqipei/bl-mt798x-dhcpd` | `ds100-fip` | `9454e01efbd22f3fbbbf64ed9d66776ee626ba2c` |

## 4. MAC 与 bdinfo

接口 MAC 由 bdinfo 偏移 `0xde00` 的 6 字节基址派生（GMAC0=base，GMAC1=+1，LAN=+2，WAN=+3，WiFi2.4G=+4，WiFi5G=+5）。`bdinfo/TR3000.mtd3.bdinfo.bin` 与 `bdinfo/DS100_bdinfo_256KiB.bin` 为 256KiB 备份，仅参考不编入固件。默认 root 密码 `root`，首次登录后立即修改。
