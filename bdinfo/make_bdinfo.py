#!/usr/bin/env python3
"""Generate a clean 256 KiB Dinstar DS100 bdinfo image.

The DS100 kernel reads the base MAC from bdinfo offset 0xde00 (6 bytes).
The rest of the partition is left erased (0xff).
"""

import argparse
import hashlib
from pathlib import Path

SIZE = 0x40000
MAC_OFFSET = 0xDE00
DEFAULT_MAC = "d4:0d:ab:2f:bc:08"


def parse_mac(text: str) -> bytes:
    value = bytes.fromhex(text.replace(":", "").replace("-", ""))
    if len(value) != 6:
        raise argparse.ArgumentTypeError("MAC must contain exactly 6 bytes")
    if value[0] & 1:
        raise argparse.ArgumentTypeError("MAC must be a unicast address")
    return value


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--mac", type=parse_mac, default=DEFAULT_MAC,
                        help="base MAC written at 0xde00 (default: %(default)s)")
    parser.add_argument("--output", type=Path, default=Path("DS100_bdinfo_256KiB.bin"))
    args = parser.parse_args()

    image = bytearray(b"\xff") * SIZE
    image[MAC_OFFSET:MAC_OFFSET + 6] = args.mac
    args.output.write_bytes(image)

    print(f"wrote {args.output} ({len(image)} bytes), MAC {args.mac.hex(':')} at 0x{MAC_OFFSET:x}")
    print(f"MD5    {hashlib.md5(image).hexdigest()}")
    print(f"SHA256 {hashlib.sha256(image).hexdigest()}")


if __name__ == "__main__":
    main()
