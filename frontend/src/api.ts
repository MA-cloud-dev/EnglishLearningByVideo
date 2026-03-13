import axios from 'axios';

const api = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL || 'http://localhost:8080/api',
  timeout: 30000,
  headers: {
    'Content-Type': 'application/json',
  },
});

// 请求拦截器：如果在 localStorage 中有 token，则附加到请求头
api.interceptors.request.use(config => {
  const token = localStorage.getItem('token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// 响应拦截器：如果返回 401（未授权），则清除 localStorage 里的用户信息并带回登录页
api.interceptors.response.use(
  response => response,
  error => {
    if (error.response && error.response.status === 401) {
      localStorage.removeItem('token');
      localStorage.removeItem('username');
      // 如果不是已经在登录页，则重定向到登录页
      if (window.location.pathname !== '/login') {
        window.location.href = '/login';
      }
    }
    return Promise.reject(error);
  }
);

export interface StudyPlan {
  id: number;
  videoUrl: string;
  videoTitle: string;
  durationSeconds: number;
  currentDay: number;
  status: string;
  startDate: string;
  endDate: string;
  createdAt: string;
}

export interface DailyTask {
  id: number;
  planId: number;
  dayNumber: number;
  taskType: 'PREVIEW' | 'DEEP_STUDY' | 'REVIEW';
  segmentStart: number | null;
  segmentEnd: number | null;
  completed: boolean;
  scheduledDate: string;
  completedAt: string | null;
}

export interface PlanDetail {
  plan: StudyPlan;
  tasks: DailyTask[];
}

export interface CreatePlanRequest {
  youtubeUrl: string;
  startDate: string; // yyyy-MM-dd
}

export interface CalendarDay {
  date: string;
  status: 'completed' | 'missed' | 'pending' | 'none';
  dayNumber: number | null;
}

export interface CalendarResponse {
  days: CalendarDay[];
}

export interface HistoryPlanSummary {
  id: number;
  videoUrl: string;
  videoTitle: string;
  durationSeconds: number;
  status: 'COMPLETED' | 'CANCELLED';
  startDate: string | null;
  endDate: string | null;
  createdAt: string;
  completedDays: number;
  totalDays: number;
}

export interface HistoryPlanDetail {
  plan: HistoryPlanSummary;
  tasks: DailyTask[];
}

/** 创建学习计划 */
export const createPlan = (data: CreatePlanRequest) =>
  api.post<StudyPlan>('/plan', data);

/** 获取当前活跃计划 */
export const getActivePlan = () =>
  api.get<PlanDetail | { plan: 'none' }>('/plan/active');

/** 获取计划详情 */
export const getPlanDetail = (id: number) =>
  api.get<PlanDetail>(`/plan/${id}`);

/** 获取今日任务 */
export const getTodayTask = (id: number) =>
  api.get<DailyTask>(`/plan/${id}/today`);

/** 标记某天完成 */
export const completeDay = (id: number, day: number) =>
  api.put<StudyPlan>(`/plan/${id}/day/${day}/complete`);

/** 取消计划 */
export const cancelPlan = (id: number) =>
  api.delete(`/plan/${id}/cancel`);

/** 获取日历数据 */
export const getCalendarData = (yearMonth: string) =>
  api.get<CalendarResponse>(`/plan/calendar`, { params: { yearMonth } });

/** 获取历史计划列表 */
export const getHistoryPlans = () =>
  api.get<HistoryPlanSummary[]>('/history/plans');

/** 获取历史计划详情 */
export const getHistoryPlanDetail = (id: number) =>
  api.get<HistoryPlanDetail>(`/history/plans/${id}`);

/** 删除历史计划 */
export const deleteHistoryPlan = (id: number) =>
  api.delete<{ message: string }>(`/history/plans/${id}`);

/** 登录接口 */
export const login = (data: { username: string; password: string }) =>
  api.post<{ token: string; username: string }>('/auth/login', data);

export default api;
