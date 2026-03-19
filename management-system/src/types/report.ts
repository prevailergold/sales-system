export interface DailyReport {
  data: DailyReport | PromiseLike<DailyReport>;
  date: string;
  summary: {
    totalSales: number;
    transactions: number;
    itemsSold: number;
    paymentBreakdown: {
      cash: number;
      transfer: number;
      pos: number;
    };
  };
  products: {
    productId: string;
    name: string;
    quantitySold: number;
    revenue: number;
  }[];
}
