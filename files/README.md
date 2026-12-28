# DS100 V1 构建源码快照

本目录是 DS100 V1 的构建输入快照；三个 V1 workflow 全部位于本仓库
`.github/workflows/`，分别固定到下列源码提交。

| 目录 | 对应源码 |
|---|---|
| `bl-mt798x-dhcpd/` | `tuqipei/bl-mt798x-dhcpd` `ds100-fip` @ `15099371764c6092c4439c0b527383aa89270afc` |
| `openwrt/` | `tuqipei/openwrt` `ds100-firmware` @ `811a18784dd9a193c89a05cc7f1e6d6d0864ba88` |
| `fanchmwrt-ds100/` | `tuqipei/fanchmwrt` `ds100-firmware` @ `10b1d5bf8c269a921896b8dc9eabfaa32f797f4b` |
| `luci-app-ds100/` | `tuqipei/luci` `master` @ `1ad0c5e9c63c05e745faee9e79c378d172425c4f` |

这里只保存 DS100 相关的新增/修改文件，不是完整 OpenWrt/FanchmWrt 源码树；
完整源码由 workflow 从上述提交下载，然后构建 V1。

V1 相关内容：

- FIP：仅 `120m`、`230m` 布局，没有 `64m`；ATF 使用 NMBM raw FIP。
- 固件：仅 `256m` profile，没有 `128m`；OpenWrt 与 FanchmWrt 两种同步构建。
- MAC：全部由 bdinfo `0xde00` 基地址派生（GMAC0/GMAC1/LAN/WAN/WiFi 2.4G/5G）。
