# DS100 ImmortalWrt V5 — 运维调试插件（本地编译）

构建日期：2027-01-02（Asia/Shanghai）  
构建方式：**本地 Docker Linux 编译** `ds100-immortalwrt-builder`，`make -j8 V=s`，**没有触发 GitHub Actions**。  
本地源版本：`r0-d839db1`；源固定 `tuqipei/immortalwrt:ds100-firmware @ d839db1b9ef0e53f062e4fe5039ed66a980d2abc`。

## V5 新增运维/调试插件

| 需求 | 实际新增包 | 版本 | 用途 / LuCI |
|---|---|---|---|
| 网页终端 | `luci-app-ttyd` + `ttyd` | app `0.261224.33286`；ttyd `1.7.7-r2` | LuCI→系统→终端，网页里调试模块/AT；依赖 libwebsockets-full23、libuv1 已自动带入 |
| 定时重启 | `luci-app-autoreboot` | `0.261224.33286` | LuCI 定时重启计划；自带 zh_Hans，另有 i18n 包 |
| 自定义命令 | `luci-app-commands` | `0.261224.33286` | LuCI 自定义重启模组、发送 AT 等脚本按钮 |
| 日志轮转 | `logrotate` | `3.22.0-r2` | 轮转/压缩日志，防闪存写满；自动带 libpopt0、libacl、libcap |
| 资源监控（轻量方案） | `luci-app-statistics` + collectd | app `0.261224.33286`；collectd `5.13.2-r2` | LuCI→统计：CPU、内存、负载、接口/流量、网络、Wi-Fi iwinfo；含 rrdtool1 1.0.50-r7/rrdtool模块 |
| 串口终端 | `picocom` | `3.1-r5` | 命令行串口调试（选用 picocom，不装 minicom） |
| USB 信息 | `usbutils` | `020-r1` | **V4 已内置**，本版继续保留；可 `lsusb`/`usb-devices` 查看 RG200U-CN |

同时加入对应的中文语言包：`luci-i18n-ttyd-zh-cn`、`luci-i18n-autoreboot-zh-cn`、`luci-i18n-commands-zh-cn`、`luci-i18n-statistics-zh-cn`。

### 没加入的

- **`luci-app-netdata` / `netdata`：未加入**。其运行时包含 C++/protobuf/bash/uv 等重依赖，常驻内存明显高于 collectd/rrdtool；按你“小内存谨慎”的提醒，本版用 `luci-app-statistics` 做监控。需要实时 Netdata 仪表盘可下一版单独做，不强塞进 256MiB 主固件。
- **`minicom`：未加入**。你写的是“picocom 或 minicom”，本版选用体积更小的 picocom。
- `qfirehose` 已在 V4 删除，本版仍不包含。QMI/uqmi/Quectel-CM/qmodem-seal/ndisc6 及通用USB/net/serial/外设文件系统包仍保持精简移除。

## 包数量与依赖

V5 manifest：**249 个包**（V4 222 + 新增27，移除0；另有29项版本号因本地feed快照与上次远程快照不同而变化）。

新增27项：

- 应用/终端：`luci-app-ttyd`、`luci-app-autoreboot`、`luci-app-commands`、`luci-app-statistics`、对应4个zh-cn i18n包、`ttyd`、`picocom`
- 监控：`collectd`、`collectd-mod-cpu`、`collectd-mod-interface`、`collectd-mod-iwinfo`、`collectd-mod-load`、`collectd-mod-memory`、`collectd-mod-network`、`collectd-mod-rrdtool`、`rrdtool1`
- 自动依赖：`libwebsockets-full23`、`libuv1`、`rrdtool1`相关`librrd1`、`libltdl7`；`logrotate`、`libpopt0`、`libacl`、`libcap`（rrdtool 1.0.50等）

`luci-app-statistics` 提供流量/CPU/内存/负载/接口等统计；RG200U-CN 蜂窝信号（RSRP/SINR等）仍由已有 **QModem 页面**查看，collectd statistics不直接读模组信号。

## 本地构建说明与差异

- 使用已有本地 `ds100-local-build` 的验证 feed 快照（`ds100-immortalwrt-src` 克隆到 `ds100-v5-immortalwrt-local-src`）和本地增量构建缓存；新源+V5包列表覆盖后，使用正确 `ds100-immortalwrt-builder` 镜像（带gawk/ccache）成功完成。
- **本地 feed 快照早于 V4 Actions 云端所拉 pin**：因此 V5 manifest 中 `luci-base` 等为 `0.261224.33286`（上一版云端是`26.358.33286~d350e7c`），`qmodem`等为`3.4.0_rc3-r0`（上一版云端`r1`）。V5新增插件包均来自本地feed并成功编入；QModem源码快照仍用本地feed，但应用了`ds100-rg200u-slim`发布的Makefile精简内容。若要与云端V4每个包版本完全一致，需要更新本地feed到最新pin后重编（会另起V6）。
- 本地构建中 collectd 的 GitHub/镜像下载曾卡住，已用校验匹配的 OpenWrt CDN tarball（SHA-256 `f037bb5d2d7c42b6659c6c2802ebe04a16e4ddf33d3db3239f1453d9d61d5e0e`）放入本地dl缓存后继续，最终编译成功。
- 模型：`Dinstar DS100 V5 256MiB SPI-NAND`；继续沿用V4精简后的RG200U-CN支持、WPS `GPIO_ACTIVE_LOW`。
- 仅256MiB NAND/230m布局；sysupgrade不是FIP。**编译成功并做manifest/哈希校验，尚未实机确认新插件运行。**

## V5 本地交付文件（SHA-256）

| 文件 | 大小 | SHA-256 |
|---|---:|---|
| `DS100_V5_ImmortalWrt_256m_squashfs-sysupgrade.bin` | 16,548,114 | `2b90851eef6b9a7e84d0a85d237694f29e0dbeb3c2653ad6ddc5e702932297aa` |
| `DS100_V5_ImmortalWrt_256m_initramfs-kernel.bin` | 15,556,044 | `47bc649697ea349de0c3a50310ed812e0e7c73f26513bf83b73876a6c4c00f41` |
| `DS100_V5_ImmortalWrt_256m.manifest` | 7,499 | `0014077e5337d93834fcce60a512a4c5606422750016018ccf0e8937d4277c44` |
| `DS100_V5_ImmortalWrt_256m_packages.zip`（159个已选APK，含新增插件及依赖） | 11,743,488 | `8f6fea0a9655947cb0b43d8dd8d202d45fbc027d1c814a8890646889102f1ec4` |
| `DS100_V5_ImmortalWrt_build-log.zip` | 53,492 | `305a3c0cea3db2ca2066f7a1d4718c69ea0596c2bbbe18e074f3c5196111b000` |

目标文件`sha256sums`（sysupgrade/initramfs/manifest）已`sha256sum -c`全部通过；APK按V5 manifest精确版本收集159个并另生成packages/sha256sums。相较V4 sysupgrade（15,145,234字节），V5增1,402,880字节。用 `sysupgrade -n DS100_V5_ImmortalWrt_256m_squashfs-sysupgrade.bin` 清配置升级前先备份；`luci-app-autoreboot`默认配置未改，所有功能需实机确认。
