# AUFZEICHNA Desktop FFmpeg Sidecars 0.1.0

This directory publishes source/build notices for the FFmpeg and FFprobe sidecar
executables bundled with AUFZEICHNA desktop release 0.1.0.

The executables are distributed by the AUFZEICHNA desktop app repository and are
invoked as external Tauri sidecar processes. They are not linked into the
proprietary Rust application binary.

License target: LGPLv3-or-later.

Source/build package URL:

https://ffmpeg.aufzeichna.merginit.com/ffmpeg-desktop-lgpl/0.1.0/

Files:

- `index.html`: directory landing page linking to all release notices.
- `FFmpeg-LGPLv3-or-later.txt`: FFmpeg license notice for this sidecar build.
- `ffmpeg-configure-flags.txt`: configure flags reported by the bundled binaries.
- `source-versions.txt`: exact source/ref and build provenance notes available for this release.
- `checksums.sha256`: SHA256 checksums for the desktop app sidecar executables.

The configure flags must not enable GPL-only or nonfree components such as x264,
x265, or fdk-aac.
