# DS100 源码改动快照（ImmortalWrt + FIP V12）

当前只维护 ImmortalWrt 固件与 **FIP V12**（一个文件，原厂 reset/wps 节点 + 参考 FIP 的 glbtn 硬件兜底）；FanchmWrt/OpenWrt 已删除。

| 目录 | 源码 |
|---|---|
| `immortalwrt/` | `tuqipei/immortalwrt:ds100-firmware` @ `685c1c807b089185b18979466c3b93303dad7fca` |
| `luci-app-ds100/` | DS100 信息页、USB 模式、中文词条 |
| `bl-mt798x-dhcpd/` | `tuqipei/bl-mt798x-dhcpd:ds100-fip` @ `a205ef630f1f6038e3b739a8fe847a6775e5d02f`；含相同合并 DTS 两份与 `cmd/glbtn.c` |

这些是构建输入快照，不是完整源码；workflow 按固定 commit 下载完整源码。只有一个 FIP，不再有 variants。

## ImmortalWrt

- `package/qfirehose/`：vendored `1.4.17-r1`，C 源 `nippynetworks/qfirehose@fbbb4feeea19c265a1ed01d5eedf72e33974bac5`（经 `tuqipei/qfirehose@81b0964`）；`filogic.mk` 的 DS100 包列表选择 qfirehose；`package/ds100`、`luci-app-ds100`、DTS、网络/LED/MAC/升级等板级支持。
- qmodem `tuqipei/QModem@cf4185da37e4b4c55d91508b359baaccb0ed8a86`（3.4.0_rc3）；feeds LuCI `d350e7c5…`、Packages `2ae29a3b…`；`CONFIG_LUCI_LANG_zh_Hans=y` 与 5 个中文包。
- Linux DTS 保持原厂：reset=PIO1 低有效，wps=PIO0 高有效。此前一度误改低有效的 commit 已由 `685c1c80…` 恢复，qfirehose commit `090a1f93…` 保留；只源码修正，未重编固件。当前已发布 V2 早于 qfirehose，下次重编为 V3。

## FIP V12（U-Boot）

- 按用户指定的原厂 DTS，把以下两节点合入同一个 `gpio-keys`（含 `bootph-all`）：
  - `reset { label="reset"; linux,code=<0x198>; gpios=<0x0b 0x01 0x01>; }` → PIO1 低有效（原厂 Linux phandle 0x0d 换成 U-Boot 0x0b，其余不变）。
  - `wps { label="wps"; linux,code=<0x211>; gpios=<0x0b 0x00 0x00>; }` → PIO0 高有效（WPS/MESH 同一物理键，label 为 wps）。
- 参考已验证可进 Web 的 360T7 FIP 的关键发现：其 glbtn 有 reset 永远兜底、启动设默认 `glbtn_key=reset,wps,mesh`，不全依赖 env。本 V12 `cmd/glbtn.c` 在读取 env 前**无条件向检查列表加入 reset 与 wps 两个 DS100 标签**，之后再追加 env 的键/GPIO；旧 env（旧值或 none）不能屏蔽这两个恢复键。help 更新为 `DS100 always checks the hardware reset and wps keys as a fallback.`。
- V11 的参考版 reset-button/mesh-button 双低有效被本次用户指定节点取代并撤回；V2、V3–V5、V9 已撤回；V6–V8、V10 未发布。版本不重用，V12 为当前，下一次 V13；固件当前 V2、下次 V3。
- 构建参数：`BOARD=ds100 VERSION=SP2 VARIANT=default MULTI_LAYOUT=1 FIXED_MTDPARTS=1 COPY_BL2=0 SILENT=Y TELNETD=1`。
- V12 FIP：986,192 字节，MD5 `73ab4f8b012c6c6077b31c5505b99589`，SHA-256 `6fcdb78b96b6d33afdb3454043f8b41f162c41fc5030e76ca8f67a8190dd4038`。
- V12 BL2：172,544 字节，MD5 `83bade0e13be64803396874d2a839eae`，SHA-256 `255f60c9935172a7f51f05f80489cc63544963fa995b85387da4f219a1959eef`。U-Boot 944,352 字节，DTB 11,920 字节。
- 本地 Docker Linux 编译验证：解编译 DTB 有且仅有 reset/wps 两节点，label/code/GPIO 与用户原厂片段一致（phandle 转 U-Boot 0x0b）；`bootph-all` 在位；DTB 在 u-boot.bin 与 FIP，u-boot.bin 也在 FIP；u-boot.bin 含新 glbtn 兜底 help，确认编入新代码。尚未实机确认。
- 仅 256 MiB NAND、V2 固件使用 230m 布局；120m 无匹配固件，128MiB 不支持。
