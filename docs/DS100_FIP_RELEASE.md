# DS100 FIP V11 发布说明 — 移植已验证的 360T7 按键进入 U-Boot Web

日期：2026-12-31（Asia/Shanghai）  
状态：参考 FIP 在 360T7 上可进入 Web；V11 已把其按键与 glbtn 兜底机制移植到 DS100，本地 Docker 编译、二进制/DTB 静态验证通过，未触发 Actions，尚待 DS100 实机确认。

## 一、参考 FIP 的实际按键实现

参考文件：`d:\Users\Administrator\Downloads\fip-mt7981_qihoo_360t7_SP2-Yuzhii-dhcpd-fixed-parts_md5-5b5aef09b64a15540374c4286c8ed61a_20261030-121357.bin`

- 大小 963,128 字节；MD5 `5b5aef09b64a15540374c4286c8ed61a`；SHA-256 `b7d31a8d9f7167b4cace6177131beaf5e955970ebe17d67ec5799665efffea09`。
- 内嵌 U-Boot DTB（FIP 偏移 811864，size 15152）解编译后：
  - `reset-button { label="reset"; linux,code=<0x198>; gpios=<0x0a 0x01 0x01>; }`
  - `mesh-button { label="mesh"; linux,code=<0x109>; gpios=<0x0a 0x00 0x01>; }`
  - 两节点均在 `gpio-keys` 下，**二者都是低电平有效**。360T7 gpio controller phandle `0x0a`；DS100 U-Boot 对应 phandle `0x0b`，因此搬到 DS100 为 `<0x0b 0x01 0x01>`（reset，PIO1）和 `<0x0b 0x00 0x01>`（mesh，PIO0）。
- 参考 U-Boot 的 `glbtn` 字符串和帮助显示其带增强：`reset key is always included as a fallback check item`，即无论环境 `glbtn_key` 如何，reset 始终作为兜底检查项；启动时还会设置默认 `glbtn_key=reset,wps,mesh`（`Set default glbtn_key env to 'reset,wps,mesh'`）。其帮助 Default 为 reset，但 env 默认/兜底能覆盖物理恢复键。
- 参考的 WPS/MESH 物理按键在软件里是 `mesh` 节点；我们的旧 V9 仍用 `wps` 高有效且 `glbtn` 完全依赖 env，用户测试不能进入。**V9 已撤回，V10 是未发布中间编译（未同步 glbtn.c），最终交付为 V11。**

## 二、V11 的移植实现

合并的唯一 `gpio-keys`（两份 `mt7981-ds100.dts` 一致）：

```dts
gpio-keys {
    compatible = "gpio-keys";
    bootph-all;

    reset-button {
        label = "reset";
        linux,code = <0x198>;      /* KEY_RESTART */
        gpios = <0x0b 0x01 0x01>;  /* PIO1, GPIO_ACTIVE_LOW */
    };

    mesh-button {
        label = "mesh";
        linux,code = <0x109>;      /* BTN_9 */
        gpios = <0x0b 0x00 0x01>;  /* PIO0, GPIO_ACTIVE_LOW */
    };
};
```

`cmd/glbtn.c` 在读取 env / 追加 env 键之前，无条件向检查列表加入 `reset` 和 `mesh` 两个 by-label 按键；即使旧 u-boot-env 留有 `glbtn_key=...`（不含恢复键或设为 none），也仍会检查这两个硬件键。env 指定的额外键/GPIO 仍会追加。这样把参考 FIP 的 reset 兜底进一步扩展为 reset + mesh 兜底，单文件同时支持两个物理键。

- **单个 FIP、单个 DTB、单个 `gpio-keys` 节点、两个物理按键子节点**，不再有分别构建的 variants 或多个 FIP。
- RESET 物理键 = `reset-button`，PIO1 低有效。WPS/MESH 物理键 = `mesh-button`，PIO0 低有效；参考 U-Boot 中该键的 label 就是 `mesh`。原 WPS 名称是同一实体键，不再使用高有效 `wps` 节点。
- 原 `bootph-all` 保留，确保 `gpio-keys` 留在 U-Boot 控制 DTB。
- **使用**：断电 → 按住 RESET 或 WPS/MESH 中任一个 → 上电后继续按住，直到 U-Boot 串口完成 `is pressed for: 4 second(s)` 计数并启动 httpd；建议上电后至少按住 10 秒（glbtn 初始化后才开始计时，不能满 4 秒就松开）。网线接 LAN，访问 `http://192.168.1.1/`，DHCP 从 `192.168.1.100` 起。正常启动不按键；原有失败自动进入和菜单进入 Web 保留。
- 若仍失败请保留完整串口日志，重点 `glbtn: checking …`、`is pressed for`、`No valid glbtn_key/glbtn_gpio found` 以及 `Set default glbtn_key env...`。

## 三、V11 本地产物与校验

| 项目 | 文件 / 数值 |
|---|---|
| 唯一 FIP | `DS100_V11_fip-mt7981_ds100_SP2-Yuzhii-dhcpd-fixed-parts-multi-layout_md5-e13f5c1964ada56472cb8e9050770e17.bin` |
| FIP 大小 | 986,208 字节 |
| FIP MD5 | `e13f5c1964ada56472cb8e9050770e17` |
| FIP SHA-256 | `b63692ab07f5cb5a602501c94d9e3f4d1045352bd7085f045125207575416612` |
| BL2 | `DS100_V11_bl2-mt7981_ds100_SP2.bin`，172,544 字节 |
| BL2 MD5 | `a886ecb4522d2e900f64687152f90034` |
| BL2 SHA-256 | `4fb6f76fb3e55d3950607d41f7f63609571d20ae54c978ace3145467c7af11d3` |
| U-Boot / DTB | 944,368 / 11,936 字节 |

自动验证：

- 解编译 DTB 的 `gpio-keys` 有且仅有 `reset-button { label="reset"; linux,code=<0x198>; gpios=<0x0b 0x01 0x01>; }` 与 `mesh-button { label="mesh"; linux,code=<0x109>; gpios=<0x0b 0x00 0x01>; }`；二者 GPIOS 第三项=1 即 `GPIO_ACTIVE_LOW`，与参考 FIP 映射一致；`bootph-all` 在位；无旧 `button-wps`。
- DTB 字节完整存在于 `u-boot.bin` 和最终 FIP；`u-boot.bin` 也完整存在于 FIP（`CONFIG_OF_EMBED=y`）。
- `u-boot.bin` 中存在本次新增字符串 `DS100 always checks the hardware reset and mesh keys as a fallback.` 与 `glbtn: checking `，确认构建实际包含已修改的 glbtn（非 V10 的旧 glbtn 构建）。
- FIP 文件名中的 md5 与内容一致；SHA-256 与发布清单一致。
- 这些是静态验证；参考版在 360T7 已能进 Web，但 DS100 V11 尚未在本机实机按过。

## 四、固定源码与版本

- `tuqipei/bl-mt798x-dhcpd:ds100-fip` commit `37e810a07177096fdafc8d49160d8cec73c6028c`（父 `02ac9ae1…`）：两份 DTS 改参考版 reset/mesh 低有效节点；`cmd/glbtn.c` 增加无条件 reset+mesh 兜底并更新 help。
- 快照：`files-v2/bl-mt798x-dhcpd/` 含相同 DTS 两份及 `uboot-mtk-20250711/cmd/glbtn.c`。
- workflow `.github/workflows/build-fip.yml`（单 job）：`BL_REF=37e810a…`，`DS100_VERSION=V11`；校验 reset/mesh 节点、键码、两 GPIO 低有效、`bootph-all`、无旧 wps 节点；校验 glbtn.c 的兜底 help 与两个 `glbtn_add_key`；构建后解 DTB 再验证；收集唯一 `DS100_V11_fip-…bin`、`DS100_V11_bl2-…bin`、sha256sums、日志，artifact `ds100-V11-fip`。
- 构建参数：`BOARD=ds100 VERSION=SP2 VARIANT=default MULTI_LAYOUT=1 FIXED_MTDPARTS=1 COPY_BL2=0 SILENT=Y TELNETD=1`。ATF `_NAND_NMBM=y`、FIP base `0x3c0000`、size `0x200000`。
- **版本**：V1 旧版；V2 撤回；V3–V5 全低但旧 glbtn，实机失败已撤回；V6–V8 分别编译未发布；V9 reset+wps 高有效+旧 glbtn，实机失败已撤回；V10 未同步 glbtn 的中间编译未发布；**V11 最终当前版**。下一次全新编译从 **V12** 开始，旧号不复用。ImmortalWrt 固件独立：当前已发布 V2，下一次重编为 V3。

## 五、刷写约束

| 分区 | 偏移 | 大小 |
|---|---|---|
| BL2 | `0x0` | 1 MiB |
| u-boot-env | `0x100000` | 512 KiB |
| Factory | `0x180000` | 2 MiB |
| bdinfo | `0x380000` | 256 KiB |
| FIP | `0x3c0000` | 2 MiB |
| ubi | `0x5c0000` | 按布局 |

- **仅 256 MiB NAND DS100**；UART/bootROM：**BL2 → `0x0`，FIP → `0x3c0000`**。不要把 FIP 写成普通固件。
- `/mtd-layout` 为 `120m`（0x7800000）和 `230m`（0xe600000）；V2 固件只有 `256m` profile，必须选 **`230m`**；`120m` 没有配对固件；128 MiB NAND 不支持。
- 每个版本使用同一次编译的 FIP+BL2；V11 仅改按键节点与 glbtn 兜底，不改分区、启动流程、Web failsafe 实现；bdinfo 不动；默认 root 密码 `root`，首次登录立即修改。
