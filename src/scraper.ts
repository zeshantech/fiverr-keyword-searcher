import puppeteer from 'puppeteer-extra';
import StealthPlugin from 'puppeteer-extra-plugin-stealth';
import { env } from './env';
import pLimit from 'p-limit';
import { GigInfo } from './types';

puppeteer.use(StealthPlugin());

const FIVERR_SEARCH_URL = 'https://www.fiverr.com/search/gigs?query=';

function sleep(ms: number) { return new Promise(res => setTimeout(res, ms)); }

async function launchBrowser() {
  const browser = await puppeteer.launch({
    headless: env.HEADLESS !== 'false',
    args: [
      '--no-sandbox',
      '--disable-setuid-sandbox',
      '--disable-dev-shm-usage',
      '--window-size=1366,768',
    ],
    defaultViewport: { width: 1366, height: 768 },
  });
  return browser;
}

async function acceptCookiesIfPresent(page: any) {
  try {
    await page.waitForSelector('[data-testid="dialog-accept"]', { timeout: 5000 });
    await page.click('[data-testid="dialog-accept"]');
    await sleep(500);
  } catch {}
}

async function autoScroll(page: any) {
  await page.evaluate(async () => {
    await new Promise<void>((resolve) => {
      let totalHeight = 0;
      const distance = 200;
      const timer = setInterval(() => {
        const scrollHeight = document.body.scrollHeight;
        window.scrollBy(0, distance);
        totalHeight += distance;
        if (totalHeight >= scrollHeight - window.innerHeight) {
          clearInterval(timer);
          resolve();
        }
      }, 200);
    });
  });
}

async function extractOrdersFromGigPage(page: any): Promise<number | undefined> {
  try {
    await page.waitForSelector('body', { timeout: 10000 });
    const text: string = await page.evaluate(() => document.body.innerText || '');
    const match = text.match(/(\d+)\s+orders?\s+in\s+queue/i);
    if (match) return parseInt(match[1], 10);
  } catch {}
  return undefined;
}

async function bypassCaptcha(page: any) {
  
}

export async function scrapeKeyword(browser: any, keyword: string): Promise<{ totalGigs?: number; gigs: GigInfo[]; }> {
  const page = await browser.newPage();
  await page.setUserAgent('Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36');
  await page.setExtraHTTPHeaders({ 'accept-language': 'en-US,en;q=0.9' });

  const url = FIVERR_SEARCH_URL + encodeURIComponent(keyword);
  await page.goto(url, { waitUntil: 'networkidle2', timeout: 90_000 });
  await bypassCaptcha(page);
    await new Promise(resolve => setTimeout(resolve, 8000));
  await acceptCookiesIfPresent(page);
  await autoScroll(page);

  let totalGigs = await page.evaluate(() => {
    const element = document.querySelector('#__ZONE__main > div > div > div > div > div.layout-row.flex-items-end.flex-between > div.flex.flex-col > div > p');
    return element ? element.innerHTML : null;
  });

  // select gig cards
  const gigs: GigInfo[] = [];
  const cardSelectors = [
    '[data-analytics-label="gig-card"]',
    'article',
  ];
  const selector = cardSelectors.join(',');
  const cards = await page.$$(selector);

  for (const card of cards) {
    try {
      const gig: GigInfo = { keyword } as GigInfo;

      gig.title = await card.$eval('a[href*="/gig/"] h3, h3', (el: any) => el.textContent?.trim())
        .catch(() => '') || '';
      gig.gigUrl = await card.$eval('a[href*="/gig/"]', (el: any) => (el as HTMLAnchorElement).href)
        .catch(() => undefined);
      gig.sellerName = await card.$eval('[data-analytics-label="seller_username"], a[href*="/categories/"]+a, a[href*="/profiles/"]', (el: any) => el.textContent?.trim())
        .catch(() => undefined);
      gig.sellerLevel = await card.$eval('[data-qa="seller-level"], [class*="seller-level"]', (el: any) => el.textContent?.trim())
        .catch(() => undefined);

      // rating like 4.9 and review count like (1k+)
      const ratingText: string | undefined = await card.$eval('[aria-label*="rated"], [data-qa="rating"]', (el: any) => el.textContent?.trim())
        .catch(() => undefined);
      if (ratingText) {
        const m = ratingText.match(/(\d+(?:\.\d+)?)/);
        if (m) gig.rating = parseFloat(m[1]);
        const m2 = ratingText.match(/\(([^)]+)\)/);
        if (m2) {
          const countStr = m2[1].replace(/[,\+]/g, '').replace(/k/ig, '000');
          const parsed = parseInt(countStr, 10);
          if (!Number.isNaN(parsed)) gig.reviewCount = parsed;
        }
      }

      // orders in queue text sometimes like "3 Orders in Queue"
      const queueText: string | undefined = await card.$eval('span:has(svg[aria-label*="queue"])', (el: any) => el.textContent?.trim())
        .catch(() => undefined);
      if (queueText) {
        const m = queueText.replace(/[,\.]/g, '').match(/(\d+)/);
        if (m) gig.ordersInQueue = parseInt(m[1], 10);
      }

      // price
      const priceText: string | undefined = await card.$eval('[data-qa="gig-price"], [class*="price"]', (el: any) => el.textContent?.trim())
        .catch(() => undefined);
      if (priceText) {
        const m = priceText.replace(/[,\$€£]/g, '').match(/(\d+(?:\.\d+)?)/);
        if (m) gig.priceFrom = parseFloat(m[1]);
      }

      if (gig.title && gig.gigUrl) {
        gigs.push(gig);
      }
    } catch {
      // ignore individual card failures
    }
  }

  // Deepen ordersInQueue by visiting up to first 8 gig pages (throttle)
  for (let i = 0; i < Math.min(8, gigs.length); i++) {
    const g = gigs[i];
    if (!g.gigUrl || typeof g.ordersInQueue === 'number') continue;
    try {
      const p = await browser.newPage();
      await p.setUserAgent('Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36');
      await p.goto(g.gigUrl, { waitUntil: 'domcontentloaded', timeout: 60_000 });
      g.ordersInQueue = await extractOrdersFromGigPage(p);
      await p.close();
      await sleep(300);
    } catch {}
  }

  await page.close();
  return { totalGigs, gigs };
}

export async function scrapeKeywords(keywords: string[], concurrency = 2) {
  const browser = await launchBrowser();
  const limit = pLimit(concurrency);

  try {
    const results = await Promise.all(keywords.map(k => limit(async () => {
      for (let attempt = 1; attempt <= 2; attempt++) {
        try {
          return await scrapeKeyword(browser, k);
        } catch (err) {
          if (attempt === 2) throw err;
          await sleep(2000 * attempt);
        }
      }
      return { totalGigs: undefined, gigs: [] };
    })));

    return results;
  } finally {
    await browser.close();
  }
}
