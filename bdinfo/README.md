# DS100 bdinfo 文件

当前文件是用户提供的实际 TR3000 mtd3 原始 bdinfo：

- [TR3000.mtd3.bdinfo.bin](TR3000.mtd3.bdinfo.bin)
- 同一内容的兼容名称：[DS100_bdinfo_256KiB.bin](DS100_bdinfo_256KiB.bin)

| 项目 | 值 |
|---|---|
| 大小 | 262,144 字节（0x40000，256 KiB） |
| MAC 位置 | `0xde00`–`0xde05` |
| MAC | `d4:0d:ab:2f:bc:08`（TR3000） |
| MD5 | `46361fa4e78d8c0846d047f4b017fda2` |
| SHA-256 | `24424c1d92aa7f4ef9fa2d36063ecc13982060bdaa7c758ae82f2e1e67b1e690` |

## 内容与来源

- `TR3000.mtd3.bdinfo.bin` 是原 TR3000 的 `mtd3.bdinfo.bin`（256 KiB）实际备份文件；
  文件内除 `0xde00` 的 MAC 外，还保存有 TR3000 的其它原始数据（不是全 `0xFF`）。
- `DS100_bdinfo_256KiB.bin` 与它是逐字节相同的内容，保留该名称作为兼容入口。
- 当前 DS100 固件只使用 `0xde00` 的 6 字节基地址，并由此派生：
  gmac0 = base（`d4:0d:ab:2f:bc:08`），gmac1 = base+1（`...:09`），
  LAN = base+2（`...:0a`），WAN = base+3（`...:0b`），
  WiFi 2.4G = base+4（`...:0c`），WiFi 5G = base+5（`...:0d`）。
- DS100 固件不再读取 Factory 的 `0x4`、`0x2a`、`0x24` 作为网卡 MAC；该 bdinfo 中
  存在的其他原始字段不会作为 MAC 使用。

## 写入

- 写入 `bdinfo` 分区：NAND 绝对偏移 `0x380000`，大小 `0x40000`（256 KiB）。
- 不需要重刷 FIP/BL2 或固件；写入后重启读取新 MAC。
- 本文件用于带 DS100 ImmortalWrt 固件的 256MiB NAND 机器。

## 说明

- `make_bdinfo.py` 仍保留，可生成一个最小化的测试文件（MAC 位于 `0xde00`，
  其余为 `0xFF`）；它不是本目录实际 TR3000 备份文件的逐字节副本，哈希也不同。
- 校验文件见 [SHA256SUMS.txt](SHA256SUMS.txt)。
