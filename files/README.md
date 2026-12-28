# DS100 V1 构建源码快照

本目录是 DS100 V1 的构建输入快照；三个 V1 workflow 全部位于本仓库
`.github/workflows/`，分别固定到下列源码提交。

| 目录 | 对应源码 |
|---|---|
| `bl-mt798x-dhcpd/` | `tuqipei/bl-mt798x-dhcpd` `ds100-fip` @ `15099371764c6092c4439c0b527383aa89270afc` |
| `openwrt/` | `tuqipei/openwrt` `ds100-firmware` @ `87f29bbefe248379c53c0e3608adcd10885bfc36` |
| `fanchmwrt-ds100/` | `tuqipei/fanchmwrt` `ds100-firmware` @ `73513af7697be237f3f741dc148ec41f7fc775fd` |
| `luci-app-ds100/` | `tuqipei/luci` `master` @ `8215bbcb3d6238f491239e8bb71ece779f6b83c1` |

QModem 是外部 feed，不在此目录复制完整源码；feed 固定为
`tuqipei/QModem@cf4185da37e4b4c55d91508b359baaccb0ed8a86`，version
`3.4.0_rc3`，选择 `qmodem` + `luci-app-qmodem-next`。

这里只保存 DS100 相关的新增/修改文件，不是完整 OpenWrt/FanchmWrt 源码树；
完整源码由 workflow 从上述提交下载，然后构建 V1。

V1 相关内容：

- FIP：仅 `120m`、`230m` 布局，没有 `64m`；ATF 使用 NMBM raw FIP。
- 固件：仅 `256m` profile，没有 `128m`；OpenWrt 与 FanchmWrt 两种同步构建。
- MAC：全部由 bdinfo `0xde00` 基地址派生（GMAC0/GMAC1/LAN/WAN/WiFi 2.4G/5G）。
