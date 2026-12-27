# DS100 bdinfo 文件

文件：[DS100_bdinfo_256KiB.bin](DS100_bdinfo_256KiB.bin)

| 项目 | 值 |
|---|---|
| 大小 | 262,144 字节（0x40000，256 KiB） |
| MAC 位置 | `0xde00`–`0xde05` |
| MAC | `00:0c:43:26:60:18` |
| 其余内容 | 全部 `0xFF` |
| MD5 | `bfbc8c0c9526b4aa5e796b30b339ae75` |
| SHA-256 | `bdc2d86a6fedfad575a8d814eb8c9aef260eaf82102124a444a6d1a1fe974b5b` |

## 依据

原来的 `mtd3.bdinfo.bin` 是 Cudy TR3000 格式，`0xde00` 的 MAC 是
`d4:0d:ab:2f:bc:08`（Cudy OUI），其余区域还有 Cudy 的二进制数据。
DS100 的 V7/V8 内核只使用 bdinfo 的 `0xde00` 处 6 字节作为 MAC，因此这里
制作一份干净的 DS100 bdinfo：其余区域保持 NAND 空白 `0xFF`。

MAC 取自 DS100 原 Factory 分区偏移 `0x4` 的基准 MAC
`00:0c:43:26:60:18`。按当前 `02_network` 逻辑，网络接口由这个地址派生：
gmac0 = 基准，gmac1 = +1，LAN = +2，WAN = +3；若 Factory `0x2a` / `0x24`
有独立 MAC，仍优先使用 Factory 字段。

## 写入

- 写入 `bdinfo` 分区：NAND 绝对偏移 `0x380000`，大小 `0x40000`（256 KiB）。
- 不要修改 Factory 分区；不需要重刷 FIP/BL2 或固件。
- 本文件用于带 V7/V8 DS100 固件的 256MiB NAND 机器。

## 重新生成

```sh
python3 make_bdinfo.py --mac 00:0c:43:26:60:18 --output DS100_bdinfo_256KiB.bin
```

校验文件见 [SHA256SUMS.txt](SHA256SUMS.txt)。
