# DS100 V2 固件发布清单（仅固件）

日期：2026-12-29

V2 只编译固件，不编译 FIP。V1 的全部配置和 V1 FIP/BL2 保持不变。

## 构建

| 固件 | Actions | 源码 |
|---|---|---|
| OpenWrt V2 | [52319788471](https://github.com/tuqipei/ds100-openwrt/actions/runs/52319788471) | `tuqipei/openwrt@f2d7cd1d92bd16910a14266d4a0973d7780bca83` |
| FanchmWrt V2 | [52319793363](https://github.com/tuqipei/ds100-openwrt/actions/runs/52319793363) | `tuqipei/fanchmwrt@e9dd8a37f3d36b3979b00a1239cbf86509c6ec57` |

- LuCI（不变）：`8215bbcb3d6238f491239e8bb71ece779f6b83c1`
- QModem（不变）：`cf4185da37e4b4c55d91508b359baaccb0ed8a86`，版本 `3.4.0_rc3`
- V2 对 V1 的改动：仅固件版本标识 V1 → V2（DTS model、DEVICE_MODEL、/etc/ds100-release）
- 不编译 FIP；继续使用 V1 FIP/BL2（`DS100_V1_fip...931f7642...bin` + `DS100_V1_bl2...bin`）。

## 文件与校验

### OpenWrt V2

| 文件 | 大小 | SHA-256 |
|---|---|---|
| `DS100_V2_OpenWrt_256m_squashfs-sysupgrade.bin` | 13,046,030 | `e311c924506cbfcc9b2d969b9ec6b673409ffa7399bd544de0829f97c5c05da5` |
| `DS100_V2_OpenWrt_256m_initramfs-kernel.bin` | 12,403,408 | `9bf8825539ac7b05099986cf59c4bedc67128b89d613268021b85857433cc374` |
| `DS100_V2_OpenWrt_256m.manifest` | 8,154 | `74877379ae8dddcb6ebedf54e2e391363e30bd17eb0de1abd7507aa9b18c1d54` |

### FanchmWrt V2

| 文件 | 大小 | SHA-256 |
|---|---|---|
| `DS100_V2_FanchmWrt_256m_squashfs-sysupgrade.bin` | 17,377,556 | `5d78617ff9b121b0090f1d90c00d92eb6bf0b08cc3917a37b34a75e17d008bb2` |
| `DS100_V2_FanchmWrt_256m_initramfs-kernel.bin` | 16,290,320 | `c0d0b3e165d84db847d2af2d2d81063abe887666f5ed384a30cb5511c2ba323f` |
| `DS100_V2_FanchmWrt_256m.manifest` | 13,413 | `1554254ec6a4bc8f637318e16b1c58f98a31affa9a81a500d0afd2d174164da6` |

两种 V2 固件都内置 QModem 3.4.0_rc3（`qmodem` + `luci-app-qmodem-next`），
不含旧 `luci-app-5gmodem`。镜像内 `/etc/ds100-release` 为 `DS100_FIRMWARE_VERSION=V2`。

## V2 固件完整包（不含 FIP）

- `DS100_V2_Firmware_20261229.zip`，59,177,206 字节；SHA-256
  `af0b57b51cb908d88c0098dd0bf3f5d0561d3c8f4b2dcda7a48c7320fc866eac`
- 包内包含两种 V2 固件（sysupgrade/initramfs/manifest/packages）、bdinfo 和
  README-刷机说明；**不含 FIP/BL2**，请从 V1 Release 获取 V1 FIP/BL2。

## 刷写

- V2 只有 256m profile，内核 UBI 230MiB，请使用 V1 FIP 的 `230m` 布局。
- 继续使用 V1 FIP/BL2：BL2 → `0x0`，FIP → `0x3c0000`；V2 没有新 FIP。
- bdinfo：继续用 `bdinfo/TR3000.mtd3.bdinfo.bin`，写 `0x380000`/256KiB。
- V1 workflow、V1 源码提交和 V1 构建产物均保留，可继续手动编译 V1。