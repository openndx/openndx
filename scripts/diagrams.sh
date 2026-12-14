#!/usr/bin/env bash
# SPDX-License-Identifier: Apache-2.0
# Copyright (c) 2026 Lanka Software Foundation

# Export the draw.io diagrams to SVG, or check that each SVG is up to date.
#
#   scripts/diagrams.sh export   export each .drawio file whose .svg is out of date
#   scripts/diagrams.sh check    list the .svg files that are out of date; exit 1 if any
#
# A diagram is a .drawio file, the source people edit, and the .svg next to it,
# which the docs show. An .svg is up to date when it was exported from its
# .drawio file as that file is now. export runs the draw.io desktop app's
# command line, `drawio`, or the command in DRAWIO. It starts each SVG with a
# comment that holds its source's Git blob hash, so check needs only Git.
# export leaves an up-to-date SVG alone, so a different draw.io version doesn't
# rewrite diagrams nobody changed.
#
# `make diagrams`, `make diagrams-check` and the Docs CI workflow call this
# script.

set -euo pipefail

usage() {
    echo "usage: $0 export|check" >&2
    exit 2
}

[ "$#" -eq 1 ] || usage
MODE="$1"
case "$MODE" in
export | check) ;;
*) usage ;;
esac

cd "$(git rev-parse --show-toplevel)"

# The .drawio files Git tracks, and new ones it doesn't ignore.
SOURCES=()
while IFS= read -r -d '' f; do
    if [ -f "$f" ]; then SOURCES+=("$f"); fi
done < <(git ls-files -z --cached --others --exclude-standard -- '*.drawio')

# The comment an SVG starts with: its source's name and Git blob hash.
note() {
    printf '<!-- Exported from %s (Git blob %s) by make diagrams; edit that file, not this one. -->' \
        "$(basename "$1")" "$(git hash-object "$1")"
}

# Whether the SVG $2 was exported from the .drawio file $1 as it is now.
current() {
    [ -f "$2" ] && grep -qF -- "$(note "$1")" "$2"
}

if [ "$MODE" = export ]; then
    read -r -a DRAWIO_CMD <<<"${DRAWIO:-drawio}"
    if ! command -v "${DRAWIO_CMD[0]}" >/dev/null; then
        echo "${DRAWIO_CMD[0]} not found. Install the draw.io desktop app from https://github.com/jgraph/drawio-desktop/releases, or set DRAWIO to its command." >&2
        exit 1
    fi
    TMP="$(mktemp -d)"
    trap 'rm -rf "$TMP"' EXIT
    exported=0
    for src in ${SOURCES[@]+"${SOURCES[@]}"}; do
        svg="${src%.drawio}.svg"
        if current "$src" "$svg"; then continue; fi
        # The light theme fixes the colours, so dark mode doesn't change them.
        "${DRAWIO_CMD[@]}" --export --format svg --svg-theme light --border 16 --output "$TMP/out.svg" "$src" >/dev/null
        if [ ! -s "$TMP/out.svg" ]; then
            echo "draw.io exported nothing for $src" >&2
            exit 1
        fi
        # The note goes after the XML declaration; awk ends the file with a newline.
        awk -v note="$(note "$src")" 'NR == 1 && /^<[?]xml/ { print; print note; next } NR == 1 { print note } { print }' \
            "$TMP/out.svg" >"$svg"
        rm -f "$TMP/out.svg"
        echo "exported $svg"
        exported=$((exported + 1))
    done
    if [ "$exported" -eq 0 ]; then echo "The diagrams are up to date."; fi
    exit 0
fi

status=0
for src in ${SOURCES[@]+"${SOURCES[@]}"}; do
    svg="${src%.drawio}.svg"
    if [ ! -f "$svg" ]; then
        echo "$src has no $svg"
        status=1
    elif ! current "$src" "$svg"; then
        echo "$svg is out of date with $src"
        status=1
    fi
done
# An exported SVG whose source is gone can't be edited any more.
while IFS= read -r -d '' svg; do
    if [ ! -f "${svg%.svg}.drawio" ]; then
        echo "$svg has no ${svg%.svg}.drawio"
        status=1
    fi
done < <(git grep -lzF 'by make diagrams; edit that file' -- '*.svg' || true)
if [ "$status" -ne 0 ]; then
    echo "Run make diagrams, which needs the draw.io desktop app, and commit the result." >&2
fi
exit "$status"
