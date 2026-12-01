import { useCallback, useEffect, useState, type ReactNode } from 'react';
import {
  Activity,
  ArrowLeft,
  ArrowRight,
  Bell,
  Bot,
  Check,
  ChevronDown,
  ChevronRight,
  CircleAlert,
  CircleCheck,
  CircleDollarSign,
  Clock3,
  Code2,
  ExternalLink,
  FileCode2,
  Github,
  GitPullRequest,
  LoaderCircle,
  LogOut,
  RefreshCw,
  Search,
  ShieldCheck,
  Sparkles,
  ThumbsDown,
  ThumbsUp,
  Zap
} from 'lucide-react';
import { Link, NavLink, Outlet, Route, Routes, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { api, getStatusTotal } from './api';
import type { DashboardData, Finding, GithubSessionResponse, ReviewDetail, ReviewListData, ReviewListItem, ReviewStatus } from './types';

function App() {
  const [account, setAccount] = useState<GithubSessionResponse['user']>();
  const [authLoading, setAuthLoading] = useState(true);
  const [authError, setAuthError] = useState('');
  const [logoutError, setLogoutError] = useState('');
  const [searchParams] = useSearchParams();

  useEffect(() => {
    let active = true;
    api.session()
      .then((session) => {
        if (active) {
          setAccount(session.user);
          if (!session.authenticated && searchParams.get('auth') === 'denied') {
            setAuthError('GitHub sign-in was cancelled.');
          }
        }
      })
      .catch((reason: unknown) => {
        if (active) setAuthError(errorMessage(reason));
      })
      .finally(() => {
        if (active) setAuthLoading(false);
      });
    const handleUnauthorized = () => {
      setAccount(undefined);
      setAuthError('Your GitHub session ended. Sign in again to continue.');
    };
    window.addEventListener('reviewpilot:unauthorized', handleUnauthorized);
    return () => {
      active = false;
      window.removeEventListener('reviewpilot:unauthorized', handleUnauthorized);
    };
  }, [searchParams]);

  const signOut = async () => {
    setLogoutError('');
    try {
      await api.logout();
      setAccount(undefined);
    } catch (reason) {
      setLogoutError(errorMessage(reason));
    }
  };

  if (authLoading) {
    return <div className="auth-loading"><LoaderCircle className="spin" size={22} /> Checking your GitHub session…</div>;
  }
  if (!account) {
    return <SignInPage error={authError} />;
  }

  return (
    <Routes>
      <Route element={<Layout user={account} onLogout={() => void signOut()} logoutError={logoutError} />}>
        <Route index element={<DashboardPage />} />
        <Route path="reviews" element={<ReviewsPage />} />
        <Route path="reviews/:reviewId" element={<ReviewDetailPage />} />
        <Route path="*" element={<NotFoundPage />} />
      </Route>
    </Routes>
  );
}
export default App;

function SignInPage({ error }: { error: string }) {
  return (
    <main className="auth-page">
      <section className="auth-card">
        <Link className="brand auth-brand" to="/" aria-label="ReviewPilot home">
          <span className="brand-mark"><ShieldCheck size={19} strokeWidth={2.2} /></span>
          <span>review<span className="brand-accent">pilot</span></span>
        </Link>
        <div className="auth-illustration"><ShieldCheck size={30} /></div>
        <div className="eyebrow">YOUR GITHUB WORKSPACE</div>
        <h1>Review PRs with confidence</h1>
        <p>Sign in with GitHub to see reviews for repositories you can access.</p>
        {error && <div className="auth-error" role="alert">{error}</div>}
        <a className="github-signin" href={api.githubLoginUrl()}>
          <Github size={18} /> Continue with GitHub
        </a>
        <div className="auth-footnote"><span className="online-dot" /> Your repositories stay scoped to your account</div>
      </section>
    </main>
  );
}

function Layout({
  user,
  onLogout,
  logoutError
}: {
  user: NonNullable<GithubSessionResponse['user']>;
  onLogout: () => void;
  logoutError: string;
}) {
  return (
    <div className="app-shell">
      <aside className="sidebar">
        <Link className="brand" to="/" aria-label="ReviewPilot home">
          <span className="brand-mark"><ShieldCheck size={19} strokeWidth={2.2} /></span>
          <span>review<span className="brand-accent">pilot</span></span>
        </Link>
        <div className="workspace-label">WORKSPACE</div>
        <nav className="side-nav">
          <NavLink to="/" end className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}>
            <Activity size={17} /> Overview
          </NavLink>
          <NavLink to="/reviews" className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}>
            <GitPullRequest size={17} /> Reviews
          </NavLink>
        </nav>
        <div className="sidebar-bottom">
          <div className="agent-card">
            <div className="agent-icon"><Bot size={17} /></div>
            <div><strong>Review agents</strong><span>4 focused reviewers</span></div>
            <span className="online-dot" />
          </div>
          <div className="sidebar-user">
            {user.avatarUrl
              ? <img className="avatar" src={user.avatarUrl} alt="" />
              : <div className="avatar">{user.login.slice(0, 2).toUpperCase()}</div>}
            <div className="sidebar-user-copy"><strong>{user.login}</strong><span>GitHub account</span></div>
            <button className="logout-button" onClick={onLogout} aria-label="Sign out of GitHub" title="Sign out">
              <LogOut size={15} />
            </button>
          </div>
          {logoutError && <div className="logout-error" role="alert">{logoutError}</div>}
        </div>
      </aside>
      <main className="main-area">
        <header className="topbar">
          <div className="breadcrumb"><span>Workspace</span><ChevronRight size={14} /><strong>Review dashboard</strong></div>
          <div className="topbar-right">
            <span className="api-indicator"><span className="online-dot" /> Connected to API</span>
            <button className="icon-button notification-button" aria-label="Notifications"><Bell size={17} /><i /></button>
            {user.avatarUrl
              ? <img className="avatar avatar-small" src={user.avatarUrl} alt="" />
              : <div className="avatar avatar-small">{user.login.slice(0, 2).toUpperCase()}</div>}
          </div>
        </header>
        <div className="page-content"><Outlet /></div>
      </main>
    </div>
  );
}

function DashboardPage() {
  const [data, setData] = useState<DashboardData | null>(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      setData(await api.dashboard());
    } catch (reason) {
      setError(errorMessage(reason));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { void load(); }, [load]);

  const today = new Intl.DateTimeFormat(undefined, { weekday: 'long', month: 'long', day: 'numeric' }).format(new Date());
  const pending = data ? getStatusTotal(data, 'PROCESSING') : 0;
  const metricCards = [
    { title: 'Reviews this week', value: data ? formatNumber(data.stats.reviewsThisWeek) : '—', icon: GitPullRequest, tone: 'violet', note: 'Last 7 days' },
    { title: 'Findings surfaced', value: data ? formatNumber(data.stats.findings) : '—', icon: ShieldCheck, tone: 'amber', note: 'Across all reviews' },
    { title: 'Tokens processed', value: data ? formatCompact(data.stats.tokensUsed) : '—', icon: Zap, tone: 'blue', note: 'Gemini usage' },
    { title: 'Estimated spend', value: data ? `$${data.stats.estimatedCostUsd.toFixed(2)}` : '—', icon: CircleDollarSign, tone: 'green', note: 'All-time estimate' }
  ];

  return (
    <>
      <PageTitle
        eyebrow={today}
        title="Your review workspace"
        subtitle="A clear view of every pull request your agents have reviewed."
        action={<button className="button button-secondary" onClick={() => void load()} disabled={loading}><RefreshCw size={15} className={loading ? 'spin' : ''} /> Refresh</button>}
      />
      {error && <ErrorBanner error={error} onRetry={() => void load()} />}
      <section className="metric-grid" aria-label="Review metrics">
        {metricCards.map((card) => {
          const Icon = card.icon;
          return (
            <article className="metric-card" key={card.title}>
              <div className={`metric-icon ${card.tone}`}><Icon size={18} /></div>
              <div className="metric-title">{card.title}</div>
              <div className="metric-value">{loading ? <span className="skeleton-value" /> : card.value}</div>
              <div className="metric-note">{card.note}</div>
            </article>
          );
        })}
      </section>

      <section className="dashboard-grid">
        <div className="panel recent-panel">
          <div className="panel-header">
            <div><h2>Recent reviews</h2><p>Your latest pull request activity</p></div>
            <Link className="text-link" to="/reviews">View all <ArrowRight size={15} /></Link>
          </div>
          {loading && !data ? <LoadingList /> : data?.recentReviews.length ? (
            <div className="review-list">
              {data.recentReviews.map((review) => <ReviewRow key={review.id} review={review} />)}
            </div>
          ) : !error ? <EmptyState title="Nothing reviewed yet" message="When a pull request is reviewed, it’ll show up here." /> : null}
          <div className="panel-footer">
            <span className="live-dot" /> Updated just now
            {pending > 0 && <span className="pending-count">{pending} in progress</span>}
          </div>
        </div>

        <div className="right-column">
          <div className="panel severity-panel">
            <div className="panel-header compact">
              <div><h2>Finding breakdown</h2><p>By severity · all time</p></div>
              <div className="panel-icon"><ShieldCheck size={17} /></div>
            </div>
            {loading && !data ? <LoadingBars /> : (
              <SeverityBreakdown items={data?.findingsBySeverity ?? []} />
            )}
          </div>
          <div className="pipeline-card">
            <div className="pipeline-heading">
              <div className="pipeline-icon"><Sparkles size={16} /></div>
              <div><strong>Review pipeline</strong><span>Four specialist agents</span></div>
              <ChevronDown size={16} />
            </div>
            <div className="pipeline-agents">
              <AgentPill label="Security" color="purple" />
              <AgentPill label="Logic" color="blue" />
              <AgentPill label="Style" color="orange" />
              <AgentPill label="Tests" color="green" />
            </div>
            <div className="pipeline-foot"><span><span className="online-dot" /> Ready for new PRs</span><span>Gemini</span></div>
          </div>
          <div className="tip-card">
            <div className="tip-light"><Sparkles size={15} /></div>
            <p><strong>Make reviews yours</strong><br />Tune confidence and comment limits in <code>.reviewpilot.yml</code>.</p>
            <Code2 size={17} className="tip-code" />
          </div>
        </div>
      </section>
    </>
  );
}

function ReviewsPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [search, setSearch] = useState(searchParams.get('search') ?? '');
  const [status, setStatus] = useState(searchParams.get('status') ?? '');
  const [page, setPage] = useState(Number(searchParams.get('page') ?? '1'));
  const [result, setResult] = useState<ReviewListData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setSearchParams({
        ...(search ? { search } : {}),
        ...(status ? { status } : {}),
        ...(page > 1 ? { page: String(page) } : {})
      }, { replace: true });
    }, 250);
    return () => window.clearTimeout(timer);
  }, [page, search, setSearchParams, status]);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError('');
    api.reviews({ search, status, page })
      .then((response) => { if (active) setResult(response); })
      .catch((reason: unknown) => { if (active) setError(errorMessage(reason)); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [page, reloadKey, search, status]);

  const pageCount = result ? Math.max(1, Math.ceil(result.total / result.pageSize)) : 1;
  const updateStatus = (value: string) => { setStatus(value); setPage(1); };
  const updateSearch = (value: string) => { setSearch(value); setPage(1); };

  return (
    <>
      <PageTitle eyebrow="REVIEW ACTIVITY" title="Pull request reviews" subtitle="Browse, search, and inspect reviews from your GitHub repositories." />
      <div className="panel reviews-panel">
        <div className="review-toolbar">
          <label className="search-field">
            <Search size={16} />
            <input aria-label="Search reviews" placeholder="Search repositories or summaries..." value={search} onChange={(event) => updateSearch(event.target.value)} />
            {search && <button className="clear-search" onClick={() => updateSearch('')} aria-label="Clear search">×</button>}
          </label>
          <label className="select-field">
            <span className="sr-only">Filter by status</span>
            <select value={status} onChange={(event) => updateStatus(event.target.value)}>
              <option value="">All statuses</option>
              <option value="COMPLETED">Completed</option>
              <option value="PROCESSING">In progress</option>
              <option value="FAILED">Failed</option>
            </select>
            <ChevronDown size={15} />
          </label>
        </div>
        <div className="table-heading">
          <span>Pull request</span><span>Review summary</span><span>Findings</span><span>Status</span><span>Received</span><span />
        </div>
        {error && <ErrorBanner error={error} onRetry={() => setReloadKey((current) => current + 1)} />}
        {loading ? <LoadingList count={5} /> : result?.items.length ? (
          <div className="review-list">
            {result.items.map((review) => <ReviewRow key={review.id} review={review} />)}
          </div>
        ) : !error ? (
          <EmptyState
            title={search || status ? 'No matching reviews' : 'No reviews to show'}
            message={search || status ? 'Try another search or clear the current filters.' : 'Reviews will appear here as soon as the GitHub App processes a pull request.'}
            action={(search || status) ? <button className="button button-secondary button-small" onClick={() => { updateSearch(''); updateStatus(''); }}>Clear filters</button> : undefined}
          />
        ) : null}
        <div className="list-pagination">
          <span>{result ? `${result.total === 0 ? 0 : (page - 1) * result.pageSize + 1}–${Math.min(page * result.pageSize, result.total)} of ${result.total} reviews` : ' '}</span>
          <div className="pagination-actions">
            <button className="button button-secondary button-small" disabled={page <= 1 || loading} onClick={() => setPage((current) => Math.max(1, current - 1))}><ArrowLeft size={14} /> Previous</button>
            <button className="button button-secondary button-small" disabled={page >= pageCount || loading} onClick={() => setPage((current) => Math.min(pageCount, current + 1))}>Next <ArrowRight size={14} /></button>
          </div>
        </div>
      </div>
    </>
  );
}

function ReviewDetailPage() {
  const { reviewId = '' } = useParams();
  const [review, setReview] = useState<ReviewDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [feedbackBusy, setFeedbackBusy] = useState('');
  const [feedbackError, setFeedbackError] = useState('');
  const navigate = useNavigate();

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      setReview(await api.review(reviewId));
    } catch (reason) {
      setError(errorMessage(reason));
    } finally {
      setLoading(false);
    }
  }, [reviewId]);
  useEffect(() => { void load(); }, [load]);

  const submitFeedback = async (findingId: string, helpful: boolean) => {
    setFeedbackBusy(findingId);
    setFeedbackError('');
    try {
      await api.feedback(reviewId, findingId, helpful);
      setReview((current) => current ? {
        ...current,
        feedback: [...current.feedback.filter((entry) => entry.findingId !== findingId), { findingId, helpful }]
      } : current);
    } catch (reason) {
      setFeedbackError(errorMessage(reason));
    } finally {
      setFeedbackBusy('');
    }
  };

  const issueUrl = review ? `https://github.com/${review.repository}/pull/${review.pullNumber}` : '#';
  const tokenTotal = review?.tokenUsage.reduce((total, entry) => total + entry.inputTokens + entry.outputTokens, 0) ?? 0;

  if (loading) return <><button className="back-link" onClick={() => navigate('/reviews')}><ArrowLeft size={15} /> All reviews</button><div className="detail-skeleton"><div /><div /><div /></div></>;
  if (error || !review) return <><button className="back-link" onClick={() => navigate('/reviews')}><ArrowLeft size={15} /> All reviews</button><ErrorBanner error={error || 'Review not found'} onRetry={() => void load()} /></>;

  return (
    <>
      <button className="back-link" onClick={() => navigate('/reviews')}><ArrowLeft size={15} /> All reviews</button>
      <div className="detail-heading">
        <div className="detail-title">
          <div className="eyebrow">PULL REQUEST REVIEW</div>
          <h1>{review.repository} <span className="title-number">#{review.pullNumber}</span></h1>
          <div className="detail-meta"><span className="repo-icon mini"><GitPullRequest size={14} /></span><span>{review.repository}</span><span className="meta-dot">·</span><span>Commit <code>{review.headSha.slice(0, 7)}</code></span><span className="meta-dot">·</span><span>{formatDate(review.createdAt)}</span></div>
        </div>
        <div className="detail-actions"><StatusBadge status={review.status} /><a className="button button-secondary" href={issueUrl} target="_blank" rel="noreferrer">Open on GitHub <ExternalLink size={14} /></a></div>
      </div>
      {review.error && <div className="error-banner detail-error"><CircleAlert size={17} /><span><strong>Review failed:</strong> {review.error}</span></div>}
      <div className="detail-stats">
        <MiniStat label="Findings" value={String(review.findings.length)} icon={<ShieldCheck size={16} />} />
        <MiniStat label="Tokens" value={formatCompact(tokenTotal)} icon={<Zap size={16} />} />
        <MiniStat label="Status" value={statusLabel(review.status)} icon={<Clock3 size={16} />} />
      </div>
      <section className="panel detail-summary">
        <div className="summary-icon"><Sparkles size={17} /></div>
        <div><div className="section-kicker">REVIEW SUMMARY</div><p>{summaryText(review.summary) || 'Your review is being processed.'}</p></div>
      </section>
      <div className="finding-section-heading">
        <div><h2>Review findings <span className="section-count">{review.findings.length}</span></h2><p>Inline issues identified by the review agents.</p></div>
        <div className="agent-chip"><Bot size={15} /> AI-assisted review</div>
      </div>
      {feedbackError && <ErrorBanner error={feedbackError} onRetry={() => setFeedbackError('')} />}
      {review.findings.length ? (
        <div className="finding-list">
          {review.findings.map((finding) => {
            const previousFeedback = review.feedback.find((entry) => entry.findingId === finding.id);
            return <FindingCard key={finding.id} finding={finding} previousFeedback={previousFeedback?.helpful} busy={feedbackBusy === finding.id} onFeedback={(helpful) => void submitFeedback(finding.id, helpful)} />;
          })}
        </div>
      ) : (
        <EmptyState title="No findings in this review" message={review.status === 'COMPLETED' ? 'The agents did not flag any actionable issues.' : 'Findings will appear here when the review is complete.'} />
      )}
    </>
  );
}

function FindingCard({
  finding,
  previousFeedback,
  busy,
  onFeedback
}: {
  finding: Finding;
  previousFeedback?: boolean;
  busy: boolean;
  onFeedback: (helpful: boolean) => void;
}) {
  return (
    <article className="finding-card">
      <div className="finding-topline">
        <div className={`severity-pill severity-${finding.severity}`}><span />{capitalize(finding.severity)}</div>
        <span className={`category-pill category-${finding.category}`}>{capitalize(finding.category)}</span>
        <span className="confidence">{Math.round(finding.confidence * 100)}% confidence</span>
        <span className="finding-location"><FileCode2 size={14} /> <code>{finding.filePath}:{finding.line}</code></span>
      </div>
      <h3>{finding.title}</h3>
      <p className="finding-body">{finding.body}</p>
      {finding.suggestion && <pre className="suggestion"><code>{finding.suggestion}</code></pre>}
      <div className="finding-footer">
        <span>Was this finding useful?</span>
        <div className="feedback-actions">
          <button className={`feedback-button ${previousFeedback === true ? 'selected' : ''}`} onClick={() => onFeedback(true)} disabled={busy || previousFeedback !== undefined} aria-label="Finding was helpful"><ThumbsUp size={14} /> Helpful</button>
          <button className={`feedback-button ${previousFeedback === false ? 'selected' : ''}`} onClick={() => onFeedback(false)} disabled={busy || previousFeedback !== undefined} aria-label="Finding was not helpful"><ThumbsDown size={14} /> Not helpful</button>
          {busy && <LoaderCircle size={14} className="spin feedback-spinner" />}
          {previousFeedback !== undefined && <span className="feedback-saved"><Check size={13} /> Feedback saved</span>}
        </div>
      </div>
    </article>
  );
}

function NotFoundPage() {
  return <EmptyState title="Page not found" message="This ReviewPilot page doesn’t exist." action={<Link className="button button-secondary button-small" to="/">Back to overview</Link>} />;
}

function PageTitle({ eyebrow, title, subtitle, action }: { eyebrow: string; title: string; subtitle: string; action?: ReactNode }) {
  return <div className="page-title-row"><div><div className="eyebrow">{eyebrow}</div><h1>{title}</h1><p className="page-subtitle">{subtitle}</p></div>{action}</div>;
}

function ReviewRow({ review }: { review: ReviewListItem }) {
  return (
    <Link className="review-row" to={`/reviews/${encodeURIComponent(review.id)}`}>
      <div className="repo-cell">
        <div className="repo-icon"><GitPullRequest size={17} /></div>
        <div className="repo-copy"><strong>{review.repository}</strong><span>#{review.pullNumber} <span className="dot-separator">·</span> {review.headSha.slice(0, 7)}</span></div>
      </div>
      <div className="review-row-summary">{summaryText(review.summary) || (review.status === 'PROCESSING' ? 'Review queued' : 'Review complete')}</div>
      <div className="review-row-findings"><span className="finding-count">{review._count.findings}</span> findings</div>
      <StatusBadge status={review.status} />
      <div className="review-date">{relativeDate(review.createdAt)}</div>
      <ChevronRight className="row-chevron" size={16} />
    </Link>
  );
}

function StatusBadge({ status }: { status: ReviewStatus }) {
  const labels: Record<ReviewStatus, string> = { COMPLETED: 'Completed', PROCESSING: 'In progress', FAILED: 'Failed' };
  const Icon = status === 'COMPLETED' ? CircleCheck : status === 'FAILED' ? CircleAlert : LoaderCircle;
  return <span className={`status-badge status-${status.toLowerCase()}`}><Icon size={13} />{labels[status]}</span>;
}

function SeverityBreakdown({ items }: { items: DashboardData['findingsBySeverity'] }) {
  const total = items.reduce((sum, item) => sum + item.count, 0);
  const severityOrder = ['critical', 'high', 'medium', 'low'];
  return (
    <div className="severity-content">
      <div className="severity-total"><strong>{formatNumber(total)}</strong><span>Total findings</span></div>
      <div className="severity-bars">
        {severityOrder.map((severity) => {
          const count = items.find((item) => item.severity.toLowerCase() === severity)?.count ?? 0;
          const width = total ? Math.max(count > 0 ? 5 : 0, (count / total) * 100) : 0;
          return (
            <div className="severity-row" key={severity}>
              <span className={`severity-label severity-text-${severity}`}>{capitalize(severity)}</span>
              <div className="severity-track"><div className={`severity-fill fill-${severity}`} style={{ width: `${width}%` }} /></div>
              <span className="severity-number">{count}</span>
            </div>
          );
        })}
      </div>
      {total === 0 && <span className="severity-empty-note">Findings appear as reviews complete.</span>}
    </div>
  );
}

function AgentPill({ label, color }: { label: string; color: string }) {
  return <span className={`agent-pill agent-${color}`}><span />{label}</span>;
}

function MiniStat({ label, value, icon }: { label: string; value: string; icon: ReactNode }) {
  return <div className="mini-stat"><span className="mini-stat-icon">{icon}</span><div><span>{label}</span><strong>{value}</strong></div></div>;
}

function ErrorBanner({ error, onRetry }: { error: string; onRetry: () => void }) {
  return <div className="error-banner"><CircleAlert size={17} /><span>{error}</span><button onClick={onRetry}>Retry</button></div>;
}

function EmptyState({ title, message, action }: { title: string; message: string; action?: ReactNode }) {
  return <div className="empty-state"><div className="empty-icon"><Search size={19} /></div><strong>{title}</strong><p>{message}</p>{action}</div>;
}

function LoadingList({ count = 4 }: { count?: number }) {
  return <div className="loading-list">{Array.from({ length: count }, (_, index) => <div className="skeleton-row" key={index} />)}</div>;
}

function LoadingBars() {
  return <div className="loading-bars"><span /><span /><span /><span /></div>;
}

function errorMessage(reason: unknown): string {
  return reason instanceof Error ? reason.message : 'An unexpected error occurred.';
}

function summaryText(summary: string | null): string {
  if (!summary) return '';
  return summary
    .replace(/^## ReviewPilot review\s*/i, '')
    .replace(/^\[[^\]]+\]\([^)]+\)\s*/m, '')
    .replace(/<!--.*?-->/g, '')
    .replace(/\n+/g, ' ')
    .trim();
}

function statusLabel(status: ReviewStatus): string {
  return status === 'COMPLETED' ? 'Complete' : status === 'FAILED' ? 'Failed' : 'Running';
}

function relativeDate(value: string): string {
  const minutes = Math.max(0, Math.floor((Date.now() - new Date(value).getTime()) / 60000));
  if (minutes < 1) return 'just now';
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  if (days < 7) return `${days}d ago`;
  return new Date(value).toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
}

function formatDate(value: string): string {
  return new Date(value).toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' });
}

function formatNumber(value: number): string {
  return new Intl.NumberFormat().format(value);
}

function formatCompact(value: number): string {
  return Intl.NumberFormat(undefined, { notation: 'compact', maximumFractionDigits: 1 }).format(value);
}

function capitalize(value: string): string {
  return value.charAt(0).toUpperCase() + value.slice(1);
}

