#!/bin/bash
# Every shop picture: bash render.sh <python with bpy, numpy, pillow> <work folder> [ids]. About 2 minutes each on two cores; finished ones are skipped.
P=$1; W=$2; shift 2; cd "$(dirname "$0")"; node jobs.mjs "$W/jobs"; mkdir -p "$W/exr"
for j in ${@:-$(ls "$W/jobs" | sed 's/.json//')}; do [ -f "$W/exr/$j.ok" ] && continue
  "$P" scene.py "$W/jobs/$j.json" 1000 44 "$W/exr/$j.exr" > "$W/exr/$j.log" 2>&1 && "$P" scene.py "$W/jobs/$j.json" 200 64 "$W/exr/$j-fog.exr" fog >> "$W/exr/$j.log" 2>&1 && "$P" grade.py "$W/exr/$j.exr" "$W/exr/$j-fog.exr" "../../../public/bloom/$j.webp" >> "$W/exr/$j.log" 2>&1 && touch "$W/exr/$j.ok" && echo "$j"
done
