// License notice test: the page says where TINY 2.1 comes from, whose copyright
// it is and under which licenses it and its network's training data stand, and
// it serves upstream's license texts. Usage: node test/license.cjs URL
const fs = require('fs');
const path = require('path');
const puppeteer = require('/usr/lib/node_modules/puppeteer');
const url = process.argv[2];

const UPSTREAM = 'https://github.com/WollyMonjac/Tiny-2.1';
const COPYRIGHT = 'Copyright (c) 2026 WollyMonjac';
// the notice DATA_LICENSES.md gives for the trained network, word for word
const DATA_NOTICE = 'Contains information from mledoze/countries, which is made available ' +
  'under the ODbL, and from Periodic-Table-JSON (CC BY-SA 3.0).';
const LINKS = [
  UPSTREAM,
  new URL('tiny-license.txt', url).href,
  new URL('tiny-data-licenses.txt', url).href,
  'https://github.com/mledoze/countries',
  'https://opendatacommons.org/licenses/odbl/1-0/',
  'https://github.com/Bowserinator/Periodic-Table-JSON',
  'https://creativecommons.org/licenses/by-sa/3.0/',
];
const FILES = [
  ['tiny-license.txt', 'LICENSE', [COPYRIGHT, 'Permission is hereby granted, free of charge']],
  ['tiny-data-licenses.txt', 'DATA_LICENSES.md',
    ['mledoze/countries', 'ODbL', 'Periodic-Table-JSON', 'CC BY-SA 3.0', 'TINY.BIN']],
];

const failures = [];
const check = (ok, what) => {
  console.log((ok ? 'ok   ' : 'FAIL ') + what);
  if (!ok) failures.push(what);
};

(async () => {
  const browser = await puppeteer.launch({ headless: true, args: ['--no-sandbox'] });
  const page = await browser.newPage();
  await page.setViewport({ width: 1100, height: 1000 });
  await page.goto(url, { waitUntil: 'networkidle0' });
  // innerText holds rendered text only: a hidden notice does not count
  const text = await page.evaluate(() => document.body.innerText.replace(/\s+/g, ' '));
  check(text.includes(COPYRIGHT), 'page shows "' + COPYRIGHT + '"');
  check(text.includes(DATA_NOTICE), 'page shows the data notice of DATA_LICENSES.md');
  // CC BY-SA 3.0 section 4(c): name the original author
  check(text.includes('Periodic-Table-JSON is by Bowserinator'), 'page names the author of Periodic-Table-JSON');
  const shown = await page.evaluate(() => [...document.querySelectorAll('a[href]')]
    .filter((a) => a.getClientRects().length > 0 && a.innerText.trim())
    .map((a) => a.href));
  for (const href of LINKS) check(shown.includes(href), 'page shows a link to ' + href);
  await browser.close();

  const local = path.join(__dirname, '..', 'upstream');
  for (const [file, source, must] of FILES) {
    const r = await fetch(new URL(file, url));
    const body = Buffer.from(await r.arrayBuffer());
    const type = r.headers.get('content-type') || '';
    check(r.status === 200, file + ': HTTP ' + r.status);
    check(type.startsWith('text/plain'), file + ': content-type ' + type);
    for (const m of must) check(body.includes(m), file + ' contains "' + m + '"');
    if (fs.existsSync(path.join(local, source))) {
      check(body.equals(fs.readFileSync(path.join(local, source))),
        file + ' is byte-equal to upstream/' + source);
    } else {
      console.log('skip ' + file + ' against upstream/' + source + ' (no checkout)');
    }
  }
  console.log(failures.length ? failures.length + ' failed' : 'all passed');
  process.exit(failures.length ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
