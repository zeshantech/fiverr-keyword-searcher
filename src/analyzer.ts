import { GigInfo, KeywordReport, KeywordStats } from './types';

function median(values: number[]): number | undefined {
  if (values.length === 0) return undefined;
  const sorted = [...values].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  if (sorted.length % 2 === 0) return (sorted[mid - 1] + sorted[mid]) / 2;
  return sorted[mid];
}

export function analyze(keyword: string, gigs: GigInfo[], totalGigs?: number): KeywordStats {
  const orders = gigs.map(g => g.ordersInQueue).filter((n): n is number => typeof n === 'number');
  const prices = gigs.map(g => g.priceFrom).filter((n): n is number => typeof n === 'number');
  const ratings = gigs.map(g => g.rating).filter((n): n is number => typeof n === 'number');
  const reviews = gigs.map(g => g.reviewCount).filter((n): n is number => typeof n === 'number');

  const avg = (arr: number[]) => arr.length ? arr.reduce((a, b) => a + b, 0) / arr.length : undefined;

  const stats: KeywordStats = {
    keyword,
    totalGigsFound: totalGigs,
    firstPageGigCount: gigs.length,
    avgOrdersInQueue: avg(orders),
    medianPriceFrom: median(prices),
    avgRating: avg(ratings),
    avgReviews: avg(reviews),
  };
  return stats;
}

export function buildReport(keywords: string[], perKeywordResults: Array<{ totalGigs?: number; gigs: GigInfo[]; }>): KeywordReport {
  const stats: KeywordStats[] = [];
  const gigsAll: GigInfo[] = [];
  keywords.forEach((keyword, idx) => {
    const { totalGigs, gigs } = perKeywordResults[idx] ?? { gigs: [] };
    const stat = analyze(keyword, gigs, totalGigs);
    stats.push(stat);
    gigsAll.push(...gigs);
  });
  return { stats, gigs: gigsAll };
}

export function suggestTopKeywords(report: KeywordReport, topN = 5): { keyword: string; score: number; stats: KeywordStats }[] {
  // Score: favor low competition (totalGigsFound), high avgOrdersInQueue, high firstPageGigCount
  // Normalize roughly; missing values are penalized
  const entries = report.stats.map(s => {
    const competition = s.totalGigsFound ?? 999999;
    const orders = s.avgOrdersInQueue ?? 0;
    const firstPage = s.firstPageGigCount;

    // simple heuristic score
    const score = (orders + 0.1 * firstPage) / Math.log10(competition + 10);
    return { keyword: s.keyword, score, stats: s };
  });
  return entries.sort((a, b) => b.score - a.score).slice(0, topN);
}
