#!/usr/bin/env bash
# Höjer versionen i index.html och phone.html med ett. Kör efter varje ändring som ska ut till festen.
cd "$(dirname "$0")/.." || exit 1
v=$(grep -o 'const VERSION = [0-9]*' index.html | grep -o '[0-9]*$'); n=$((v + 1))
sed -i "s/const VERSION = $v;/const VERSION = $n;/" index.html phone.html
grep -H 'const VERSION' index.html phone.html
