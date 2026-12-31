# Dinstar DS100 自动化编译仓库（新序列 FIP V1 / 按键诊断版）

仓库：<https://github.com/tuqipei/ds100> · 更新记录：[CHANGELOG.md](CHANGELOG.md) · 固件：[docs/DS100_V2_RELEASE.md](docs/DS100_V2_RELEASE.md) · FIP：[docs/DS100_FIP_RELEASE.md](docs/DS100_FIP_RELEASE.md)

当前发布：<https://github.com/tuqipei/ds100/releases/tag/ds100-fip-v1-20261231>

## 版本规则（用户要求：重新从 V1 开始）

- **FIP 版本重新从 V1 开始编号**：当前新版 **V1**，下一次 **V2**，以后顺序递增。之前旧序列 V1–V13（含旧原始 FIP V1）只作历史，不再使用其号。
- **板卡名只改 V 的数字，不追加别的文字**。U-Boot model 当前为：
  `Dinstar DS100 V1 (128/256MiB SPI-NAND)`。以后每次构建仅把 `V1` 改为 `V2`、`V3`…，不添加 “FIP …” 之类后缀。硬件实际型号按用户说明为 DS100 V4，但用户明确要求显示版本这样重新从 V1。
- 每次递增同时更新 workflow `DS100_VERSION`、FIP/BL2 文件名、artifact/Release、README/docs、`version.json`。
- ImmortalWrt 固件独立编号：当前已发布 V2，下一次重编 V3。

## 串口日志定位到真因

用户提供的启动日志（应用仍不能进入 Web）：

```
No valid glbtn_key/glbtn_gpio found
```

这证明 `glbtn` 执行到了，但 **按 label 的 `button` uclass 路径一个键也没有成功绑定**；因此前面只在 by-label 列表中预置 reset/wps 还不够。新 V1 做了两层修复：

1. 保留 `reset`、`wps` 两个 by-label 硬件键无条件预置（不依赖旧 env）。
2. 若任一 label 仍未加入检查列表，直接通过 `dm_gpio_lookup_name` 取 MT7981 pinctrl GPIO：**reset→`mt7981_pinctrl1` 低有效；wps→`mt7981_pinctrl0` 高有效**，绕过 button uclass。这样即使 `gpio-keys` 设备没绑定也能读到物理电平。
3. 加入串口诊断，启动时打印 env、key_count，及每个 button/gpio 的 label 和 state；若 direct fallback 失败也打印返回码。请把新 V1 启动串口日志发来，可明确看到 fallback 是否成功及何时检测为按下。

## 当前 FIP 新 V1

- 唯一 FIP：`DS100_V1_fip-mt7981_ds100_SP2-Yuzhii-dhcpd-fixed-parts-multi-layout_md5-1b88eb08b4dff273ccd9e01afc2f8a8d.bin`，986,912 字节；MD5 `1b88eb08b4dff273ccd9e01afc2f8a8d`，SHA-256 `6b5bfbfdb7a14aeb654d006000433b72482952a3c5b54b5c91ad0892459c0446`。
- 配套 BL2：172,544 字节；MD5 `dfbe120667d75887d93583994c52c9b7`，SHA-256 `f73b49eecf6f41781a346f9ee91db0a765779e637eccbd593e55d2aaf2fa87b6`。
- U-Boot 945,072 字节、DTB 11,920 字节。包内中文说明与本地资料含全部哈希、日志、解编译 DTB。
- workflow：`.github/workflows/build-fip.yml` 单 job、`DS100_VERSION=V1`、`BL_REF=2cc64e0a…`；快照/完整哈希见 docs 与 release。
- 固定 U-Boot 源：`tuqipei/bl-mt798x-dhcpd:ds100-fip @ 2cc64e0a2f2db7a4317544614dcf6bb68f22c37e`（父 `9454e01e…`）。

### 保留你给的节点原样（包括 0x0d）

两份 `mt7981-ds100.dts` 的同一 `gpio-keys/bootph-all`：

```dts
reset { label = "reset"; linux,code = <0x198>; gpios = <0x0d 0x01 0x01>; };
wps   { label = "wps";   linux,code = <0x211>; gpios = <0x0d 0x00 0x00>; };
```

片段未改。U-Boot 的 `pinctrl/gpio-controller` phandle 为 `0x0d`（原 `reset-gpios` 同步 `<0x0d 0x27 0x00>`），因此 0x0d 真正指向 GPIO controller。`bootph-all` 保留。

### 使用

断电 → 按住 **RESET 或 WPS/MESH** → 上电后持续按住，直到串口出现 `glbtn` 的计数/状态并启动 httpd；建议上电后至少保持 **10 秒**，不要满 4 秒就松开。网线接 LAN，访问 `http://192.168.1.1/`（DHCP 从 `192.168.1.100` 起）。正常启动不按键；原有失败自动进入/菜单进入 Web 保留。

**请在新 V1 启动后记录串口**，应包含：`glbtn: diag env ... key_count=...`、`glbtn: diag button/gpio '...' state=...`；若仍出现 `No valid...`，把完整日志发来以定位 direct fallback 错误。尚未实机确认修复成功。

## 刷写 / 硬件约束

目标：**DS100 V4，256 MiB 内存，230m MTD 布局**。memory reg `0x40000000 0x10000000` =256MiB；`/mtd-layout` 保留120m/230m，当前 V2 固件仅256m profile，必须选230m。仅256MiB NAND；120m无匹配固件，128MiB NAND不支持。

UART/bootROM：**BL2→`0x0`，FIP→`0x3c0000`**；分区 u-boot-env `0x100000`、Factory `0x180000`、bdinfo `0x380000`、ubi `0x5c0000` 起。使用同包 FIP+BL2；不要把 FIP 当普通固件写。

## ImmortalWrt V2（qfirehose）

ImmortalWrt `tuqipei/immortalwrt:ds100-firmware` @ `685c1c807b089185b18979466c3b93303dad7fca`；LuCI `d350e7c5…`、Packages `2ae29a3b…`；QModem `tuqipei/QModem@cf4185da…`（3.4.0_rc3，qmodem/luci-app-qmodem-next）；qfirehose `1.4.17-r1` vendored `package/qfirehose/`（C源 `nippynetworks/qfirehose@fbbb4fee…` 经 `tuqipei/qfirehose@81b0964`）。workflow 选择 `CONFIG_PACKAGE_qfirehose=y` 等、defconfig后断言、manifest断言并收集 qmodem/qfirehose apk。qfirehose 仅用于 Quectel 模组，不是刷主固件工具；详见 `files-v2/immortalwrt/package/qfirehose/`。当前 V2 release 早于 qfirehose；下一次重编 V3。

## MAC / bdinfo

接口 MAC 由 bdinfo 偏移 `0xde00` 的6字节基址派生（GMAC0 base、GMAC1 +1、LAN +2、WAN +3、WiFi2.4G +4、WiFi5G +5）。bdinfo 备份仅参考不编入固件。默认 root 密码 `root`，首次登录立即修改。
