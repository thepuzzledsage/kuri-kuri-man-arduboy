# Kuri-Kuri Man

![Kuri-Kuri Man · House of Pineau](docs/media/social-preview.png)

**The mountain shook. He rolled over. Then it shook again.**

**[Play in your browser](https://thepuzzledsage.itch.io/kuri-kuri-man)** · [Watch the trailer](https://youtu.be/V3jsnoDajws) · **[Download Kuri-Kuri-Man.hex](https://github.com/thepuzzledsage/kuri-kuri-man-arduboy/releases/download/v1.0.0/Kuri-Kuri-Man.hex)** · [Version 1.0.0, sources and checksums](https://github.com/thepuzzledsage/kuri-kuri-man-arduboy/releases/tag/v1.0.0)

![Kuri-Kuri Man in flight](docs/media/flight.gif)

## Install on Arduboy FX

1. Download **Kuri-Kuri-Man.hex**. Connect the powered device with a USB data cable and open the FX menu.
2. Open the [Arduboy Web Flasher](https://bateske.github.io/ArduboyWebFlasher/) in Chrome or Edge. Choose Arduboy FX and select your device.
3. Choose **File Select** and check that the filename is **Kuri-Kuri-Man.hex**. A full cart image can replace your library.
4. Upload the HEX and wait for completion. This replaces the active game and leaves the FX library in place.

On an original Arduboy, load the same HEX with your usual uploader. No external data file is needed.

## Play

![The sleeping dragon in the opening cave](docs/media/title.png)

Press **A** to wake up. The heart shows how many hits you have in reserve. At zero, the next hit ends your flight. The number on the right counts the seconds you stay in the air.

| Control | Action |
| --- | --- |
| D-pad | Fly in eight directions |
| A | Breathe fire. Hold to repeat. |
| B | Pause or resume during flight |
| A at the final score | Release and press again to retry |
| Hold Up + Down for three seconds | Return to the FX menu |

For offline play, [download the HTML file](https://github.com/thepuzzledsage/kuri-kuri-man-arduboy/releases/download/v1.0.0/Kuri-Kuri-Man.html) and open it in a browser. Use the arrow keys and A and B, or the on-screen buttons.

## Build and play on Windows

1. Install Node.js 22 or newer. Extract the source archive into a writable folder.
2. Run **Build.cmd** to build the HEX and browser player.
3. Run **Play.cmd** to open the game in your browser, or **Test.cmd** to run the checks.

The commands work offline and never write to a connected device. See the [rebuild guide](REBUILD.md) for other systems.

## From the cliff to the clouds

| Takeoff | Flight |
| --- | --- |
| ![Leaving the cliff](docs/media/cliff.png) | ![Flying above the mountains](docs/media/flight.png) |

[Development story](docs/development.md) · [Testing and build size](docs/testing.md) · [Third-party software](docs/third-party.md)

## Credits

A game by **[E.L. Pineau](https://elpineau.com) · House of Pineau**. I drew the opening cave in Pixelorama and used AI tools to help write, optimize and test the game.

Kuri-Kuri Man is free to play. If you enjoyed it, you can [leave a tip on Ko-fi](https://ko-fi.com/thepuzzledsage) to support my next game.

## License and sharing

Copyright © 2026 E.L. Pineau · House of Pineau

Kuri-Kuri Man is source-available. You can play, study and modify it privately, share unmodified copies for free under the [Kuri-Kuri Man Source-Available License v1.0](LICENSE), and monetize gameplay videos and reviews. Commercial distribution and publishing modified games require written permission, subject to the exceptions in the license.

Keep the license, credits and [third-party notices](THIRD-PARTY-NOTICES.md) with distributed copies. See the [source and rebuild guide](REBUILD.md).
