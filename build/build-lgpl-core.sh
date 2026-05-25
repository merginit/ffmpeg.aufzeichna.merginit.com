#!/usr/bin/env bash

set -euo pipefail

CORE_VERSION="${CORE_VERSION:-0.1.0}"
CUSTOM_DOMAIN="${CUSTOM_DOMAIN:-ffmpeg.merginit.com}"
UPSTREAM_REPO="${UPSTREAM_REPO:-https://github.com/ffmpegwasm/ffmpeg.wasm.git}"
UPSTREAM_REF="${UPSTREAM_REF:-v0.12.10}"
UPSTREAM_COMMIT="${UPSTREAM_COMMIT:-c3a763857c5e615ae8674715ad5e4f63ff469e9d}"
COLLECT_SOURCES="${COLLECT_SOURCES:-true}"

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
REPO_ROOT="$(cd "$SCRIPT_DIR/.." && pwd)"
BUILD_DIR="$REPO_ROOT/.build"
UPSTREAM_DIR="$BUILD_DIR/ffmpeg.wasm"
CORE_OUTPUT_DIR="$BUILD_DIR/core-output"
VERSION_DIR="$REPO_ROOT/dist/ffmpeg-lgpl/$CORE_VERSION"

rm -rf "$UPSTREAM_DIR" "$CORE_OUTPUT_DIR" "$VERSION_DIR"
mkdir -p "$BUILD_DIR" "$VERSION_DIR"

if [[ -n "$CUSTOM_DOMAIN" ]]; then
	printf '%s\n' "$CUSTOM_DOMAIN" > "$REPO_ROOT/dist/CNAME"
fi

echo "Cloning ffmpeg.wasm $UPSTREAM_REF..."
git clone --depth 1 --branch "$UPSTREAM_REF" "$UPSTREAM_REPO" "$UPSTREAM_DIR"

actual_commit="$(git -C "$UPSTREAM_DIR" rev-parse HEAD)"
if [[ "$actual_commit" != "$UPSTREAM_COMMIT" ]]; then
	echo "Unexpected ffmpeg.wasm commit: $actual_commit" >&2
	echo "Expected: $UPSTREAM_COMMIT" >&2
	exit 1
fi

echo "Running policy check before Docker build..."
node "$REPO_ROOT/scripts/verify-policy.mjs"

echo "Building LGPL-only FFmpeg core..."
docker buildx build \
	--progress=plain \
	--build-arg EXTRA_CFLAGS="-O3 -msimd128" \
	--build-arg FFMPEG_ST=yes \
	-f "$REPO_ROOT/build/Dockerfile.lgpl" \
	-o "$CORE_OUTPUT_DIR" \
	"$UPSTREAM_DIR"

cp "$CORE_OUTPUT_DIR/esm/ffmpeg-core.js" "$VERSION_DIR/ffmpeg-core.js"
cp "$CORE_OUTPUT_DIR/esm/ffmpeg-core.wasm" "$VERSION_DIR/ffmpeg-core.wasm"
cp "$REPO_ROOT/build/ffmpeg-configure-flags.txt" "$VERSION_DIR/ffmpeg-configure-flags.txt"

node "$REPO_ROOT/scripts/write-source-manifest.mjs" "$VERSION_DIR"

if [[ "$COLLECT_SOURCES" == "true" ]]; then
	node "$REPO_ROOT/scripts/collect-sources.mjs" "$VERSION_DIR"
else
	echo "Skipping source archive collection because COLLECT_SOURCES=$COLLECT_SOURCES"
fi

node "$REPO_ROOT/scripts/verify-dist.mjs" "$VERSION_DIR"

echo "Built $VERSION_DIR"
