# DS100 FIP V12 发布说明 — 原厂 reset/wps 节点 + 可用参考 FIP 的 glbtn 兜底

日期：2026-12-31（Asia/Shanghai）  
状态：按用户要求把原厂 reset/wps 两节点合入 DS100 U-Boot，并保留由可用 360T7 参考 FIP 归纳出的“恢复键无条件兜底”逻辑。本机 Docker 编译、DTB/二进制验证通过，未触发 Actions，尚未实机确认。

## 一、用户指定的原厂节点（已合入）

用户提供的 DS100 原厂 DTS 片段为：

```dts
reset {
    label = "reset";
    linux,code = <0x198>;
    gpios = <0x0d 0x01 0x01>;
};

wps {
    label = "wps";
    linux,code = <0x211>;
    gpios = <0x0d 0x00 0x00>;
};
```

两份 `mt7981-ds100.dts` 的同一个 `gpio-keys`（含 `bootph-all`）中现在就是这两个节点，名称、label、键码、引脚/极性保持一致。**唯一必要转换是 phandle**：原厂 Linux DTB 的 `pio` phandle 是 `0x0d`；DS100 U-Boot 的 GPIO controller 子节点 phandle 是 `0x0b`，U-Boot 实际内容为：

```dts
gpio-keys {
    compatible = "gpio-keys";
    bootph-all;

    reset {
        label = "reset";
        linux,code = <0x198>;      /* KEY_RESTART */
        gpios = <0x0b 0x01 0x01>;  /* PIO1, GPIO_ACTIVE_LOW */
    };

    wps {
        label = "wps";
        linux,code = <0x211>;      /* KEY_WPS_BUTTON */
        gpios = <0x0b 0x00 0x00>;  /* PIO0, GPIO_ACTIVE_HIGH */
    };
};
```

因此 `reset` = PIO1 **低有效**，`wps` = PIO0 **高有效**，与用户原厂节点一致。WPS/MESH 是同一个 PIO0 物理键，软件 label 为 `wps`。直接写 `0x0d` 在 U-Boot 会指向错误/不存在的 phandle，所以必须用 `0x0b`。

## 二、glbtn 兜底（来自可进入 Web 的参考 FIP）

参考 FIP：`fip-mt7981_qihoo_360t7_SP2-Yuzhii-dhcpd-fixed-parts_md5-5b5aef09b64a15540374c4286c8ed61a_20261030-121357.bin`（963,128 字节；MD5 `5b5aef09b64a15540374c4286c8ed61a`；SHA-256 `b7d31a8d9f7167b4cace6177131beaf5e955970ebe17d67ec5799665efffea09`；内嵌 U-Boot DTB 偏移 811864，size 15152）。其实现特点：reset 始终作为 fallback 检查项；启动设置默认 `glbtn_key=reset,wps,mesh`；因此不单靠已有 env。旧版 DS100 glbtn 完全按 env 的标签列表检查，若环境里有旧值或 none，即便 DTB 有节点也不会检查。

V12 的 `cmd/glbtn.c` 在解析 env 前无条件向检查列表加入 DS100 原厂标签 **reset** 与 **wps** 两个 by-label 键，之后才追加 env 指定的额外键/GPIO。即使 u-boot-env 残留任意 `glbtn_key`（包括旧值/none），RESET 与 WPS/MESH 两键都始终被检查。help 已更新为 `DS100 always checks the hardware reset and wps keys as a fallback.`。这是参考 FIP 的 reset-fallback 思路在 DS100 上的适配（兜底 reset+wps，并匹配用户指定 DTS label）。

- V11（参考版 `reset-button`+`mesh-button` 双低有效）与用户指定原厂 reset/wps 节点不一致，已撤回 Release/tag/资产；V12 为最终当前版；下一版从 V13 开始。
- V2、V3–V5、V9 已撤回；V6–V8、V10 未发布；旧版本号不复用。ImmortalWrt 固件独立：当前已发布 V2，下一次重编为 V3。

## 三、使用

断电 → 按住 **RESET 或 WPS/MESH**（任选其一）→ 上电后继续按住，直到 U-Boot 串口 `glbtn` 完成约 4 秒计数（`is pressed for: 4 second(s)`）并启动 httpd。**建议上电后至少保持 10 秒，不要上电满 4 秒就松开**，因为 glbtn 要等 U-Boot 初始化后才开始计时。网线接 LAN，访问 `http://192.168.1.1/`（DHCP 从 `192.168.1.100` 起）。正常启动不要按键；原有启动失败自动进入/启动菜单进入 Web 保留。若仍失败请保存完整串口日志，重点 `glbtn: checking …`、`is pressed for`、`No valid glbtn_key/glbtn_gpio found`。

## 四、V12 唯一本地产物

| 项目 | 文件 / 数值 |
|---|---|
| 唯一 FIP | `DS100_V12_fip-mt7981_ds100_SP2-Yuzhii-dhcpd-fixed-parts-multi-layout_md5-73ab4f8b012c6c6077b31c5505b99589.bin` |
| FIP 大小 | 986,192 字节 |
| FIP MD5 | `73ab4f8b012c6c6077b31c5505b99589` |
| FIP SHA-256 | `6fcdb78b96b6d33afdb3454043f8b41f162c41fc5030e76ca8f67a8190dd4038` |
| BL2 | `DS100_V12_bl2-mt7981_ds100_SP2.bin`，172,544 字节 |
| BL2 MD5 | `83bade0e13be64803396874d2a839eae` |
| BL2 SHA-256 | `255f60c9935172a7f51f05f80489cc63544963fa995b85387da4f219a1959eef` |
| U-Boot / DTB | 944,352 / 11,920 字节 |

### 自动验证

- 解编译 DTB 的唯一 `gpio-keys` 有且仅有两子节点 `reset`、`wps`，与用户片段一致：
  - `reset { label="reset"; linux,code=<0x198>; gpios=<0x0b 0x01 0x01>; }`：PIO1、flag1（`GPIO_ACTIVE_LOW`），仅把原厂 phandle 0x0d 换成 U-Boot 0x0b。
  - `wps { label="wps"; linux,code=<0x211>; gpios=<0x0b 0x00 0x00>; }`：PIO0、flag0（`GPIO_ACTIVE_HIGH`），同样仅换 phandle 为 0x0b。
- `bootph-all` 在位；无 V11 的 reset-button/mesh-button；DTB 字节完整存在于 `u-boot.bin` 及 FIP，`u-boot.bin` 亦完整存在于 FIP（`CONFIG_OF_EMBED=y`）。
- `u-boot.bin` 中存在新字符串 `DS100 always checks the hardware reset and wps keys as a fallback.`，证明已编入修改后的 glbtn，而非 V11 旧 glbtn。
- FIP MD5 与文件名中的 `md5-…` 一致；SHA-256 与发布清单一致。
- 仅编译/二进制静态验证；参考 FIP 在 360T7 上可进 Web，V12 尚待 DS100 实机确认。

## 五、固定源码与 workflow

- `tuqipei/bl-mt798x-dhcpd:ds100-fip` @ `a205ef630f1f6038e3b739a8fe847a6775e5d02f`（父 `37e810a0…`）：两份 `mt7981-ds100.dts` 改为用户原厂 reset/wps 节点；`cmd/glbtn.c` 兜底标签改为无条件 reset+wps 并更新 help。
- 快照 `files-v2/bl-mt798x-dhcpd/` 含两份相同 DTS 与 `uboot-mtk-20250711/cmd/glbtn.c`。
- workflow `.github/workflows/build-fip.yml` 单 job：`BL_REF=a205ef63…`、`DS100_VERSION=V12`；校验 reset/wps 名称、label、code 0x198/0x211、gpios `<0x0b 0x01 0x01>`/`<0x0b 0x00 0x00>`、低/高有效与 `bootph-all`、无 mesh-button；校验 glbtn.c 的 reset/wps 无条件 `glbtn_add_key` 与新 help；构建后解 DTB 再验证；只收集一个 FIP+BL2，artifact `ds100-V12-fip`。
- 构建参数：`BOARD=ds100 VERSION=SP2 VARIANT=default MULTI_LAYOUT=1 FIXED_MTDPARTS=1 COPY_BL2=0 SILENT=Y TELNETD=1`；ATF `_NAND_NMBM=y`、FIP base `0x3c0000`/2 MiB。

## 六、刷写约束

| 分区 | 偏移 | 大小 |
|---|---|---|
| BL2 | `0x0` | 1 MiB |
| u-boot-env | `0x100000` | 512 KiB |
| Factory | `0x180000` | 2 MiB |
| bdinfo | `0x380000` | 256 KiB |
| FIP | `0x3c0000` | 2 MiB |
| ubi | `0x5c0000` | 按布局 |

仅 256 MiB NAND DS100；UART/bootROM：**BL2→`0x0`，FIP→`0x3c0000`**。当前 V2 ImmortalWrt 只有 `256m` profile，必须选 `230m`；`120m` 无匹配固件，128 MiB NAND 不支持。使用 V12 同包 FIP+BL2，不要把 FIP 当普通固件写入。V12 只改按键节点/标签与 glbtn 兜底，不改分区、启动流程或 Web failsafe 实现。bdinfo 不动；默认 root 密码 `root`，首次登录后立即修改。
