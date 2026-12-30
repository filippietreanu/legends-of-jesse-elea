#!/bin/bash
# every check before a release, one after another; results in out/release.log
cd "$(dirname "$0")"; L=out/release.log; : > $L; run() { echo "== $*" >> $L; timeout 2400 "$@" >> $L 2>&1 || echo "!! FAILED: $*" >> $L; }
run node nav_test.mjs; run node light_test.mjs classic; run node worlds.mjs 052805f classic,xmas,lava,norse,egypt,dino 12345
run python3 test_pets.py; run python3 test_bond.py; run python3 test_bold.py; run python3 test_talk.py; run python3 test_keys.py; run python3 tour.py phone; run python3 test_ride_friends.py; run python3 monkey.py classic,xmas,lava,norse,egypt,dino,dracula 11 400; run python3 test_oldsave.py; run python3 test_app.py; run python3 test_hub.py; run python3 test_ui.py; run python3 test_gfx.py; run python3 test_sweep.py; echo "== DONE" >> $L
