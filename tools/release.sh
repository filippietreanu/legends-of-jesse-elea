#!/bin/bash
# every check before a release, one after another; results in out/release.log
cd "$(dirname "$0")"; L=out/release.log; : > $L; run() { echo "== $*" >> $L; timeout 1500 "$@" >> $L 2>&1 || echo "!! FAILED: $*" >> $L; }
run node nav_test.mjs; run node light_test.mjs classic; run node worlds.mjs 052805f classic,xmas,lava,norse,egypt,dino 12345
run python3 test_pets.py; run python3 test_oldsave.py; run python3 test_app.py; run python3 test_hud.py rel all walk,ride,together; run python3 test_gfx.py; run python3 test_sweep.py; echo "== DONE" >> $L
