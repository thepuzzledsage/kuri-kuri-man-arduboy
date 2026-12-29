# Kuri-Kuri Man third-party notices

Copyright © 2026 E.L. Pineau · House of Pineau

The [Kuri-Kuri Man Source-Available License v1.0](LICENSE) covers the original game materials. Third-party materials retain their respective terms.

## Firmware

The included JavaScript assembler emits AVR instructions and game data directly. This build does not link the Arduino AVR core, Arduboy2, AVR-Libc or the GCC runtime. The HEX contains no FX bootloader or cart image.

## Browser player and tools

The HTML embeds the game's program and its small instruction interpreter from cpu.js. No Ardens binary or third-party browser library is bundled. Node.js runs the build and tests using its built-in modules. Players supply their own browser. Node.js, Pixelorama, uploaders and browsers are distributed separately by their respective projects.

## Sharing

Keep the game license, credit and these notices with copies. See [REBUILD.md](REBUILD.md) for the source and verification steps. No endorsement by any platform or tool developer is implied.
