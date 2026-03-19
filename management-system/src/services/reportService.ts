import { apiService } from "./api"; // your existing axios instance

export const fetchDailyReport = async () => {
  const res = await apiService.get<any>("/reports/daily");
  return res.data;
};
