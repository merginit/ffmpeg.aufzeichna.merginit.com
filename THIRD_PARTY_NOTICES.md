# Third-party Notices

This repository builds a browser FFmpeg core for Aufzeichna.

## FFmpeg

- Project: https://ffmpeg.org/
- Source: https://github.com/FFmpeg/FFmpeg
- Version/ref: `n5.1.4`
- License target for this build: LGPL, with GPL and nonfree parts disabled.

Required configure flags:

```text
--disable-gpl
--disable-nonfree
--disable-postproc
```

## ffmpeg.wasm

- Project: https://github.com/ffmpegwasm/ffmpeg.wasm
- Upstream build ref: `v0.12.10`
- License: MIT for the JavaScript wrapper/build project.

This repo uses the upstream build shape but swaps in `build/Dockerfile.lgpl`.

## JavaScript wrappers used for smoke tests

- `@ffmpeg/ffmpeg` `0.12.15`, MIT
- `@ffmpeg/util` `0.12.2`, MIT

## External libraries

Exact refs are recorded in `build/source-versions.json` and published as
`source-versions.txt` beside each versioned runtime.

The build intentionally excludes GPL/nonfree encoder libraries and components
such as x264, x265, fdk-aac, and postproc.
