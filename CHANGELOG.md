# Dinstar DS100 更新记录

更新日期：2026-12-31（Asia/Shanghai）  
当前：**新序列 FIP V1（诊断+直接 GPIO 兜底；仅板卡显示 V1）**；ImmortalWrt 当前已发布 V2，下一次重编 V3。

## 2026-12-31（重新从 V1 开始）：串口定位 + direct GPIO fallback

- 用户提供启动日志 `No valid glbtn_key/glbtn_gpio found`，证明 `glbtn` 被执行但按 label 的 button uclass 路径 key_count=0，一个按键也未成功加入。之前的 by-label 无条件预置不能解决绑定失败。
- 用户要求：板卡显示只改版本数字、不追加别的文字，并重新从 V1 开始。U-Boot `model = "Dinstar DS100 V1 (128/256MiB SPI-NAND)"`（原为 V4… FIP V13，取消 FIP 后缀）；新序列 FIP **V1**，下一版 V2；以后只递增 `V1`→`V2`… 并与 FIP/产物版本同步。
- `cmd/glbtn.c` 新 V1 修复：保留无条件 by-label reset/wps 预置；若 label 仍不在检查列表，直接 `glbtn_add_gpio_key` 按 `mt7981_pinctrl1`（reset，低有效）与 `mt7981_pinctrl0`（wps，高有效）读取 GPIO，绕过 button uclass。新增诊断：direct fallback ret、`glbtn: diag env … key_count=…`、每个 button/gpio 的 label/state。请用实机新 V1 串口日志确认。
- 用户 reset/wps 片段保持原样（含 phandle0x0d）；gpio-controller phandle0x0d、reset-gpios同步，bootph-all在位。目标 DS100 V4、256MiB内存、230m布局；memory reg0x40000000 0x10000000，/mtd-layout 230m可用。
- U-Boot `ds100-fip` 新 commit `2cc64e0a2f2db7a4317544614dcf6bb68f22c37e`（父 `9454e01e…`）：两份 DTS model改 V1；glbtn加direct fallback与诊断。快照同步。
- workflow `.github/workflows/build-fip.yml` 单 job、`DS100_VERSION=V1`、`BL_REF=2cc64e0a…`：断言节点/gpios0x0d/phandle0x0d/bootph-all/model V1无后缀/glbtn无条件reset+wps/新fallback+diag字符串；构建后解DTB复核；artifact `ds100-V1-fip`。
- 本地 Docker Linux 编译（未触发 Actions）：新 V1 FIP `DS100_V1_fip-mt7981_ds100_SP2-Yuzhii-dhcpd-fixed-parts-multi-layout_md5-1b88eb08b4dff273ccd9e01afc2f8a8d.bin`，986,912 字节，MD5 `1b88eb08b4dff273ccd9e01afc2f8a8d`，SHA-256 `6b5bfbfdb7a14aeb654d006000433b72482952a3c5b54b5c91ad0892459c0446`。BL2 `DS100_V1_bl2-mt7981_ds100_SP2.bin`，172,544 字节，MD5 `dfbe120667d75887d93583994c52c9b7`，SHA-256 `f73b49eecf6f41781a346f9ee91db0a765779e637eccbd593e55d2aaf2fa87b6`。U-Boot945,072字节，DTB11,920字节。
- 验证：解编译 DTB 仅 reset/wps，两者 gpios0x0d 与用户片段一致；gpio-controller phandle0x0d、reset-gpios同步、bootph-all在位；model精确为Dinstar DS100 V1...无FIP后缀；DTB在u-boot.bin与FIP，u-boot.bin也在FIP；u-boot.bin含 diag 与 direct GPIO fallback 字符串；MD5与文件名一致。待实机确认。
- Release `ds100-fip-v1-20261231`（新序列）；此前旧序列 V13 Release/tag/资产已删除，更早旧号均已撤回/未发布。旧固件 V2 归档仍存在，不含 qfirehose。

## 历史要点（旧序列已结束）

- FIP V13（用户片段原样+phandle0x0d+model FIP V13）以及V12、V11、V9、V3–V5、V2均已撤回；V6–V8、V10未发布；V1旧原始版仅历史。用户要求新序列从V1重新开始，旧号不再使用。
- 从可用360T7参考FIP（MD5 5b5aef09b64a15540374c4286c8ed61a）确认：其 glbtn 有 reset 永远兜底、启动设默认 glbtn_key=reset,wps,mesh，不能只依赖旧env。相关思路在新V1保留。
- ImmortalWrt qfirehose：`090a1f93…` vendored package `package/qfirehose/`1.4.17-r1、filogic.mk选择、workflow断言/apk收集；`52978c90…`误改WPS低有效，`685c1c80…`恢复原厂高有效；当前pin `685c1c80…`。只源码修正未重编固件。
- FanchmWrt/OpenWrt 支持已删除；仓库由 ds100-openwrt 改名 ds100；旧 Release 旧目标固件仅历史归档。旧 FIP V1 SHA-256 d51ed6a5081c0c56ea7dde60eef68e7f1a8bbb2e5c9c8d03c3792c031919c3ed；旧 BL2 0ccccfa825c8a18b87b067f5c062708fa5b8e5aa05d2e2a7e3e446e689cb1d64。
