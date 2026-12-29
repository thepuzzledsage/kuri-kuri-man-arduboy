# Testing and build size

The release ROM occupies 19,166 of 28,672 application bytes, leaving 9,506 bytes free. The HEX and browser player contain the same program.

The original shake was playtested on Arduboy FX. The installed cart slot was read back and verified. The original Arduboy is a build target. Physical testing was on FX hardware.

Run **Test.cmd** or use the commands in the [rebuild guide](../REBUILD.md). The simulator checks the opening against 342 source frames, including the display offsets, then exercises movement, overlapping rocks, fire, pause, the FX shortcut, damage, score and retry. The browser test runs 400 updates in a simulated event loop.

[Back to Kuri-Kuri Man](../README.md)
