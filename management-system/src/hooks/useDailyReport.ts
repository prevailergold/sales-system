import { useState } from "react";
import { fetchDailyReport } from "../services/reportService";

export const useDailyReport = () => {
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(false);

  const loadReport = async () => {
    setLoading(true);
    try {
      const result = await fetchDailyReport();
      setData(result);
    } catch {
      setData(null);
    } finally {
      setLoading(false);
    }
  };

  return { data, loading, loadReport };
};
