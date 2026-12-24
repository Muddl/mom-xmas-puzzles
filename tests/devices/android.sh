#!/bin/bash
# What the Android job in .github/workflows/devices.yml does once the emulator is up.
python3 tests/server.py 4173 >/dev/null 2>&1 &
export SITE=http://127.0.0.1:4173
export LONG_LINK="$(node tests/devices/links.mjs 1700)"
node tests/devices/android.mjs
