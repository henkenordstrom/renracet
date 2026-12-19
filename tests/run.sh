#!/usr/bin/env bash
# Kör alla flödestester: en låtsas-Firebase på port 9000 och sidorna på port 8080.
# Användning: tests/run.sh            (alla tester)
#             tests/run.sh admin-mobil (bara de tester vars namn innehåller texten)
cd "$(dirname "$0")/.." || exit 1
node tests/mock-firebase.js > /tmp/renracet-mock.log 2>&1 & MOCK=$!
python3 -m http.server 8080 > /tmp/renracet-http.log 2>&1 & WEB=$!
trap 'kill $MOCK $WEB 2>/dev/null' EXIT
sleep 1.5
runs=(turnering-5-mobiler ensam-ren-maste-trycka mobil-offline-vid-start mobil-tillbaka oppna-anmalan-igen 25-renar-resultat
  nya-funktioner uppvarmning "styrsatt tap" "styrsatt beat" "styrsatt zone" takt-synk takt-synk-fel-klocka admin-mobil
  "rita-och-rakna draw" "rita-och-rakna math" "rita-och-rakna color" "rita-och-rakna word" flick "i-mal-och-placering tap" "i-mal-och-placering beat" "i-mal-och-placering zone" slump nodlage styrknapp lotta ingen-upprepning sakerhet ljud-och-effekter programmet admin-styrning namn heatforslag vinsthjul vinsthjul-gubbe vinsthjul-regler hela-kvallen "hela-kvallen 15" "hela-kvallen 20")
fail=0
for r in "${runs[@]}"; do
  [[ -n "$1" && "$r" != *"$1"* ]] && continue
  set -- "$1"; read -r t mode <<< "$r"
  out=$(timeout 400 node "tests/$t.js" $mode 2>&1); code=$?
  # varje test skriver till sist ut sidfelen den såg som en lista: [] betyder inga fel
  if [[ $code -eq 0 && "$(tail -1 <<< "$out")" == *"[]" ]]; then echo "OK    $r"; else echo "FEL   $r"; tail -8 <<< "$out" | sed 's/^/      /'; fail=1; fi
done
exit $fail
