export interface ESGNewsItem {
  id: string;
  category: string;
  title_en: string;
  title_zh: string;
  summary_en: string;
  summary_zh: string;
  source: string;
  url: string;
  date: string;
  relevance_score: number; // 0-100
}

export interface GenerationState {
  isGenerating: boolean;
  progress: number;
  currentAction: string;
  error?: string;
}

export type Language = 'EN' | 'ZH';
export type Theme = 'light' | 'dark';
export type ViewMode = 'list' | 'grid';
export type SortBy = 'category' | 'importance';

export interface DateRange {
  startDate: string;
  endDate: string;
}