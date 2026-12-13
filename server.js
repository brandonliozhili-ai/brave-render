const express = require('express');
const puppeteer = require('puppeteer-core');
const app = express();

let browserPromise = null;

function getBrowser() {
  if (!browserPromise) {
    browserPromise = puppeteer.launch({
      executablePath: '/usr/bin/brave-browser',
      headless: true,
      protocolTimeout: 60000,
      args: ['--no-sandbox', '--disable-dev-shm-usage', '--disable-gpu',
             '--disable-extensions']
    }).then(b => {
      b.on('disconnected', () => { browserPromise = null; });
      return b;
    }).catch(e => { browserPromise = null; throw e; });
  }
  return browserPromise;
}

async function scrape() {
  const browser = await getBrowser();
  const context = await browser.createBrowserContext();
  try {
    const page = await context.newPage();
    await page.setRequestInterception(true);
    page.on('request', r =>
      (['image', 'media', 'font'].includes(r.resourceType())
        ? r.abort() : r.continue()).catch(() => {}));
    await page.goto('https://example.com',
      { waitUntil: 'domcontentloaded', timeout: 30000 });
    return await page.title();
  } finally {
    await context.close().catch(() => {});
  }
}

let queue = Promise.resolve();
let waiting = 0;

app.get('/', (req, res) => {
  if (waiting >= 5) return res.status(503).send('Busy, try again');
  waiting++;
  queue = queue.then(async () => {
    try { res.send(await scrape()); }
    catch (e) { console.error(e); res.status(500).send('Failed'); }
    finally { waiting--; }
  });
});

app.get('/health', (req, res) => res.send('ok'));

app.listen(process.env.PORT || 10000, '0.0.0.0');
