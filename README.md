# Dinstar DS100 自动化编译仓库（新序列 FIP V2 / pinctrl 修复版）

仓库：<https://github.com/tuqipei/ds100> · 更新记录：[CHANGELOG.md](CHANGELOG.md) · 固件：[docs/DS100_V2_RELEASE.md](docs/DS100_V2_RELEASE.md) · FIP：[docs/DS100_FIP_RELEASE.md](docs/DS100_FIP_RELEASE.md)

当前发布：<https://github.com/tuqipei/ds100/releases/tag/ds100-fip-v2-20261231>

## 版本规则（板卡显示只改 V 数字）

- 新序列 FIP：**V2 当前**（V1 为上一诊断版），下一次 **V3**；旧编号序列全部只作历史。
- U-Boot `model` 当前 `Dinstar DS100 V2 (128/256MiB SPI-NAND)`；不追加其它后缀。以后每次只把 V2 改成 V3…，并与 FIP 版本同步。用户给出的实际硬件是 DS100 V4，按用户要求显示版本从 V1 重启。
- ImmortalWrt 固件独立：已发布 V2，下一次重编 V3。

### BL2 固定复用（不再每次重编）

- 已验证的 V2 BL2 固定为 `files-v2/bl-mt798x-dhcpd/prebuilt/DS100_V2_bl2-mt7981_ds100_SP2.bin`，SHA-256 `a307a93d071c360bb4d86a1c95c2ddf3d90e49b694ab9d41d6a7c3a731ac411a`；以后所有 FIP 版本都复用此文件，不再重新编译或按新版本改名。
- FIP 的其他 ATF 部件同样固定：`files-v2/bl-mt798x-dhcpd/prebuilt/DS100_V2_fip-template.bin` 提供已验证的 BL31/模板。后续构建 `scripts/build-fip-reuse-bl2.sh` **只编译 U-Boot**，再用 fiptool `update --nt-fw` 替换模板里的 BL33/U-Boot 并重算 FIP checksum；**跳过 ATF/BL2 编译**，不调用 `build.sh` 的 build_atf。
- workflow 构建步骤调用该脚本，验证输出只有一个 `DS100_${DS100_VERSION}_fip-*.bin` 且 `DS100_V2_bl2-…bin` 哈希始终等于上述固定值。下次只升级版本显示/FIP，BL2 不产生新哈希。

## 串口 -22 定位到真正的根因（V2 修复）

用户新 V1 串口：

```
glbtn: reset label unavailable, direct GPIO1 fallback ret=-22
glbtn: wps label unavailable, direct GPIO0 fallback ret=-22
No valid glbtn_key/glbtn_gpio found
```

- `ret=-22` 是 `-EINVAL`。查看 U-Boot `drivers/pinctrl/mediatek/pinctrl-mt7981.c`：`mt7981_data.base_names` 是 `"gpio","iocfg_rt","iocfg_rm","iocfg_rb","iocfg_lb","iocfg_bl","iocfg_tm","iocfg_tl","eint"`。
- 我们的 U-Boot DTS（来自 Linux 反编译）却写成 `"gpio_base","iocfg_rt_base",...`，导致 `mtk_pinctrl_common_probe()` 调用 `dev_read_addr_name` 找不到寄存器而返回 `-EINVAL`。因此 pinctrl/GPIO 设备从未成功 probe：`gpio-keys` 不能绑定、`dm_gpio_lookup_name("mt7981_pinctrl0/1")` 也返回 EINVAL，by-label 与直接 GPIO 两条路都失败。
- **V2 修复**：两份 DTS 的 pinctrl `reg-names` 改为 MT7981 U-Boot 驱动期望的 `"gpio","iocfg_rt",...,"eint"`（与可进 Web 的 360T7 参考 FIP DTB 相同命名）。这样 pinctrl 能 probe、GPIO controller 注册、`gpio-keys` 可绑定，直接 GPIO fallback 的名称查询也可用。仅改 `reg-names`，没有改用户 reset/wps 片段。

## 保留的按键实现

两份 `mt7981-ds100.dts` 的同一 `gpio-keys/bootph-all` 原样：

```dts
reset { label = "reset"; linux,code = <0x198>; gpios = <0x0d 0x01 0x01>; };
wps   { label = "wps";   linux,code = <0x211>; gpios = <0x0d 0x00 0x00>; };
```

U-Boot gpio-controller phandle 0x0d、reset-gpios `<0x0d 0x27 0x00>` 同步；reset=PIO1 低有效，wps=PIO0 高有效（WPS/MESH同键）。`cmd/glbtn.c` 保留：env 读取前无条件按 label 加入 reset/wps；失败时直接 `glbtn_add_gpio_key` 取 `mt7981_pinctrl1`（reset，低有效）/`mt7981_pinctrl0`（wps，高有效）兜底；启动串口打印 direct fallback ret、env/key_count、每个键状态。现在 pinctrl 修复后这些路径应有真实 GPIO 设备可读。

## 新 V2 产物（唯一 FIP）

- FIP：`DS100_V2_fip-mt7981_ds100_SP2-Yuzhii-dhcpd-fixed-parts-multi-layout_md5-17dcc251ee635361c66c37069caea1ca.bin`，986,880 字节；MD5 `17dcc251ee635361c66c37069caea1ca`；SHA-256 `8fda4f35d192eea5a3ceb39cf21196aff6d2535e8beff09a9284677daf01cfd7`。
- BL2：`DS100_V2_bl2-mt7981_ds100_SP2.bin`，172,544 字节；MD5 `4991cc4872a5431c8eec5c6377702c68`；SHA-256 `a307a93d071c360bb4d86a1c95c2ddf3d90e49b694ab9d41d6a7c3a731ac411a`。
- U-Boot 945,040 字节、DTB 11,880 字节。包内 README、日志、解编译 DTS、校验清单。
- 固定源码：`tuqipei/bl-mt798x-dhcpd:ds100-fip@fa28abe6494291c21603a9f308c0321d751aae25`（父 `2cc64e0a…`）。
- workflow `.github/workflows/build-fip.yml` 单 job、`DS100_VERSION=V2`、`BL_REF=fa28abe6…`；断言 reg-names 驱动兼容且无 `_base`、reset/wps 原样 0x0d/phandle0x0d/bootph-all、model 仅 V2、glbtn fallback+诊断；构建后解 DTB 再验证，artifact `ds100-V2-fip`。
- 静态验证：解 DTB model V2；pinctrl reg-names = `gpio\0iocfg_rt\0...\0eint`；reset/wps/0x0d/bootph-all 均正确；DTB 在 u-boot.bin 与 FIP；u-boot.bin 也在 FIP；含 diag/direct fallback 字符串；MD5一致。**尚待实机验证。**
- 使用：断电→按住RESET或WPS/MESH→上电持续按住，建议≥10秒，直到串口计数并启动 httpd。网线接LAN访问 `http://192.168.1.1/`。请把 V2 的完整串口日志发来（重点 `glbtn: diag ...`、`direct GPIO...ret=...`、`is pressed for`）。

## 硬件/刷写

目标：DS100 V4，256 MiB 内存，230m MTD 布局；memory reg 0x40000000 0x10000000 =256MiB，`/mtd-layout` 230m。仅256MiB NAND；当前V2 ImmortalWrt固件只有256m profile，必须选230m；120m无匹配固件，128MiB NAND不支持。UART/bootROM：**BL2→`0x0`，FIP→`0x3c0000`**；u-boot-env 0x100000、Factory0x180000、bdinfo0x380000、ubi0x5c0000起。同包FIP+BL2；不要把FIP当普通固件刷。bdinfo不动；默认root密码root。

## ImmortalWrt V2（qfirehose）

ImmortalWrt `tuqipei/immortalwrt:ds100-firmware` @ `685c1c807b089185b18979466c3b93303dad7fca`；LuCI `d350e7c5…`、Packages `2ae29a3b…`；QModem `cf4185da…`（3.4.0_rc3，qmodem/luci-app-qmodem-next）；qfirehose 1.4.17-r1 vendored `package/qfirehose/`（C源 nippynetworks@fbbb4fe… 经tuqipei@81b0964）。workflow 设置CONFIG_PACKAGE_qfirehose=y等、defconfig/manifest断言、收集qmodem/qfirehose apk。qfirehose仅用于Quectel模组，不是刷主固件工具。V2 release早于qfirehose；下次重编V3。
