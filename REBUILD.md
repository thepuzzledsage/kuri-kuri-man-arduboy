# Rebuild Kuri-Kuri Man v1.0.0

Extract Kuri-Kuri-Man-source.zip and open the folder containing build.js. Install Node.js 22 or newer. The release was checked with Node.js 24.24.0. No npm installation or separate library sources are needed.

    node build.js
    node player.js
    node verify.js
    node checkplayer.js

The first command uses asm.js, assets.js, art.js and opening.raw to write Kuri-Kuri-Man.hex, rom.bin and labels.json. The second packages the ROM with cpu.js in Kuri-Kuri-Man.html. Open the HTML locally to play. The last two commands run the checks. See [testing](docs/testing.md).

Compare the two game files against SHA256SUMS.txt from the release. On Windows run the following in PowerShell.

    Get-FileHash Kuri-Kuri-Man.hex, Kuri-Kuri-Man.html -Algorithm SHA256

Keep opening.raw binary and the original JavaScript line endings when comparing hashes. Changes to the interpreter or line endings can change the HTML digest.

[License](LICENSE) · [Third-party notices](THIRD-PARTY-NOTICES.md)
