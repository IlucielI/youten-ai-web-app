export interface AIUsageSummaryDTO {
  total_prompt_tokens: number;
  total_completion_tokens: number;
  total_tokens: number;
  total_audio_seconds: number;
  total_requests: number;
  estimated_cost_usd?: number;
  estimated_cost_idr?: number;
  currency_rate_usd_to_idr?: number;
}

export interface AIUsageDailyTrendDTO {
  date: string;
  prompt_tokens: number;
  completion_tokens: number;
  total_tokens: number;
  audio_seconds: number;
  requests: number;
  estimated_cost_usd?: number;
  estimated_cost_idr?: number;
}

export interface AIUsageBreakdownDTO {
  service_type: string;
  model_name: string;
  prompt_tokens: number;
  completion_tokens: number;
  total_tokens: number;
  audio_seconds: number;
  requests: number;
  estimated_cost_usd?: number;
  estimated_cost_idr?: number;
}

export interface AIUsageLogItemDTO {
  id: string;
  recording_id?: string | null;
  recording_title?: string | null;
  service_type: string;
  provider: string;
  model_name: string;
  prompt_tokens: number;
  completion_tokens: number;
  total_tokens: number;
  audio_seconds: number;
  latency_ms: number;
  created_at: string;
  estimated_cost_usd?: number;
  estimated_cost_idr?: number;
}

export interface AIUsagePaginationDTO {
  current_page?: number;
  page?: number;
  page_size?: number;
  limit?: number;
  total_items: number;
  total_pages: number;
}

export interface UserAIUsageStatsResponse {
  summary: AIUsageSummaryDTO;
  daily_trend: AIUsageDailyTrendDTO[];
  breakdown: AIUsageBreakdownDTO[];
  items: AIUsageLogItemDTO[];
  pagination: AIUsagePaginationDTO;
}

export interface UserAIUsageStatsQuery {
  start_date?: string;
  end_date?: string;
  service_type?: string;
  workspace_id?: string;
  page?: number;
  limit?: number;
}
