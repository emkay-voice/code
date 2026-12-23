#!/usr/bin/env bash
# ovos-gui-web (Apache-2.0) – Emkay's screen – for the face pack preview
# (facepacks.js, #38): its library release into media/ovos-gui-web/, which the
# preview's webview loads. Take the version Emkay has (emkay-voice/emkay:
# tools/fetch_gui_web.py).
#
#   tools/vendor_gui_web.sh [tag]
set -euo pipefail
here="$(cd "$(dirname "$0")/.." && pwd)"
v="${1:-v0.2.0a85}"
tmp="$(mktemp -d)"
cd "$tmp"
gh release download "$v" -R emkay-voice/ovos-gui-web -p ovos-gui-web.tar.gz
rm -rf "$here/media/ovos-gui-web"
mkdir -p "$here/media/ovos-gui-web"
tar xzf ovos-gui-web.tar.gz -C "$here/media/ovos-gui-web"
rm -rf "$here/media/ovos-gui-web/python"   # the control panel page, not for a webview
echo "$v" > "$here/media/ovos-gui-web/VERSION"
rm -rf "$tmp"
echo "media/ovos-gui-web: ovos-gui-web $v"
