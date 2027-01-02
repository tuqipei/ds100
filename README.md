# Dinstar DS100 自动化编译仓库（ImmortalWrt 固件 V4 RG200U-CN 精简版 + FIP V3）

仓库：<https://github.com/tuqipei/ds100> · 固件 V4：[docs/DS100_V4_FIRMWARE_RELEASE.md](docs/DS100_V4_FIRMWARE_RELEASE.md) · FIP：[docs/DS100_FIP_RELEASE.md](docs/DS100_FIP_RELEASE.md) · 更新记录`CHANGELOG.md`按用户要求留空。

当前固件发布：<https://github.com/tuqipei/ds100/releases/tag/ds100-v4-20270102>  
FIP 当前发布：<https://github.com/tuqipei/ds100/releases/tag/ds100-fip-v3-20261231>。GitHub 当前仅保留固件 V4 与 FIP V3 两个 Release；旧固件V3、FIP V2等已不在远端发布列表（本地历史输出仍在）。

## 当前版本

- **ImmortalWrt 固件 V4（2027-01-02）**：RG200U-CN 专用精简版，GitHub Actions run 53271091286 `success`，下一版 **V5**。
- U-Boot FIP **V3**：model `Dinstar DS100 V3 (128/256MiB SPI-NAND)`；下一版 V4。FIP 与固件版本独立。
- 目标：DS100 V4，256 MiB内存，256MiB SPI-NAND，230m UBI布局；仅支持256MiB NAND。

## V4 精简范围（282 → 222 包，删除60、增加0）

按用户要求只保留 **Quectel RG200U-CN**（QModem模式表：Quectel/Unisoc USB，支持 **ECM / MBIM / RNDIS / NCM**，不含QMI），并去掉 `qfirehose`。

### 删除

- **明确要求**：`qfirehose`；QModem可选 `qmodem-seal`、`ndisc6`。
- **QMI路径（RG200U-CN不使用）**：`kmod-qmi_wwan_q/f/s`、`kmod-usb-net-qmi-wwan`、`uqmi`。
- **其他连接管理器**：`quectel-CM-5G-M`。
- **其他厂商专用驱动**：`kmod-usb-net-huawei-cdc-ncm`、`kmod-usb-serial-qualcomm`。
- **通用USB串口转换器**：ch341/ch348/cp210x/ftdi/pl2303/simple/belkin/sierrawireless。
- **通用USB网卡/外设**：asix、asix-ax88179、rtl8150、rtl8152（及r8152-firmware）、aqc111、cdc-eem、cdc-subset、lan78xx、mcs7830、pegasus、smsc75xx/smsc95xx、dm9601-ether、ipheth、hso、sierrawireless、sr9700。
- **USB HID / 外接存储文件系统**：kmod-usb-hid（连带 hid/hid-generic/input-core）、kmod-usb-storage-uas、kmod-usb-storage-extras、kmod-fs-vfat/exfat/ntfs3及NLS/CRC依赖。
- **随之自动移除**：部分不再需要的PHY/MDIO/libsodium等依赖（完整名单及版本见 [V4发布说明](docs/DS100_V4_FIRMWARE_RELEASE.md) 与manifest）。

### 保留（RG200U-CN/DS100必需）

- `kmod-usb3`/`usb2`、`kmod-usb-storage`、`usb-modeswitch`、`kmod-usb-acm`、`kmod-usb-wdm`
- **ECM** `kmod-usb-net-cdc-ether`；**MBIM** `kmod-usb-net-cdc-mbim` + `umbim`；**RNDIS** `kmod-usb-net-rndis`；**NCM** `kmod-usb-net-cdc-ncm`
- **AT口** `kmod-usb-serial-option`（自动依赖`kmod-usb-serial-wwan`，二者均保留）
- QModem 3.4.0_rc3、luci-app-qmodem-next、qmodem-settings/smsd、libqmodem-sms、SMS/AT工具（tom_modem、sms-tool_q、sms-forwarder-next、modem_scan、ubus-at-daemon）
- DS100/luci-app-ds100、LuCI + 5个中文包、WiFi mt76/mt7915e/wpad、基础网络/防火墙/系统组件。
- `qmodem` Makefile精简：去掉QMI/quectel-CM/huawei-cdc-ncm/qualcomm serial依赖；保留 QModem UI/SMS 与上述接口。

## V4 源与构建

- ImmortalWrt `tuqipei/immortalwrt:ds100-firmware @ 883c86f0a8b2e1b9d547f82d571f6f5406f8ad20`：DS100 DEVICE_PACKAGES精简；Linux DTS `model = "Dinstar DS100 V4 256MiB SPI-NAND"`；WPS `GPIO_ACTIVE_LOW`（与U-Boot FIP V3串口实证一致）。
- QModem `tuqipei/QModem:ds100-rg200u-slim @ 8decc04bfd994b05f7d3b10e1e471fa1ce6ea4ca`（新分支；main仍是`cf4185da…`）。
- LuCI `d350e7c5…`、packages `2ae29a3b…` 保持固定；feeds先显式`git fetch --depth=1`再detach固定SHA。
- workflow `.github/workflows/build-firmware-v4-immortalwrt-slim.yml`（V3 firmware workflow已由V4替代）；run [53271091286](https://github.com/tuqipei/ds100/actions/runs/53271091286) 于2027-01-02 `success`。校验源包、配置负选、manifest必需/禁止清单；`SLIM_PACKAGE_COUNT=222`。
- 源码及metadata固定：`version.json`、`docs/DS100_V4_FIRMWARE_RELEASE.md`。

## V4 产物

- `DS100_V4_ImmortalWrt_256m_squashfs-sysupgrade.bin`：**15,145,234字节**，SHA-256 `0ce7988716b5625660f829e0ad8f647ea01fb8eceb68258ff74c9a8175c2f53a`（V3为15,974,674字节，缩小829,440字节）
- `DS100_V4_ImmortalWrt_256m_initramfs-kernel.bin`：14,395,276字节，SHA-256 `629617a8c76e0213d9ca5945dfb05a2863e327cbbadb5e7c4ce440058c3e5b6d`
- `DS100_V4_ImmortalWrt_256m.manifest`：6,790字节，SHA-256 `cdee59240d4650cccdd5be487df3950c15910b30210199a9aed5ee2685f53a34`（V3 8,700字节）
- Release另含：`DS100_V4_ImmortalWrt_256m_packages.zip`（6 APK+校验）、`DS100_V4_ImmortalWrt_20270102_bundle.zip`（32,860,532字节，SHA-256 `840d77790a868a0464300a6015b382972bb92e4551c3039980c78892755d10e1`）、`DS100_V4_ImmortalWrt_20270102_SHA256SUMS.txt`、README、build-log.zip。
- 校验：firmware sha256sums 3/3通过、packages 6/6通过；Actions firmware artifact ZIP SHA-256 `ef431e6823b83b4ac198fd9027b0e78cfa77cff0ab6d394f5388fffbfe233338`与API digest一致。**编译成功；RG200U-CN硬件识别/拨号尚未实机测试。**
- 使用：用 `sysupgrade -n DS100_V4_ImmortalWrt_256m_squashfs-sysupgrade.bin` 或LuCI清配置升级（先备份）。这是固件sysupgrade，不是FIP。若RG200U-CN实机识别异常，请保留`dmesg`、QModem日志以确认是否缺少特定驱动。

## FIP V3（U-Boot，另一独立产品线）

- serial实测V2：reset空闲state0、wps state1（未按）→自动进Web。FIP V3修正WPS为`GPIO_ACTIVE_LOW` `<0x0d 0x00 0x01>`；新增default=230m布局（原default缺失回退120m）；此前已修pinctrl reg-names。发布 `ds100-fip-v3-20261231`，旧V2保留但过时。
- FIP V3仅编U-Boot，编译时复用固定V2 BL2（SHA-256 a307a93d…），以后不重编BL2；`scripts/build-fip-reuse-bl2.sh`。FIP详情见[docs/DS100_FIP_RELEASE.md](docs/DS100_FIP_RELEASE.md)。

## 注意

V4 Linux DTS已改model V4和WPS低有效，但本次尚未实机验证固件内WPS行为；U-Boot FIP V3的WPS修复此前也只经静态验证，仍需实机串口确认。
