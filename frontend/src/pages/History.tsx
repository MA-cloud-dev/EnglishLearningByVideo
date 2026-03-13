import { useCallback, useEffect, useState } from 'react';
import { message } from 'antd';
import {
    deleteHistoryPlan,
    getHistoryPlanDetail,
    getHistoryPlans,
    type DailyTask,
    type HistoryPlanDetail,
    type HistoryPlanSummary,
} from '../api';

const DAY_LABELS: Record<string, string> = {
    PREVIEW: '准备日',
    DEEP_STUDY: '精研日',
    REVIEW: '复盘日',
};

function formatDuration(seconds: number) {
    const m = Math.floor(seconds / 60);
    const s = seconds % 60;
    return `${m}:${s.toString().padStart(2, '0')}`;
}

function formatDate(dateStr?: string | null) {
    if (!dateStr) {
        return '--';
    }

    const date = new Date(dateStr);
    return `${date.getMonth() + 1}/${date.getDate()}`;
}

function formatDateTime(dateStr?: string | null) {
    if (!dateStr) {
        return '--';
    }

    const date = new Date(dateStr);
    return `${date.getFullYear()}.${(date.getMonth() + 1).toString().padStart(2, '0')}.${date.getDate()
        .toString()
        .padStart(2, '0')}`;
}

function getStatusLabel(status: HistoryPlanSummary['status']) {
    return status === 'COMPLETED' ? 'Completed' : 'Cancelled';
}

function getStatusClass(status: HistoryPlanSummary['status']) {
    return status === 'COMPLETED' ? 'completed' : 'cancelled';
}

export default function History() {
    const [loading, setLoading] = useState(true);
    const [detailLoading, setDetailLoading] = useState(false);
    const [plans, setPlans] = useState<HistoryPlanSummary[]>([]);
    const [selectedId, setSelectedId] = useState<number | null>(null);
    const [selectedDetail, setSelectedDetail] = useState<HistoryPlanDetail | null>(null);
    const [deleting, setDeleting] = useState(false);
    const [confirmDelete, setConfirmDelete] = useState(false);

    const fetchDetail = useCallback(async (planId: number) => {
        setDetailLoading(true);
        try {
            const { data } = await getHistoryPlanDetail(planId);
            setSelectedDetail(data);
            setSelectedId(planId);
        } catch (error: unknown) {
            const axiosErr = error as { response?: { data?: { error?: string } } };
            message.error(axiosErr.response?.data?.error || '加载历史详情失败');
        } finally {
            setDetailLoading(false);
        }
    }, []);

    const fetchHistory = useCallback(async () => {
        setLoading(true);
        try {
            const { data } = await getHistoryPlans();
            setPlans(data);

            if (data.length === 0) {
                setSelectedId(null);
                setSelectedDetail(null);
                return;
            }

            const nextSelectedId = selectedId && data.some((plan) => plan.id === selectedId)
                ? selectedId
                : data[0].id;
            await fetchDetail(nextSelectedId);
        } catch (error: unknown) {
            setPlans([]);
            setSelectedId(null);
            setSelectedDetail(null);
            const axiosErr = error as { response?: { data?: { error?: string } } };
            message.error(axiosErr.response?.data?.error || '加载历史记录失败');
        } finally {
            setLoading(false);
        }
    }, [fetchDetail]);

    useEffect(() => {
        void fetchHistory();
    }, [fetchHistory]);

    const handleDelete = async () => {
        if (!selectedDetail) {
            return;
        }

        if (!confirmDelete) {
            setConfirmDelete(true);
            setTimeout(() => setConfirmDelete(false), 3000);
            return;
        }

        setDeleting(true);
        setConfirmDelete(false);

        try {
            await deleteHistoryPlan(selectedDetail.plan.id);
            message.success('历史记录已删除');
            await fetchHistory();
        } catch (error: unknown) {
            const axiosErr = error as { response?: { data?: { error?: string } } };
            message.error(axiosErr.response?.data?.error || '删除历史记录失败');
        } finally {
            setDeleting(false);
        }
    };

    const completedCount = plans.filter((plan) => plan.status === 'COMPLETED').length;
    const cancelledCount = plans.filter((plan) => plan.status === 'CANCELLED').length;
    const totalLearnedDays = plans.reduce((sum, plan) => sum + plan.completedDays, 0);

    return (
        <section className="hero-section">
            <div className="grid-container align-top">
                <div className="col-4 section-label">
                    <h2
                        style={{
                            fontSize: 'clamp(3rem, 5vw, 5rem)',
                            fontWeight: 900,
                            color: 'var(--color-accent)',
                            marginBottom: 'var(--space-sm)',
                            lineHeight: 0.9,
                        }}
                    >
                        02. <br />HISTORY<br />ARCHIVE
                    </h2>
                    <p
                        style={{
                            fontSize: '1.1rem',
                            fontWeight: 500,
                            paddingRight: 'var(--space-sm)',
                            marginBottom: 'var(--space-lg)',
                        }}
                    >
                        Review finished and cancelled learning plans. Track studied days, revisit each video, and inspect
                        the full 7-day task timeline.
                    </p>

                    <div className="history-stat-grid border-top">
                        <div className="history-stat-card">
                            <span className="history-stat-label">ARCHIVED PLANS</span>
                            <strong className="history-stat-value">{plans.length}</strong>
                        </div>
                        <div className="history-stat-card">
                            <span className="history-stat-label">COMPLETED</span>
                            <strong className="history-stat-value">{completedCount}</strong>
                        </div>
                        <div className="history-stat-card">
                            <span className="history-stat-label">CANCELLED</span>
                            <strong className="history-stat-value">{cancelledCount}</strong>
                        </div>
                        <div className="history-stat-card">
                            <span className="history-stat-label">LEARNED DAYS</span>
                            <strong className="history-stat-value">{totalLearnedDays}</strong>
                        </div>
                    </div>
                </div>

                <div className="col-8">
                    {loading ? (
                        <div className="loading-spinner">LOADING ARCHIVE...</div>
                    ) : plans.length === 0 ? (
                        <div className="empty-state">
                            <p className="empty-state-title">No history yet</p>
                            <p className="empty-state-desc">
                                Completed and cancelled plans will be archived here automatically.
                            </p>
                        </div>
                    ) : (
                        <div className="history-layout">
                            <div className="history-list">
                                {plans.map((plan) => (
                                    <button
                                        key={plan.id}
                                        type="button"
                                        className={`history-item ${selectedId === plan.id ? 'selected' : ''}`}
                                        onClick={() => void fetchDetail(plan.id)}
                                    >
                                        <div className="plan-card">
                                            <div className="plan-card-header">
                                                <span className="plan-card-title">History Record</span>
                                                <span className={`plan-card-status ${getStatusClass(plan.status)}`}>
                                                    {getStatusLabel(plan.status)}
                                                </span>
                                            </div>

                                            <h3 className="plan-video-title">{plan.videoTitle}</h3>

                                            <div className="history-meta-block">
                                                <span>DURATION: {formatDuration(plan.durationSeconds)}</span>
                                                <span>PROGRESS: {plan.completedDays} / {plan.totalDays}</span>
                                            </div>
                                            <div className="history-meta-block">
                                                <span>PERIOD: {formatDate(plan.startDate)} — {formatDate(plan.endDate)}</span>
                                                <span>ARCHIVED: {formatDateTime(plan.createdAt)}</span>
                                            </div>
                                        </div>
                                    </button>
                                ))}
                            </div>

                            <div className="history-detail">
                                {detailLoading || !selectedDetail ? (
                                    <div className="loading-spinner">LOADING DETAIL...</div>
                                ) : (
                                    <>
                                        <div className="history-detail-header">
                                            <div>
                                                <p className="plan-card-title">Selected Record</p>
                                                <h3 className="history-detail-title">{selectedDetail.plan.videoTitle}</h3>
                                            </div>
                                            <div className="history-detail-actions">
                                                <span
                                                    className={`plan-card-status ${getStatusClass(selectedDetail.plan.status)}`}
                                                >
                                                    {getStatusLabel(selectedDetail.plan.status)}
                                                </span>
                                                <button
                                                    type="button"
                                                    className="btn-outline history-delete-btn"
                                                    onClick={() => void handleDelete()}
                                                    disabled={deleting}
                                                >
                                                    {deleting
                                                        ? 'DELETING...'
                                                        : confirmDelete
                                                            ? 'CONFIRM DELETE?'
                                                            : 'DELETE RECORD'}
                                                </button>
                                            </div>
                                        </div>

                                        <div className="history-detail-grid">
                                            <DetailMeta label="Video URL" value={selectedDetail.plan.videoUrl} mono />
                                            <DetailMeta
                                                label="Study Window"
                                                value={`${formatDate(selectedDetail.plan.startDate)} — ${formatDate(
                                                    selectedDetail.plan.endDate
                                                )}`}
                                            />
                                            <DetailMeta
                                                label="Learning Days"
                                                value={`${selectedDetail.plan.completedDays} / ${selectedDetail.plan.totalDays}`}
                                            />
                                            <DetailMeta
                                                label="Duration"
                                                value={formatDuration(selectedDetail.plan.durationSeconds)}
                                            />
                                        </div>

                                        <div className="plan-task-list">
                                            {selectedDetail.tasks.map((task) => (
                                                <HistoryTaskRow key={task.dayNumber} task={task} />
                                            ))}
                                        </div>
                                    </>
                                )}
                            </div>
                        </div>
                    )}
                </div>
            </div>
        </section>
    );
}

function DetailMeta({
    label,
    value,
    mono = false,
}: {
    label: string;
    value: string;
    mono?: boolean;
}) {
    return (
        <div className="history-detail-meta">
            <span className="history-detail-label">{label}</span>
            <span className={`history-detail-value${mono ? ' mono' : ''}`}>{value}</span>
        </div>
    );
}

function HistoryTaskRow({ task }: { task: DailyTask }) {
    const statusText = task.completed
        ? `DONE · ${formatDate(task.completedAt)}`
        : `NOT DONE · ${formatDate(task.scheduledDate)}`;

    return (
        <div className={`plan-task-item ${task.completed ? 'completed' : 'pending'}`}>
            <span className="task-day">DAY {task.dayNumber.toString().padStart(2, '0')}</span>
            <span className="task-label">{DAY_LABELS[task.taskType]}</span>
            <span className="task-status">{statusText}</span>
        </div>
    );
}
