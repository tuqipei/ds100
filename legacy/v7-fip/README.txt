DS100 V7 FIP（旧布局历史归档）
================================

文件：fip-mt7981_ds100_SP2-Yuzhii-dhcpd-fixed-parts-multi-layout_md5-81e0cc3c69339a8a82b934c03bf619f0.bin
大小：989,128 字节
MD5：81e0cc3c69339a8a82b934c03bf619f0
SHA-256：57b535f5a9412d4f5d852c084b56d1107b59607564bd41fbf39d06b0596f4474
构建：Actions run 52073729337
U-Boot/ATF 源码：tuqipei/bl-mt798x-dhcpd@3770969b4a01c6046aa33760f9abee46e4aca445

这是旧的 V7 FIP，使用旧分区布局：
  BL2          0x00000000  1 MiB
  u-boot-env   0x00100000  512 KiB
  factory      0x00180000  1792 KiB（0x1c0000）
  bdinfo       0x00340000  256 KiB
  FIP          0x00380000  2 MiB
  ubi          0x00580000 起
/mtd-layout：64m（0x4000000）、122m（0x7a00000）、230m（0xe600000）

重要兼容说明：
  - 这份旧 V7 FIP（FIP 偏移 0x380000）不是当前 V7 OpenWrt 固件或 V8
    FanchmWrt 固件使用的 FIP。当前两种固件都使用 V8 FIP（FIP 偏移
    0x3c0000，UBI 起点 0x5c0000，布局 64m/120m/230m）。
  - 旧 V7 FIP 只适用于旧布局的固件（例如旧 V5 固件）；不能与当前 V7/V8
    固件混刷。需要旧 BL2（FIP base=0x380000）才能引导，当前 V8 BL2 不行。
  - 此包只归档 FIP 本身，不含旧 BL2。