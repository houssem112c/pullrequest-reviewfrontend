export type ReviewStatus = 'PROCESSING' | 'COMPLETED' | 'FAILED';
export type Severity = 'critical' | 'high' | 'medium' | 'low';
export type FindingCategory = 'security' | 'bug' | 'style' | 'test';

export interface GithubSessionResponse {
  authenticated: boolean;
  user?: {
    id: number;
    login: string;
    avatarUrl: string | null;
  };
}

export interface ReviewListItem {
  id: string;
  repository: string;
  pullNumber: number;
  headSha: string;
  status: ReviewStatus;
  summary: string | null;
  error: string | null;
  createdAt: string;
  updatedAt: string;
  _count: { findings: number };
}

export interface Finding {
  id: string;
  filePath: string;
  line: number;
  category: FindingCategory;
  severity: Severity;
  confidence: number;
  title: string;
  body: string;
  suggestion: string | null;
  createdAt: string;
}

export interface ReviewDetail extends ReviewListItem {
  findings: Finding[];
  tokenUsage: Array<{
    id: string;
    provider: string;
    model: string;
    inputTokens: number;
    outputTokens: number;
    estimatedCostUsd: number | null;
    createdAt: string;
  }>;
  feedback: Array<{ findingId: string | null; helpful: boolean }>;
}

export interface DashboardData {
  stats: {
    reviewsThisWeek: number;
    findings: number;
    tokensUsed: number;
    estimatedCostUsd: number;
  };
  recentReviews: ReviewListItem[];
  findingsBySeverity: Array<{ severity: string; count: number }>;
  reviewsByStatus: Array<{ status: ReviewStatus; count: number }>;
}

export interface ReviewListData {
  items: ReviewListItem[];
  total: number;
  page: number;
  pageSize: number;
}
