# Dinstar DS100 更新记录

更新日期：2026-12-31（Asia/Shanghai）  
当前：**FIP V13（用户 reset/wps 片段原样，phandle 0x0d；glbtn reset/wps 兜底；型号显示 FIP V13）**；ImmortalWrt 已发布 V2，下一次重编 V3。

## 2026-12-31（最终 V13）：片段不改直接编译；型号显示版本号

- 用户要求不修改其原厂 reset/wps 片段直接编译，并确认目标为 **Dinstar DS100 V4 (128/256MiB SPI-NAND)、256MiB 内存、MTD 230m**。V12 曾把片段 phandle 改成 0x0b，已撤回/删除 Release，版本不复用。
- V13 两份 `mt7981-ds100.dts` 的同一 `gpio-keys/bootph-all` 原样包含：`reset { label="reset"; linux,code=<0x198>; gpios=<0x0d 0x01 0x01>; }`（PIO1 低有效）与 `wps { label="wps"; linux,code=<0x211>; gpios=<0x0d 0x00 0x00>; }`（PIO0 高有效）。不改片段，改为把 U-Boot pinctrl 的 gpio-controller 子节点 phandle 由 0x0b 改为 **0x0d**，原有 `reset-gpios=<0x0b 0x27 0x00>` 同步 `<0x0d 0x27 0x00>`；0x0d 原先空闲，DTC 成功且最终解编译确认指向 GPIO controller。
- glbtn：保留参考 FIP 的兜底思路并适配原厂标签，`cmd/glbtn.c` 读取 env 前无条件加入 reset、wps 两个 by-label 检查项，随后追加 env 的键/GPIO。旧 `glbtn_key`（含 none）不能屏蔽恢复键。help `DS100 always checks the hardware reset and wps keys as a fallback.`。
- **以后版本号也写进 U-Boot 显示**：`model = "Dinstar DS100 V4 (128/256MiB SPI-NAND) FIP V13";`，以后每次 FIP 递增同步更新 `FIP Vxx`。内存 reg `0x40000000 0x10000000` =256MiB，MTD `/mtd-layout` 230m 保持可用；硬件型号 V4 不变。
- U-Boot `ds100-fip` 新 commit `9454e01efbd22f3fbbbf64ed9d66776ee626ba2c`（父 `a205ef63…`）：两份 DTS 改为 verbatim phandle0x0d + gpio-controller/reset-gpios 改0x0d + model FIP V13；glbtn 无变化。快照同步。
- workflow `.github/workflows/build-fip.yml` 单 job、`DS100_VERSION=V13`、`BL_REF=9454e01e…`：断言用户 reset/wps 两节点/gpios `<0x0d …>`、`phandle=<0x0d>`、reset-gpios、bootph-all、model 含 FIP V13；断言 glbtn reset/wps 兜底；构建后解 DTB 复核；产物 `DS100_V13_fip-…` + `DS100_V13_bl2-…`，artifact ds100-V13-fip。
- 本地 Docker Linux 编译（未触发 Actions）：FIP 986,208 字节，MD5 `5dd1846af2632a6a744662c28d56f9f5`，SHA-256 `6510591ef34ad8bce8efec56cc8bcb154b19b26e7803f8737472fc83e10813bb`。BL2 172,544 字节，MD5 `06b9a65d7c16a6076b591b1d51d443e8`，SHA-256 `e43ac46ca05715b8d86fcb7c809f8f5804c66e32cd16082bde0d1d35b7912dc7`。U-Boot 944,368 字节、DTB 11,928 字节。
- 验证：解编译 DTB 仅有 reset/wps 两节点，与用户片段逐值一致（0x0d），gpio-controller phandle0x0d、reset-gpios同步、bootph-all在位、model显示 FIP V13；DTB在u-boot.bin及FIP，u-boot.bin也在FIP；u-boot.bin含新glbtn兜底help和FIP V13 model；MD5与文件名一致。尚未实机确认。
- 使用：断电→按住RESET或WPS/MESH→上电持续按住，直到串口glbtn约4秒计数完成并启动httpd；建议≥10秒。LAN访问 `http://192.168.1.1/`。若失败保留完整串口日志。版本：**V13 当前 → 下次 V14**；V12/V11/V9/V3–V5/V2撤回；V6–V8/V10未发布；固件当前V2、下次V3。Release `ds100-fip-v13-20261231`；旧 FIP Release/tag 删除。

## 2026-12-31（已撤回/历史）

- V12：按用户原厂 reset/wps 文案但将 phandle改写为0x0b并让 gpio-controller 保持0x0b；用户要求片段不改，故撤回。
- V11：移植360T7参考 FIP 的 reset-button/mesh-button 双低有效与 glbtn reset/mesh 兜底；与用户指定原厂 reset/wps 节点不符撤回。参考 FIP（MD5 5b5aef09b64a15540374c4286c8ed61a）可进Web，其关键发现是 glbtn 有 reset 永远兜底、启动设默认 glbtn_key=reset,wps,mesh，而非完全依赖旧env。
- V9（reset+wps高有效但旧env-only glbtn）实机失败撤回；V10未同步glbtn未发布；V6–V8分别编译未发布；V3–V5全低旧glbtn实机失败撤回；V2撤回。版本号不复用。
- ImmortalWrt `090a1f93…` 加 qfirehose（vendored package `package/qfirehose/` 1.4.17-r1，filogic.mk与workflow config/manifest/apk收集）；`52978c90…` 曾误改WPS低有效，`685c1c80…` 恢复原厂高有效；只源码修正，未重编固件。
- FanchmWrt/OpenWrt 支持已删除；仓库由 ds100-openwrt 更名 ds100；历史Release旧目标固件仅归档。旧 FIP V1 SHA-256 d51ed6a5081c0c56ea7dde60eef68e7f1a8bbb2e5c9c8d03c3792c031919c3ed；旧 BL2 0ccccfa825c8a18b87b067f5c062708fa5b8e5aa05d2e2a7e3e446e689cb1d64。
