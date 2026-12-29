#!/bin/sh
# Exercise the extracted package, outside the checkout and without node_modules.
set -eu
package=${1:?Pass a candidate .tgz}
temp=$(mktemp -d)
trap 'rm -rf "$temp"' EXIT
tar -xzf "$package" -C "$temp"
cd "$temp"
unset NODE_PATH
printf '%s\n' 'A=(0,0);P=on(A,1,0);segment(A,P);spin(P);time(2)' > probe.dd
for format in gif mp4; do
    node package/generate-cli.cjs "$format" probe.dd "probe.$format" 320 12
    ffmpeg -v error -xerror -i "probe.$format" -progress progress.txt -f null -
    frames=$(sed -n 's/^frame= *//p' progress.txt | tail -1)
    if [ "$frames" != 24 ]; then
        echo "Expected 24 decoded $format frames, got $frames" >&2
        exit 1
    fi
    echo "$format decoded $frames frames"
done
