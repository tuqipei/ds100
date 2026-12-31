# DS100 新序列 FIP V3 — WPS 低有效 + 默认 230m 布局

日期：2026-12-31。目标 DS100 V4、256 MiB 内存、230m MTD 布局；仅 256MiB NAND。V3 为空闲上电自动进 Web 的修复版；V2 Release 按用户要求保留，但其按键极性错误，实际使用请刷 V3。本机 Docker 编译，未触发 Actions；V3 待实机确认。

## 一、用户 V2 串口实机证据

```
MTD layout: 'default' not found, falling back to '120m'
...
glbtn: checking reset,wps
glbtn: diag env glbtn_key=(unset) glbtn_gpio=(unset) key_count=2
glbtn: diag button 'reset' state=0
glbtn: diag button 'wps' state=1
wps is pressed for:  3 second(s)
Web failsafe UI started
```

pinctrl 修复后 GPIO/button 已成功绑定（能读到两个键状态），由此确认两个根因：

### 1) WPS 必须低有效 → 上电自动进 Web 的原因

`reset state=0` 空闲正常；`wps state=1` 在未按键时成立，glbtn 把它当作一直按住 → 约4秒后自动启动 httpd，所以上电直接进入 U-Boot Web。V2 WPS flags cell=0（ACTIVE_HIGH，继承原厂 Linux DTS）错误。V3 改：

```dts
wps { label = "wps"; linux,code = <0x211>; gpios = <0x0d 0x00 0x01>; };
```

第三格 1 = GPIO_ACTIVE_LOW。reset 保持 `<0x0d 0x01 0x01>` 低有效。未按键时应两者 state=0；按住任一键拉低到地才检测到按下。同时把 `cmd/glbtn.c` direct WPS GPIO fallback 的 active_low 参数由 false 改 true，即使 by-label 不可用也极性一致。

### 2) 默认 MTD layout 错选 120m

日志 `default not found, falling back to 120m`。`mtd_layout.c` 的 `ofnode_get_default_mtd_layout()` 先找 `label="default"`，无则取第一个子节点120m。此前 DTB 只有 `layout@0 label=120m`、`layout@1 label=230m`；DS100 V2 固件只有256m profile，必须230m。V3 添加：

```dts
layout@2 {
    label = "default";
    mtdids = "nmbm0=nmbm0";
    mtdparts = "nmbm0:1024k(bl2),512k(u-boot-env),2048k(factory),256k(bdinfo),2048k(fip),0xe600000(ubi)";
};
```

与 230m 相同，UBI 长度0xe600000=230MiB；原120m/230m标签保留，显式选230m仍有效。

## 二、保留的修复和用户节点

- reset/wps 同在 `gpio-keys/bootph-all`，phandle `0x0d`；reset 键码0x198、PIO1低有效 `<0x0d 0x01 0x01>`；wps 键码0x211、PIO0低有效 `<0x0d 0x00 0x01>`。v2 片段只把 WPS flags cell 0→1（串口实测要求）。
- U-Boot gpio-controller phandle=0x0d、reset-gpios=`<0x0d 0x27 0x00>`、bootph-all保留。
- pinctrl `reg-names="gpio","iocfg_rt","iocfg_rm","iocfg_rb","iocfg_lb","iocfg_bl","iocfg_tm","iocfg_tl","eint"`（V2 已修，匹配 MT7981 U-Boot 驱动 base_names，无 `_base`）。
- glbtn：env 读取前无条件 by-label reset/wps；若 label 缺失，direct `glbtn_add_gpio_key` 取 `mt7981_pinctrl1`（reset，active_low=true）/`mt7981_pinctrl0`（wps，V3 改 active_low=true）；保留 diag env/key_count/label/state、fallback ret。V2 日志 `glbtn: checking reset,wps`、两状态都有值证明 by-label 已正常。
- 版本显示只改 V 数字：`model = "Dinstar DS100 V3 (128/256MiB SPI-NAND)"`；不追加 FIP 字样。新序列 V3 当前，下一次 V4。

## 三、BL2 固定复用：V3 只编 U-Boot

- 固定 V2 BL2：`files-v2/bl-mt798x-dhcpd/prebuilt/DS100_V2_bl2-mt7981_ds100_SP2.bin`（172,544字节；MD5 4991cc4872a5431c8eec5c6377702c68；SHA-256 a307a93d071c360bb4d86a1c95c2ddf3d90e49b694ab9d41d6a7c3a731ac411a）。以后所有 FIP 都复用，不再重编或改名。
- 固定 FIP 模板 `…/prebuilt/DS100_V2_fip-template.bin`（BL31 + 旧 BL33），SHA-256 8fda4f35…；新 `scripts/build-fip-reuse-bl2.sh` 只编 U-Boot（导出 CROSS_COMPILE=aarch64-linux-gnu-），编译 host fiptool，`fiptool update --nt-fw` 替换模板 BL33，更新 checksum。不调用 ATF/BL2 build。V3 已实际运行该脚本成功，日志见本地资料。
- 输出固定 BL2 SHA-256 a307a93d… 与 V2完全相同；未产生新 BL2 文件。

## 四、V3 最终产物

| 项目 | 值 |
|---|---|
| 唯一 FIP | `DS100_V3_fip-mt7981_ds100_SP2-Yuzhii-dhcpd-fixed-parts-multi-layout_md5-ac022a8193dd2a681ad17f8e8b7c82ad.bin` |
| FIP 大小 | 987,020 字节 |
| FIP MD5 | `ac022a8193dd2a681ad17f8e8b7c82ad` |
| FIP SHA-256 | `a055be392b33dd210cecd0ae3978e202314d2c1f4d2d3750ed15739e339eca01` |
| 配套固定 BL2 | `DS100_V2_bl2-mt7981_ds100_SP2.bin`，172,544 字节（与 V2 相同哈希，未重编） |
| U-Boot | 945,184 字节；SHA-256 `5343c221922cd197ed47be1a5a714c49f0075a251dcd1f7042908f03e4afc8a3` |
| DTB | 12,040 字节 |

静态验证：解 DTB model V3；reset gpios `<0x0d 0x01 0x01>`、wps `<0x0d 0x00 0x01>`；reg-names驱动兼容、gpio-controller phandle0x0d、reset-gpios同步、bootph-all；layout 120m/230m/default，default 与230m均有0xe600000(ubi)；DTB在u-boot.bin与FIP、u-boot.bin在FIP（BL33 0xE6C20，BL31固定0xA294）；u-boot.bin含 diag/direct fallback；FIP MD5与文件名一致。以上为静态校验，**V3 尚未实机验证**。

## 五、U-Boot 源码、workflow、刷机

- `tuqipei/bl-mt798x-dhcpd:ds100-fip @ bfc6fcb760554cc60d4f03fff9366d86008193c0`（父 `563c3fe9…`：WPS低有效/default230m/modelV3；再父 `fa28abe6…` V2 pinctrl fix）。该 commit 另把 glbtn direct WPS fallback 改 active-low true。
- workflow `.github/workflows/build-fip.yml` 单 job、`DS100_VERSION=V3`、`BL_REF=bfc6fcb7…`；断言源 DTS 与解编译 DTB 的 WPS active-low、default布局、model V3、reg-names、reset节点/phandle0x0d/bootph-all、glbtn direct fallback active-low；构建调用 `scripts/build-fip-reuse-bl2.sh`；验证固定 BL2哈希。artifact `ds100-V3-fip`。
- 使用：正常上电不按键应直接启动系统且不进 Web；需要进时按住 RESET 或 WPS/MESH（低电平），上电后保持建议≥10秒，直到串口计数并启动httpd。接LAN访问192.168.1.1。请把 V3 串口发来：未按时 `reset state=0`、`wps state=0`、无 `is pressed for`；并确认布局选择230m/default UBI0xe600000。
- 仅256MiB NAND DS100；BL2→NAND `0x0`，FIP→`0x3c0000`；必须230m布局（当前V2固件仅256m profile）；120m无配对固件，128MiB不支持。bdinfo不动；默认root密码root。固件版本独立：当前V2、下次重编V3。
