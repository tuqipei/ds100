# DS100 新序列 FIP V1 发布与串口诊断说明

日期：2026-12-31  
状态：按用户要求版本号**重新从 V1 开始**；本版加入串口诊断与直接 GPIO 兜底。用户提供串口日志显示旧版仍无法进入 Web，本版尚未获得实机确认。

## 一、串口日志已定位到真因

用户启动日志：

```
No valid glbtn_key/glbtn_gpio found
netabort: check enabled (UDP port 37541)
netabort: waiting for trigger, key to skip:  0
```

`glbtn` 已实际运行，但按 label 的 button uclass 路径 **一个键都没有成功加入**（key_count=0），所以不能只靠预置 label。旧版直接停在 `No valid…` 返回，根本不会读物理 GPIO。

## 二、新 V1 的两层按键修复

1. 保留 by-label 的无条件 fallback：在读取 env 前，无论旧 `glbtn_key` 是否存在，都尝试加入 DS100 原厂标签 `reset`、`wps`，随后才追加 env 的键/GPIO。
2. **新增直接 GPIO 兜底**：如果 by-label 后 `reset` 仍不在列表，则调用 `glbtn_add_gpio_key(keys,&key_count,"mt7981_pinctrl1",true)`；如果 `wps` 仍不在列表，则 `glbtn_add_gpio_key(...,"mt7981_pinctrl0",false)`。它经 `dm_gpio_lookup_name` 直接找 MT7981 pinctrl 的 GPIO1（reset，低有效）和 GPIO0（wps，高有效），绕过 button uclass。  
   注：U-Boot pinctrl 的 GPIO bank 名为 `mt7981_pinctrl`（见 pinctrl-mt7981.c 的 `.name`），gpio 设备由 pinctrl bind 注册。
3. **新增串口诊断**：
   - 若 direct fallback 被触发，打印 `glbtn: reset label unavailable, direct GPIO1 fallback ret=%d` 或 `glbtn: wps label unavailable, direct GPIO0 fallback ret=%d`。
   - 打印 `glbtn: diag env glbtn_key=… glbtn_gpio=… key_count=…`。
   - 打印 `glbtn: diag button '<label>' state=<n>` 或 `glbtn: diag gpio '<lookup>' state=<n>`。
   - 请在新 V1 启动时把完整串口日志发给开发者，以判断 fallback 是否成功、物理电平何时为按下、以及是否到 4 秒后启动 httpd。

## 三、按键 DTB 仍完全使用用户片段

两份 `mt7981-ds100.dts` 的唯一 `gpio-keys/bootph-all`：

```dts
reset { label = "reset"; linux,code = <0x198>; gpios = <0x0d 0x01 0x01>; };
wps   { label = "wps";   linux,code = <0x211>; gpios = <0x0d 0x00 0x00>; };
```

用户片段原样（phandle `0x0d` 未改）。U-Boot `pinctrl` 的 `gpio-controller` phandle 为 `0x0d`，既有 `reset-gpios=<0x0d 0x27 0x00>` 同步。reset=PIO1 低有效；wps=PIO0 高有效；WPS/MESH 同物理 PIO0 键，label `wps`。`bootph-all` 保留。

## 四、版本显示从 V1 重启，不添加别的文字

用户要求“板卡 Dinstar DS100 V4，只要更改 V 几，不用添加别的，重新 V1 开始”。所以 U-Boot `model` 设为：

```
Dinstar DS100 V1 (128/256MiB SPI-NAND)
```

不再追加 “FIP …” 文本。以后每次只把 `V1` 改为 `V2`、`V3`…，与 FIP 版本号同步递增。当前 FIP 新 **V1**，下一版 **V2**。之前旧编号序列（包括旧 V1–V13）已作历史；不再沿用。

## 五、新 V1 本地产物

| 项目 | 文件 / 数值 |
|---|---|
| 唯一 FIP | `DS100_V1_fip-mt7981_ds100_SP2-Yuzhii-dhcpd-fixed-parts-multi-layout_md5-1b88eb08b4dff273ccd9e01afc2f8a8d.bin` |
| FIP 大小 | 986,912 字节 |
| FIP MD5 | `1b88eb08b4dff273ccd9e01afc2f8a8d` |
| FIP SHA-256 | `6b5bfbfdb7a14aeb654d006000433b72482952a3c5b54b5c91ad0892459c0446` |
| BL2 | `DS100_V1_bl2-mt7981_ds100_SP2.bin`，172,544 字节 |
| BL2 MD5 | `dfbe120667d75887d93583994c52c9b7` |
| BL2 SHA-256 | `f73b49eecf6f41781a346f9ee91db0a765779e637eccbd593e55d2aaf2fa87b6` |
| U-Boot / DTB | 945,072 / 11,920 字节 |

### 自动验证

- 解编译 DTB 的 gpio-keys 有且仅有 reset、wps 两节点，与用户片段逐值一致：`gpios=<0x0d 0x01 0x01>`/`<0x0d 0x00 0x00>`；gpio-controller phandle=0x0d；bootph-all 在位。
- model 精确为 `Dinstar DS100 V1 (128/256MiB SPI-NAND)`，无 `FIP V13` 等后缀。
- DTB 字节在 u-boot.bin 与 FIP，u-boot.bin 也在 FIP；MD5 与文件名一致。
- u-boot.bin 包含新诊断字符串与 direct GPIO fallback 字符串（`glbtn: diag env glbtn_key=`、`glbtn: diag button '`、`glbtn: reset label unavailable, direct GPIO1 fallback ret=%d`、`glbtn: wps label unavailable, direct GPIO0 fallback ret=%d`），证明新代码已编入。
- 以上均为静态验证；真实按键触发仍需实机串口日志确认。

## 六、固定源码、构建与刷写

- `tuqipei/bl-mt798x-dhcpd:ds100-fip` @ `2cc64e0a2f2db7a4317544614dcf6bb68f22c37e`（父 `9454e01e…`）：两份 DTS 的 model 改为 V1；glbtn.c 加 direct GPIO fallback 与 diag 打印；用户 reset/wps gpios phandle0x0d 与 gpio-controller 0x0d 保持不变。
- workflow `.github/workflows/build-fip.yml` 单 job、`DS100_VERSION=V1`、`BL_REF=2cc64e0a…`：断言节点/0x0d/phandle/bootph-all/新 model V1/glbtn 无条件 reset+wps/新 fallback+diag 字符串；构建后解 DTB 再验证；artifact `ds100-V1-fip`。
- 构建参数：`BOARD=ds100 VERSION=SP2 VARIANT=default MULTI_LAYOUT=1 FIXED_MTDPARTS=1 COPY_BL2=0 SILENT=Y TELNETD=1`；ATF `_NAND_NMBM=y`、FIP base `0x3c0000`/2MiB。
- 目标 DS100 V4、256 MiB 内存、230m 布局。当前 V2 固件只有256m profile，必须选230m。UART/bootROM：**BL2→`0x0`，FIP→`0x3c0000`**。仅256MiB NAND；120m无匹配固件，128MiB NAND不支持。使用同包 FIP+BL2，勿将 FIP 当普通固件写入。bdinfo 不动，默认 root 密码 `root`。

## 使用

断电 → 按住 RESET 或 WPS/MESH → 上电后继续按住，直到串口 `glbtn` 计数结束并启动 httpd；建议至少保持 10 秒。网线接 LAN，访问 `http://192.168.1.1/`。若仍失败，请提供包含 `glbtn: diag …`、`direct GPIO … fallback ret=…`、`is pressed for …` 或 `No valid …` 的完整串口输出。
