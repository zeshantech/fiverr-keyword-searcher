export type NicheKeyword = {
  keyword: string;
};

export type GigInfo = {
  keyword: string;
  title: string;
  sellerName?: string;
  sellerLevel?: string;
  rating?: number; // 0-5
  reviewCount?: number; // total reviews
  ordersInQueue?: number; // current orders
  priceFrom?: number; // lowest visible price on card
  gigUrl?: string;
};

export type KeywordStats = {
  keyword: string;
  totalGigsFound?: number;
  firstPageGigCount: number;
  avgOrdersInQueue?: number;
  medianPriceFrom?: number;
  avgRating?: number;
  avgReviews?: number;
};

export type KeywordReport = {
  stats: KeywordStats[];
  gigs: GigInfo[];
};
