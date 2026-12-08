// Hittar Playwright och Chrome för testerna. Ändra CHROME eller SHOTS med miljövariabler vid behov.
const { execSync } = require('child_process'), fs = require('fs');
let pw; try { pw = require('playwright'); } catch (e) { pw = require(execSync('npm root -g').toString().trim() + '/playwright'); }
pw.exe = process.env.CHROME || ['/usr/bin/google-chrome', '/opt/pw-browsers/chromium'].find(p => fs.existsSync(p));
pw.shots = process.env.SHOTS || '/tmp/renracet-shots'; fs.mkdirSync(pw.shots, { recursive: true });
module.exports = pw;
