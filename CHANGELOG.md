# Dinstar DS100 更新记录

更新日期：2026-12-31（Asia/Shanghai）  
当前版本：**FIP V11（单个文件，移植已验证的 360T7 reset+mesh 按键与 glbtn 兜底功能）**；ImmortalWrt 当前已发布 V2，下一次重编按规则升 V3。

## 2026-12-31（最终 V11）：移植 360T7 已验证按键功能

- 用户提供可进入 U-Boot Web 的参考 FIP：`fip-mt7981_qihoo_360t7_SP2-Yuzhii-dhcpd-fixed-parts_md5-5b5aef09b64a15540374c4286c8ed61a_20261030-121357.bin`（963,128 字节，SHA-256 `b7d31a8d9f7167b4cace6177131beaf5e955970ebe17d67ec5799665efffea09`）。解包含其 U-Boot DTB（偏移 811864）与二进制：
  - `reset-button { label="reset"; linux,code=<0x198>; gpios=<0x0a 0x01 0x01>; }` 与 `mesh-button { label="mesh"; linux,code=<0x109>; gpios=<0x0a 0x00 0x01>; }`，**都低有效**；360T7 gpio phandle 0x0a → DS100 U-Boot 0x0b，即 reset `<0x0b 0x01 0x01>`、mesh `<0x0b 0x00 0x01>`。
  - 参考 glbtn 含 `reset key is always included as a fallback check item`，并在启动时设置默认 `glbtn_key=reset,wps,mesh`；即不单靠可能陈旧的 env。
- V11 把参考按键节点移植到同一 `gpio-keys/bootph-all`（同时含 reset-button、mesh-button，均低有效；WPS/MESH 共用 PIO0，按参考使用 mesh 标签）。修改 `cmd/glbtn.c`：读取 env 前无条件预置 reset 与 mesh 两个硬件键检查项，再追加 env 键；旧 `glbtn_key`（含 none）不再能屏蔽 recovery 键。help 更新。
- U-Boot 源 `tuqipei/bl-mt798x-dhcpd:ds100-fip` 新 commit `37e810a07177096fdafc8d49160d8cec73c6028c`（父 `02ac9ae1…`）：两份 `mt7981-ds100.dts` 与 `cmd/glbtn.c`。快照 `files-v2/bl-mt798x-dhcpd/` 同步（新增 `uboot-mtk-20250711/cmd/glbtn.c`）。
- workflow `.github/workflows/build-fip.yml` 单 job、`DS100_VERSION=V11`、`BL_REF=37e810a…`：断言 reset-button/mesh-button、code 0x198/0x109、gpios 都低有效、bootph-all、无旧 button-wps；断言 glbtn.c 无条件预置 reset/mesh 与新 help；构建后解 DTB 再验证；只产出一个 `DS100_V11_fip-…bin` + `DS100_V11_bl2-…bin`，artifact `ds100-V11-fip`。
- 本地 Docker Linux 编译成功（未触发 Actions）：FIP 986,208 字节，MD5 `e13f5c1964ada56472cb8e9050770e17`，SHA-256 `b63692ab07f5cb5a602501c94d9e3f4d1045352bd7085f045125207575416612`。BL2 172,544 字节，MD5 `a886ecb4522d2e900f64687152f90034`，SHA-256 `4fb6f76fb3e55d3950607d41f7f63609571d20ae54c978ace3145467c7af11d3`。U-Boot 944,368 字节，DTB 11,936 字节。
- 验证：解编译 DTB 有且仅有 reset-button（label reset、code 0x198、`<0x0b 0x01 0x01>` 低有效）与 mesh-button（label mesh、code 0x109、`<0x0b 0x00 0x01>` 低有效），bootph-all 在位；DTB 在 u-boot.bin 与 FIP，u-boot.bin 也在 FIP；u-boot.bin 含新 glbtn 字符串 `DS100 always checks the hardware reset and mesh keys as a fallback.`（确认已同步新 glbtn.c）。MD5 与文件名一致。
- 使用：断电 → 按住 RESET 或 WPS/MESH → 上电后持续按住，直到串口 glbtn 约 4 秒计数完成并启动 httpd；建议至少 10 秒，不要满 4 秒就松开。网线接 LAN 访问 `http://192.168.1.1/`。参考 FIP 在 360T7 上已证明可进 Web，本 V11 尚待 DS100 实机确认。
- 版本：V9（reset+wps 高有效、旧 glbtn，实机失败）及更早已撤回；V10 是未同步 glbtn.c 的中间编译，未发布；**V11 最终当前**，下一次全新编译从 **V12** 开始。Release `ds100-fip-v11-20261231`；V9 Release/tag/资产已删除。
- ImmortalWrt 的 Linux DTS 保持原厂记录（reset 低有效、wps 高有效）和 commit `685c1c80…`；本次只修改 FIP/U-Boot 与构建文档，未重新编译固件。下一次固件重编仍为 V3。

## 2026-12-31（历史更正与撤回）

- V2 与 V3–V5 因极性/旧 glbtn 实机无法触发，Release/tag/资产已删除；V6–V8 为按原厂 Linux DTB 极性分别编译但未发布的单键版，后被合并方向取代。V9 为 reset+wps 高有效、旧 glbtn 的合并版，用户反馈仍无法进入，也已撤回。版本号均不复用。
- 用户指定的原始备份 `firmware.dtb/dts`、`live.dtb/dts`、`firmware-roundtrip.dtb`、`roundtrip.dtb/dts` 显示 DS100 Linux 侧 reset=PIO1 低有效、wps=PIO0 高有效，无独立 mesh GPIO；这用于 ImmortalWrt Linux DTS。U-Boot FIP 的最终 V11 采用用户提供已验证可进 Web 的 360T7 FIP 的 reset+mesh 双低有效实现，而非继续依赖 Linux DTS 的 wps 节点/极性。
- ImmortalWrt `090a1f93…` 增加 qfirehose：vendored package `package/qfirehose/`（1.4.17-r1，C 源对应 nippynetworks/qfirehose@fbbb4fe，经 tuqipei/qfirehose@81b0964），filogic.mk 选择、workflow config/manifest 断言/apk 收集。`52978c90…` 曾误改 WPS 低有效，`685c1c80…` 恢复原厂高有效；只改源码/pin，未重编固件。
- FanchmWrt/OpenWrt 支持已删除（其三个 workflow、旧 files/、files-v2/fanchmwrt-ds100/、DS100_V1_RELEASE.md）；GitHub 仓库由 ds100-openwrt 改名 ds100；历史 Release 旧目标资产仅归档。
- 历史旧 FIP V1 SHA-256 d51ed6a5081c0c56ea7dde60eef68e7f1a8bbb2e5c9c8d03c3792c031919c3ed；旧 BL2 SHA-256 0ccccfa825c8a18b87b067f5c062708fa5b8e5aa05d2e2a7e3e446e689cb1d64。旧 V2 固件发布早于 qfirehose，仅历史归档。
