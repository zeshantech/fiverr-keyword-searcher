import ExcelJS from 'exceljs';
import path from 'node:path';
import { reportsPath } from './env';
import { KeywordReport } from './types';

export async function createExcelReport(report: KeywordReport): Promise<string> {
  const workbook = new ExcelJS.Workbook();

  const sheet1 = workbook.addWorksheet('Summary');
  sheet1.columns = [
    { header: 'Keyword', key: 'keyword', width: 40 },
    { header: 'Total Gigs', key: 'total', width: 12 },
    { header: 'First Page Gigs', key: 'firstPage', width: 16 },
    { header: 'Avg Orders in Queue', key: 'avgOrders', width: 20 },
    { header: 'Median Price From', key: 'medianPrice', width: 18 },
    { header: 'Avg Rating', key: 'avgRating', width: 12 },
    { header: 'Avg Reviews', key: 'avgReviews', width: 14 },
  ];
  for (const s of report.stats) {
    sheet1.addRow({
      keyword: s.keyword,
      total: s.totalGigsFound ?? '',
      firstPage: s.firstPageGigCount,
      avgOrders: s.avgOrdersInQueue?.toFixed(2) ?? '',
      medianPrice: s.medianPriceFrom?.toFixed(2) ?? '',
      avgRating: s.avgRating?.toFixed(2) ?? '',
      avgReviews: s.avgReviews?.toFixed(0) ?? '',
    });
  }

  const sheet2 = workbook.addWorksheet('Gigs');
  sheet2.columns = [
    { header: 'Keyword', key: 'keyword', width: 35 },
    { header: 'Title', key: 'title', width: 60 },
    { header: 'Seller', key: 'seller', width: 22 },
    { header: 'Level', key: 'level', width: 16 },
    { header: 'Rating', key: 'rating', width: 10 },
    { header: 'Reviews', key: 'reviews', width: 10 },
    { header: 'Orders in Queue', key: 'queue', width: 16 },
    { header: 'Price From', key: 'price', width: 12 },
    { header: 'URL', key: 'url', width: 60 },
  ];
  for (const g of report.gigs) {
    sheet2.addRow({
      keyword: g.keyword,
      title: g.title,
      seller: g.sellerName ?? '',
      level: g.sellerLevel ?? '',
      rating: g.rating ?? '',
      reviews: g.reviewCount ?? '',
      queue: g.ordersInQueue ?? '',
      price: g.priceFrom ?? '',
      url: g.gigUrl ?? '',
    });
  }

  const fileName = `fiverr_keywords_${new Date().toISOString().replace(/[:.]/g, '-')}.xlsx`;
  const fullPath = path.join(reportsPath(), fileName);
  await workbook.xlsx.writeFile(fullPath);
  return fullPath;
}
