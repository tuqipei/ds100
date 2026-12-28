# DS100 bdinfo 文件

文件：[DS100_bdinfo_256KiB.bin](DS100_bdinfo_256KiB.bin)

| 项目 | 值 |
|---|---|
| 大小 | 262,144 字节（0x40000，256 KiB） |
| MAC 位置 | `0xde00`–`0xde05` |
| MAC | `d4:0d:ab:2f:bc:08`（TR3000） |
| 其余内容 | 全部 `0xFF` |
| MD5 | `9fded7465b77adf510513fd6699b8ea9` |
| SHA-256 | `9d9597edbd395da0e7c4d98d8c2da2dbc075d30c4a1bf2c792f4c361b985b261` |

## 依据

按用户要求，本文件使用 Cudy TR3000 的 MAC `d4:0d:ab:2f:bc:08`；该地址就
取自原 `mtd3.bdinfo.bin` 的 `0xde00`（Cudy OUI），其余区域保持 NAND
空白 `0xFF`，不复制 Cudy 的二进制数据。

按当前 V1 逻辑，所有 MAC 都由这个 `0xde00` 的 bdinfo 基地址派生，不再读取
Factory MAC：
gmac0 = base（`d4:0d:ab:2f:bc:08`），gmac1 = base+1（`...:09`），
LAN = base+2（`...:0a`），WAN = base+3（`...:0b`），
WiFi 2.4G = base+4（`...:0c`），WiFi 5G = base+5（`...:0d`）。
这是有意选用 TR3000 的 MAC，不是 DS100 原厂 Factory `0x4` 的
`00:0c:43:26:60:18`。

## 写入

- 写入 `bdinfo` 分区：NAND 绝对偏移 `0x380000`，大小 `0x40000`（256 KiB）。
- 不要修改 Factory 分区；不需要重刷 FIP/BL2 或固件。
- 本文件用于带 V1 DS100 固件的 256MiB NAND 机器。

## 重新生成

```sh
python3 make_bdinfo.py --mac d4:0d:ab:2f:bc:08 --output DS100_bdinfo_256KiB.bin
```

校验文件见 [SHA256SUMS.txt](SHA256SUMS.txt)。
