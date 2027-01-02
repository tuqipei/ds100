# Dinstar DS100 自动化编译仓库（ImmortalWrt 固件 V5 本地构建 + FIP V3）

仓库：<https://github.com/tuqipei/ds100> · 固件 V5：[docs/DS100_V5_FIRMWARE_RELEASE.md](docs/DS100_V5_FIRMWARE_RELEASE.md) · FIP：[docs/DS100_FIP_RELEASE.md](docs/DS100_FIP_RELEASE.md) · `CHANGELOG.md`按用户要求留空。

**GitHub仓库当前仅保留两个Release/tag：固件 V5 <https://github.com/tuqipei/ds100/releases/tag/ds100-v5-20270102> 与最新 FIP V3 <https://github.com/tuqipei/ds100/releases/tag/ds100-fip-v3-20261231>。** V4 Release（含9个资产）、其tag与旧V3/V4 Actions artifacts，以及残留旧tag已按用户要求删除；旧版本只在本地历史资料中。

## 当前版本

- **ImmortalWrt 固件 V5（2027-01-02，本地 Docker 编译 `make -j8 V=s`，退出码0，未触发 GitHub Actions）**：V4 RG200U-CN 精简基础上增加运维/调试插件，下一版 V6。
- U-Boot FIP **V3**，下一版 V4；FIP与固件独立。
- 设备：DS100 V4，256 MiB内存，256MiB SPI-NAND，MTD 230m UBI布局；仅256MiB NAND。Linux DTS model现为`Dinstar DS100 V5 256MiB SPI-NAND`，WPS `GPIO_ACTIVE_LOW`。

## V5 新增插件（本地编入，249包= V4 222 +27）

| 功能 | 软件包 | 版本 | 说明 |
|---|---|---|---|
| 网页终端 | `luci-app-ttyd` + `ttyd` | app 0.261224.33286 / ttyd 1.7.7-r2 | LuCI网页终端，调试AT/模块；依赖libwebsockets-full23、libuv1 |
| 定时重启 | `luci-app-autoreboot` | 0.261224.33286 | 定时重启计划，自带zh_Hans并加i18n包 |
| 自定义命令 | `luci-app-commands` | 0.261224.33286 | LuCI自定义AT/重启模组脚本 |
| 日志轮转 | `logrotate` | 3.22.0-r2 | 防止日志占满闪存，带libpopt0/libacl/libcap |
| 资源监控 | `luci-app-statistics` + collectd | app 0.261224.33286 / collectd 5.13.2-r2 | CPU、内存、负载、接口/流量、网络、WiFi iwinfo；rrdtool1 1.0.50-r7 |
| 串口工具 | `picocom` | 3.1-r5 | 选picocom，不加入minicom |
| USB查看 | `usbutils` | 020-r1 | **V4已有**，本版继续保留（lsusb/usb-devices） |

对应的中文包：`luci-i18n-ttyd-zh-cn`、`luci-i18n-autoreboot-zh-cn`、`luci-i18n-commands-zh-cn`、`luci-i18n-statistics-zh-cn`均加入。

**未加入**：`luci-app-netdata`/`netdata`（C++/protobuf/bash/libuv重依赖，256MiB小内存谨慎，采用轻量 luci-app-statistics）；`minicom`（选择了picocom）。`qfirehose` 仍按之前要求不含；QMI/uqmi/Quectel-CM/qmodem-seal/ndisc6及通用USB外设/文件系统驱动仍保持V4精简移除。RG200U-CN 蜂窝信号仍看QModem页面，collectd统计不直接读模组信号。

## V5 产物（本地编译）

- `DS100_V5_ImmortalWrt_256m_squashfs-sysupgrade.bin`：16,548,114字节，SHA-256 `2b90851eef6b9a7e84d0a85d237694f29e0dbeb3c2653ad6ddc5e702932297aa`
- `DS100_V5_ImmortalWrt_256m_initramfs-kernel.bin`：15,556,044字节，SHA-256 `47bc649697ea349de0c3a50310ed812e0e7c73f26513bf83b73876a6c4c00f41`
- `DS100_V5_ImmortalWrt_256m.manifest`：7,499字节，SHA-256 `0014077e5337d93834fcce60a512a4c5606422750016018ccf0e8937d4277c44`（249包）
- Release/bundle追加：`DS100_V5_ImmortalWrt_256m_packages.zip`（159个与manifest精确版本匹配的APK，11,743,488字节，SHA-256 `8f6fea0a9655947cb0b43d8dd8d202d45fbc027d1c814a8890646889102f1ec4`）、`DS100_V5_ImmortalWrt_build-log.zip`（53,492字节）、`DS100_V5_ImmortalWrt_20270102_bundle.zip`（43,870,969字节，SHA-256 `99271dcbd32730bcd513536b36d1a268331b22536c700a38a17e2cc201795ada`）。
- 校验：sysupgrade/initramfs/manifest sha256sum 3/3通过；APK按manifest精确版本收集；V5 manifest比V4新增27、移除0。V5 sysupgrade比V4增加1,402,880字节。**编译成功但插件尚未实机验证**。

## V5 源与本地编译环境

- ImmortalWrt `tuqipei/immortalwrt:ds100-firmware @ d839db1b9ef0e53f062e4fe5039ed66a980d2abc`；QModem精简分支 `tuqipei/QModem:ds100-rg200u-slim @ 8decc04bfd994b05f7d3b10e1e471fa1ce6ea4ca`。
- 本地 Docker `ds100-immortalwrt-builder:latest`（带gawk/ccache）；`make -j8 V=s`退出0，模型 `Dinstar DS100 V5 256MiB SPI-NAND`，源版本戳`r0-d839db1`，base-files版本`270102.48403~d839db1`。
- **本地feed快照较旧**：V5 manifest中luci-base等为`0.261224.33286`（V4 Actions为`26.358...~d350e7c`），qmodem等为`3.4.0_rc3-r0`（V4 Actions为r1）；新增插件依赖和功能均成功编入。另有29项版本变化源于本地snapshot落后，若要与云端V4逐包版本一致需更新feed后重编为V6。
- 本地构建复用旧V2缓存并覆盖V5源码；初次误用FIP镜像（mawk）导致配置选择失败，换正确`ds100-immortalwrt-builder`解决；collectd5.13.2 tarball下载卡住，放入哈希匹配的OpenWrt CDN缓存（`f037bb5d...`）后重跑成功。
- workflow `.github/workflows/build-firmware-v5-immortalwrt-plugins.yml`已同步V5插件配置供将来使用，但**本次未触发Actions**。源码固定d839db1、配置断言、manifest必需/禁止清单和构建说明均在`docs/DS100_V5_FIRMWARE_RELEASE.md`与`version.json`记录。

## V4 RG200U-CN 精简背景

V4相对V3 282→222包，删除60个：qfirehose；QMI/qmi_wwan_q/f/s/uqmi；quectel-CM-5G-M；qmodem-seal、ndisc6；其他厂商/通用USB网卡、USB转串口、HID/UAS/storage extras、vfat/exfat/ntfs3等。保留RG200U-CN模式表所需ECM `cdc-ether`/MBIM `cdc-mbim`/RNDIS/`cdc-ncm`、AT口`usb-serial-option`及依赖`usb-serial-wwan`、`usb-storage`/`usb-modeswitch`/`umbim`/`usb-acm`/`usb-wdm`，QModem/LuCI/SMS工具/WiFi/DS100。详见V4发布说明与manifest。V4 sysupgrade 15,145,234字节。

## FIP V3（独立产品线）

- 串口实测V2: reset空闲state0、wps state1（未按）导致自动进Web；FIP V3 WPS改`GPIO_ACTIVE_LOW` `<0x0d 0x00 0x01>`，新增default=230m布局（原default缺失回退120m），此前pinctrl reg-names已修。发布`ds100-fip-v3-20261231`。
- FIP V3只编U-Boot并复用固定V2 BL2（SHA-256 a307a93d…），以后不重编BL2；`scripts/build-fip-reuse-bl2.sh`。详情见FIP说明。
