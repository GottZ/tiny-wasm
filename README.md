# tiny-wasm

A WebAssembly build of [TINY 2.1](https://github.com/WollyMonjac/Tiny-2.1), a transformer for DOS
written in Turbo C 2.0. Live at <https://tiny.gottz.de/>.

`upstream/dos/TINY.C` is compiled **unchanged** (`-D__TURBOC__`, so it takes its DOS full-screen
path). What Turbo C and the PC used to provide comes from `shim/`:

| Part | Replacement |
|------|-------------|
| `conio.h` (text screen, windows, scrolling) | an 80×25 cell buffer in `shim.c`; `web/app.js` paints it on a canvas (9×16 cells, CP437) |
| `int86(0x10)` (cursor, VGA palette) | `shim.c`; the program's neon palette works as it does on VGA |
| `getch`/`kbhit` | a keyboard queue in `app.js`, blocking through Asyncify |
| `delay`/`sound`/`nosound` | a virtual program clock and timestamped WebAudio events (square-wave oscillator) |
| `TINY.BIN` next to the EXE | embedded in the WASM with `--embed-file` |

## Build and deploy

    ./build.sh                 # builds dist/ and installs it to /var/www/gottz.tiny
    BUILD_ONLY=1 ./build.sh    # dist/ only
    ./build.sh --help

Needs Docker (image `emscripten/emsdk:6.0.13`), Python 3 and the kbd console font
`default8x16.psfu.gz`. `upstream/` is a clone of the upstream repository and not part of this
one: `build.sh` fetches it on the first run. The expected commit is pinned in `build.sh`
(`UPSTREAM_COMMIT`); raise it on purpose when taking a new upstream version.

The build also copies upstream's `LICENSE` and `DATA_LICENSES.md` into the site as
`tiny-license.txt` and `tiny-data-licenses.txt`; the page links to both (see License).

`DEPLOY_DIR` sets the install target. The site is plain static files and works under a strict
Content Security Policy:

    default-src 'none'; script-src 'self' 'wasm-unsafe-eval'; style-src 'self';
    img-src 'self'; connect-src 'self'

## Tests

Headless Chrome through a globally installed puppeteer:

    node test/smoke.cjs https://tiny.gottz.de/ <output dir>   # boot, questions, F1/F4, Esc, restart
    node test/audio.cjs https://tiny.gottz.de/                # speaker timestamps in order, none late
    node test/touch.cjs https://tiny.gottz.de/ <output dir>   # phone input path, /DEMO, /QUIET
    node test/license.cjs https://tiny.gottz.de/              # copyright and data notices, license files

`node test/serve.cjs dist` serves a fresh `dist/` on 127.0.0.1 with the live site's headers and
prints its address, so the same tests run before installing.

Reference for answers: `gcc -x c upstream/dos/TINY.C -lm`, then `./a.out 0 /p` next to `TINY.BIN`
(creativity 0 is deterministic); the page takes `?creativity=0`. Other address options: `?demo`,
`?quiet`, `?classic`, `?mono`. `window.tinyScreen()` returns the screen as text.

## Known limits

- The sound has only been checked by measuring event timestamps, not by ear.
- The network runs at browser speed (over 100 letters per second), so the loading bar and the
  reading scanner are on screen for much less time than on a 486.

## License

This repository (shim, web front end, build and tests) is MIT, see `LICENSE`.

TINY 2.1 itself (`TINY.C`, `TINY.BIN`) is not part of this repository and not covered by that
license. It comes from <https://github.com/WollyMonjac/Tiny-2.1> and is under upstream's own MIT
License. This is upstream's `LICENSE`; the site ships it as `tiny-license.txt` and links to it:

    MIT License

    Copyright (c) 2026 WollyMonjac

    Permission is hereby granted, free of charge, to any person obtaining a copy
    of this software and associated documentation files (the "Software"), to deal
    in the Software without restriction, including without limitation the rights
    to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
    copies of the Software, and to permit persons to whom the Software is
    furnished to do so, subject to the following conditions:

    The above copyright notice and this permission notice shall be included in all
    copies or substantial portions of the Software.

    THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
    IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
    FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
    AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
    LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
    OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
    SOFTWARE.

The network was trained partly on data that keeps its own licenses (upstream's
`DATA_LICENSES.md`, shipped as `tiny-data-licenses.txt`). The page shows its notice with links:

> Contains information from [mledoze/countries](https://github.com/mledoze/countries), which is
> made available under the [ODbL](https://opendatacommons.org/licenses/odbl/1-0/), and from
> [Periodic-Table-JSON](https://github.com/Bowserinator/Periodic-Table-JSON)
> ([CC BY-SA 3.0](https://creativecommons.org/licenses/by-sa/3.0/)).

Periodic-Table-JSON is by Bowserinator; the page names that too.

The kbd console font read at build time is not covered by either license.
