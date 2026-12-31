# Dinstar DS100 更新记录

更新日期：2026-12-31（Asia/Shanghai）  
当前：**新序列 FIP V2（pinctrl reg-names 修复；板卡显示仅 V2）**；仓库只保留此 V2 Release/tag；ImmortalWrt 当前版本 V2、下一次重编 V3。

## 2026-12-31（收尾）：只保留 V2，清理旧发布；BL2 固定复用

- 按用户要求只保留当前 V2：删除了 GitHub 旧 Releases `ds100-v1-20261228`、`ds100-v2-20261229` 及其 tags；删除全部 9 个旧 Actions artifacts（旧 V1/V2 firmware、FanchmWrt/OpenWrt 产物等）。剩余唯一 Release/tag：`ds100-fip-v2-20261231`。本地删除旧版本的 FIP build 目录、旧 build/verify 日志，只保留 V2 的构建与证据。
- **以后不用每次重编 BL2**：checkin 固定 V2 BL2 `files-v2/bl-mt798x-dhcpd/prebuilt/DS100_V2_bl2-mt7981_ds100_SP2.bin`（SHA-256 a307a93d...）与固定 FIP 模板 `…/DS100_V2_fip-template.bin`（SHA-256 8fda4f35...，含固定 BL31）。新增 `scripts/build-fip-reuse-bl2.sh`：只编 U-Boot、构建 host fiptool、`fiptool update --nt-fw` 替换模板 BL33/U-Boot 并重算 checksum，不编译 ATF/BL2；之后每版都复用 V2 BL2，不再产生新的 BL2 哈希/资产名。workflow 改为调用该脚本，验证 out 只有一个 `DS100_${VERSION}_fip-*.bin` 且固定 `DS100_V2_bl2-...bin` 的 SHA-256 始终等于 a307a93d...。本次没有产生新 FIP 版本。

## 2026-12-31（新 V2）：-22 根因修复 pinctrl reg-names

- 用户新 V1 串口：`reset label unavailable, direct GPIO1 fallback ret=-22`、`wps ... GPIO0 ... ret=-22`、`No valid glbtn_key/glbtn_gpio found`。`-22=-EINVAL`。核对 `pinctrl-mt7981.c`：驱动 `base_names = gpio,iocfg_rt,iocfg_rm,iocfg_rb,iocfg_lb,iocfg_bl,iocfg_tm,iocfg_tl,eint`，而 U-Boot DTS（来自Linux）`reg-names` 用 `gpio_base,iocfg_rt_base,...`，`mtk_pinctrl_common_probe()` 找不到地址返回 `-EINVAL`。pinctrl/GPIO没注册，button-gpio与dm_gpio_lookup_name都失败。可用360T7参考FIP DTB的pinctrl reg-names无 `_base`，一致。
- **V2修复**：两份 `mt7981-ds100.dts` 的 pinctrl `reg-names` 改为 `"gpio","iocfg_rt","iocfg_rm","iocfg_rb","iocfg_lb","iocfg_bl","iocfg_tm","iocfg_tl","eint"`。只改reg-names与model；用户reset/wps片段原样（gpios0x0d、code0x198/0x211、reset低有效wps高有效）、gpio-controller phandle0x0d、reset-gpios同步、bootph-all保留；glbtn.c保留by-label无条件reset/wps + direct GPIO fallback（mt7981_pinctrl1低有效、mt7981_pinctrl0高有效）+ diag。修复后GPIO可probe，待实机确认。
- 版本显示只改V数字：`model = "Dinstar DS100 V2 (128/256MiB SPI-NAND)"`（无FIP后缀）；新序列当前V2，下次V3。目标DS100 V4、256MiB内存、230m MTD布局；memory reg0x40000000 0x10000000；/mtd-layout 230m保留。
- U-Boot 新commit `fa28abe6494291c21603a9f308c0321d751aae25`（父 `2cc64e0a…`）：两份DTS的reg-names与model。workflow `DS100_VERSION=V2`、`BL_REF=fa28abe6…`，断言驱动兼容reg-names无`gpio_base`、用户节点/0x0d/phandle、model V2、glbtn fallback+diag；artifact `ds100-V2-fip`。
- 本地Docker编译（未触发Actions）：V2 FIP `DS100_V2_fip-mt7981_ds100_SP2-Yuzhii-dhcpd-fixed-parts-multi-layout_md5-17dcc251ee635361c66c37069caea1ca.bin`，986,880字节，MD5 `17dcc251ee635361c66c37069caea1ca`，SHA-256 `8fda4f35d192eea5a3ceb39cf21196aff6d2535e8beff09a9284677daf01cfd7`。BL2 `DS100_V2_bl2-mt7981_ds100_SP2.bin`，172,544字节，MD5 `4991cc4872a5431c8eec5c6377702c68`，SHA-256 `a307a93d071c360bb4d86a1c95c2ddf3d90e49b694ab9d41d6a7c3a731ac411a`。U-Boot945,040字节、DTB11,880字节。
- 验证：解DTB reg-names为`gpio\0iocfg_rt\0...\0eint`（无_base）；仅reset/wps两节点、gpios0x0d、phandle0x0d、reset-gpios同步、bootph-all；model仅V2；DTB在u-boot.bin与FIP，u-boot.bin也在FIP；u-boot.bin含diag/direct fallback字符串。MD5一致。待实机V2串口确认。
- Release `ds100-fip-v2-20261231`；新V1、旧V13及其它旧号撤回/删除。固件当前V2归档仍存在，不含qfirehose。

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
