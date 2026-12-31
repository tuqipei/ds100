# Dinstar DS100 更新记录

更新日期：2026-12-31（Asia/Shanghai）  
当前版本：**FIP V12（原厂 reset/wps 节点 + glbtn 无条件 reset/wps 兜底）**；ImmortalWrt 当前已发布 V2，下一次重编升 V3。

## 2026-12-31（最终 V12）：按用户要求合入原厂 reset/wps 节点

- 用户指定 DTS：`reset { label="reset"; linux,code=<0x198>; gpios=<0x0d 0x01 0x01>; }`、`wps { label="wps"; linux,code=<0x211>; gpios=<0x0d 0x00 0x00>; }`。两份 `mt7981-ds100.dts` 的同一 `gpio-keys/bootph-all` 已改用该两节点（名 `reset`、`wps`）：reset=PIO1 低有效，wps=PIO0 高有效；原厂 Linux pio phandle 0x0d 换成 DS100 U-Boot gpio controller 子节点 phandle 0x0b（`<0x0b 0x01 0x01>`、`<0x0b 0x00 0x00>`），label/键码/引脚/极性不变。
- 保留从可用 360T7 FIP 归纳的恢复键兜底：其 glbtn 始终检查 reset、启动设默认 `glbtn_key=reset,wps,mesh`。V12 `cmd/glbtn.c` 在解析 env 前无条件加入 reset 与 wps 两个 by-label 键，然后追加 env 额外键/GPIO；即使 u-boot-env 有旧 `glbtn_key` 或 none，RESET 与 WPS/MESH 仍检查。help 改为 `DS100 always checks the hardware reset and wps keys as a fallback.`。V11 的 reset-button/mesh-button 双低有效方案不符合用户指定原厂节点，已撤回。
- U-Boot `ds100-fip` 新 commit `a205ef630f1f6038e3b739a8fe847a6775e5d02f`（父 `37e810a0…`）：两份 DTS + `cmd/glbtn.c`。快照 `files-v2/bl-mt798x-dhcpd/` 同步（含 glbtn.c）。
- workflow `.github/workflows/build-fip.yml` 单 job、`DS100_VERSION=V12`、`BL_REF=a205ef63…`：检查 reset/wps 节点/标签/键码/各 GPIO、对应低/高有效、bootph-all、无 mesh-button；检查 glbtn.c reset/wps 两个无条件 add_key 与新 help；构建后解 DTB 复核；只产出一个 FIP+BL2，artifact `ds100-V12-fip`。
- 本地 Docker Linux 编译成功（未触发 Actions）：唯一 FIP `DS100_V12_fip-mt7981_ds100_SP2-Yuzhii-dhcpd-fixed-parts-multi-layout_md5-73ab4f8b012c6c6077b31c5505b99589.bin`，986,192 字节，MD5 `73ab4f8b012c6c6077b31c5505b99589`，SHA-256 `6fcdb78b96b6d33afdb3454043f8b41f162c41fc5030e76ca8f67a8190dd4038`。BL2 `DS100_V12_bl2-mt7981_ds100_SP2.bin`，172,544 字节，MD5 `83bade0e13be64803396874d2a839eae`，SHA-256 `255f60c9935172a7f51f05f80489cc63544963fa995b85387da4f219a1959eef`。U-Boot 944,352 字节、DTB 11,920 字节。
- 验证：解编译 DTB 的 gpio-keys 有且仅有 reset、wps 两节点；reset label reset/code 0x198/gpios `<0x0b 0x01 0x01>` 低有效；wps label wps/code 0x211/gpios `<0x0b 0x00 0x00>` 高有效；bootph-all 在位；无 V11 节点；DTB 在 u-boot.bin 与 FIP，u-boot.bin 也在 FIP；u-boot.bin 含新 glbtn 字符串 `DS100 always checks the hardware reset and wps keys as a fallback.`（确认新代码已编入）；MD5 与文件名一致。参考 FIP 在 360T7 已可进 Web，本 V12 尚待 DS100 实机确认。
- 使用：断电 → 按住 RESET 或 WPS/MESH → 上电后持续按住，直到 U-Boot glbtn 约 4 秒计数完成并启动 httpd；建议至少保持 10 秒，不要满 4 秒就松。网线接 LAN 访问 `http://192.168.1.1/`。若仍失败请保存完整串口日志（重点 `glbtn: checking …`、`is pressed for`）。
- 版本：V1 旧；V2、V3–V5、V9、V11 已撤回（Release/tag/资产删除）；V6–V8、V10 未发布；**V12 最终当前**，下一次全新编译从 **V13** 开始。Release `ds100-fip-v12-20261231`。固件独立：当前已发布 V2，下次重编 V3。

## 2026-12-31（历史更正与撤回）

- V11（移植参考 360T7 的 reset-button+mesh-button 双低有效、glbtn reset/mesh 兜底）因用户明确要求改用原厂 reset/wps 节点而撤回；参考 FIP（360T7，MD5 `5b5aef09b64a15540374c4286c8ed61a`）确认可进 Web，其关键发现是 glbtn 不仅依赖 env：reset 永远作为兜底、启动设默认 `glbtn_key=reset,wps,mesh`。V12 采用其兜底思路但标签匹配 DS100 原厂 reset/wps。
- V9（reset+wps 高有效但旧 env-only glbtn）实机失败撤回；V10 是未同步 glbtn 的未发布中间构建；V6–V8 为分别构建未发布；V2、V3–V5 因极性错误/旧 glbtn 无法触发已撤回。版本号不复用。
- ImmortalWrt `090a1f93…` 增加 qfirehose（vendored `package/qfirehose/` 1.4.17-r1，filogic.mk、workflow config/manifest/apk 收集）。`52978c90…` 曾误改 WPS 低有效，`685c1c80…` 按原厂恢复高有效；workflow pin `685c1c80…`，只源码修正，未重编固件。
- FanchmWrt/OpenWrt 支持已删除（workflow、旧 files/、files-v2/fanchmwrt-ds100/、DS100_V1_RELEASE.md）；GitHub 仓库由 ds100-openwrt 改名 ds100；旧 Release 旧目标资产仅归档。旧 FIP V1 SHA-256 d51ed6a5081c0c56ea7dde60eef68e7f1a8bbb2e5c9c8d03c3792c031919c3ed；旧 BL2 SHA256 0ccccfa825c8a18b87b067f5c062708fa5b8e5aa05d2e2a7e3e446e689cb1d64。
