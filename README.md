# 在 GitHub Actions 上编译 DS100 固件

把这份仓库推到 GitHub，点一次 **Run workflow**，约 2–2.5 小时后从 Artifacts 下载 `factory.bin` / `sysupgrade.bin`。不需要自己准备 40GB 磁盘的机器。

## 仓库结构

```
.
├── .github/workflows/build-openwrt.yml   # 编译流程
├── patch/
│   ├── 0001-add-dinstar-ds100-device.patch  # filogic.mk 设备定义 + 02_network 接口/MAC
│   └── mt7981-dinstar-ds100.dts             # 修补后的设备树
├── files/                                   # 会被 overlay 进 rootfs
│   └── etc/
│       ├── apk-local/5gmodem-mtk-at-1.4-r2.apk
│       ├── apk-local/luci-app-5gmodem-lite-4.2.30-r1.apk
│       └── uci-defaults/{96-install-5gmodem-apks,99-root-no-password}
└── config.seed                              # 完整 .config（193 个包，LuCI + 中文 + 5G 依赖）
```

## 一、创建仓库并推送

在 GitHub 网页建一个 **空仓库**（不要勾 README / .gitignore），名字随意，比如 `ds100-openwrt`。

```bash
cd dinstar-ds100-github
git init -b main
git add .
git commit -m "DS100 OpenWrt build: DTS + 5G apks + LuCI + root no password"
git remote add origin https://github.com/<你的用户名>/ds100-openwrt.git
git push -u origin main
```

推送时用户名填 GitHub 用户名，**密码位置填 Personal Access Token**（需要 `repo` 权限）。Token 在 GitHub → Settings → Developer settings → Personal access tokens 里生成，建议只给这一个仓库、有效期 7 天。

> 之前你在对话里粘贴过 PAT，那个 token 已经泄露，请先吊销再重新生成一个，不要复用它。

或者用 gh CLI：

```bash
gh auth login
gh repo create ds100-openwrt --private --source=. --push
```

## 二、跑编译

1. 进仓库 → **Actions** 标签页 → 左侧 **Build DS100 Firmware** → 右侧 **Run workflow** → 选 `main` → Run。
2. 流程依次是：清盘（把 runner 从 14GB 扩到 ~45GB）→ 装依赖 → clone OpenWrt main → feeds → 打补丁 → 拷 files → defconfig → 下载 → 编译 → 收集 → 上传。
3. 跑完后在本次 run 页面底部 **Artifacts** 里下载 `openwrt-dinstar-ds100-<run号>.zip`，里面是：
   - `openwrt-mediatek-filogic-dinstar_ds100-squashfs-factory.bin`（U-Boot / 编程器刷）
   - `openwrt-mediatek-filogic-dinstar_ds100-squashfs-sysupgrade.bin`（已是 OpenWrt 时用）
   - `sha256sums.txt`、`config.buildinfo`

也可以推 tag 直接出 Release（产物挂在 Releases 上，永久保存）：

```bash
git tag v1.0 && git push origin v1.0
```

## 三、额度与时间

| 仓库类型 | 费用 | 说明 |
|---|---|---|
| public | 免费不限时长 | 推荐，固件本身也不含敏感信息 |
| private | 消耗 2000 分钟/月 | 一次约 130–150 分钟，一个月能跑 13 次左右 |

单 job 上限 6 小时，这次约 2–2.5 小时（4 核 runner），离上限很远。想更快可以把 `config.seed` 里用不到的包砍掉（例如 `luci-i18n-*-zh-cn` 之外的语言包、`luci-app-package-manager`），每砍一批能省十几分钟。

## 四、几个可调项

- **换内核/版本**：workflow 里 `OPENWRT_REPO` 默认 main；要用稳定版把它改成 `https://github.com/openwrt/openwrt.git` 并在 clone 后 `git checkout v24.10.x`（注意 DTS 里的 `mediatek,mt7981-spi-ipm` 等 compatible 在旧内核上可能需要微调）。
- **改镜像大小**：`patch/0001-*.patch` 里 `IMAGE_SIZE := 63488k` 对应 64MB ubi 分区，改分区布局时同步改这里。
- **加包**：改 `config.seed` 里 `CONFIG_PACKAGE_xxx=y`，或用 `make menuconfig` 本地生成新 config 后替换。
- **加速后续构建**：可加 `actions/cache` 缓存 `openwrt/dl`（约 1.4GB），能把 download 步骤从 6 分钟压到 1 分钟；第一次跑不建议加，容易踩缓存 key 不匹配。

## 五、刷机前必须实机确认的三点

1. 你的 DTS `chosen/bootargs` 只有 console/earlycon，**没有 `root=`**。内核定位 rootfs 依赖板上 U-Boot 传参；原厂 U-Boot 若不传，需改 U-Boot env 或把 root 参数写进 DTS。
2. 原厂 U-Boot 是否支持从 UBI 内找 kernel（`KERNEL_IN_UBI` + `u-boot,bootconf`）。不支持就用 `factory.bin` 整片写 NAND（ubi 起于 `0x580000`，64MB）。
3. WiFi 校准数据假设在 Factory 分区 offset 0（`eeprom_factory_0`）。5G WiFi 起不来或功率异常，就用原厂固件 dump 该分区核对偏移。
