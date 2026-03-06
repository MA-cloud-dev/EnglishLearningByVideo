import { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { message } from 'antd';
import {
    createPlan,
    cancelPlan,
    getActivePlan,
    getCalendarData,
    type PlanDetail,
    type CalendarDay,
    type DailyTask,
} from '../api';

/* ─── 常量 ──────────────────────────────── */

const DAY_LABELS: Record<string, string> = {
    PREVIEW: '准备日',
    DEEP_STUDY: '精研日',
    REVIEW: '复盘日',
};

const WEEKDAYS = ['Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa', 'Su'];

function formatDuration(seconds: number) {
    const m = Math.floor(seconds / 60);
    const s = seconds % 60;
    return `${m}:${s.toString().padStart(2, '0')}`;
}

function formatDate(dateStr: string) {
    const d = new Date(dateStr);
    return `${d.getMonth() + 1}/${d.getDate()}`;
}

function getTodayStr() {
    const d = new Date();
    const y = d.getFullYear();
    const m = (d.getMonth() + 1).toString().padStart(2, '0');
    const day = d.getDate().toString().padStart(2, '0');
    return `${y}-${m}-${day}`;
}

function getCurrentYearMonth() {
    const d = new Date();
    return `${d.getFullYear()}-${(d.getMonth() + 1).toString().padStart(2, '0')}`;
}

/* ─── 主组件 ──────────────────────────────── */

export default function PlanCreate() {
    const navigate = useNavigate();
    const [loading, setLoading] = useState(true);
    const [activePlan, setActivePlan] = useState<PlanDetail | null>(null);
    const [calendarDays, setCalendarDays] = useState<CalendarDay[]>([]);
    const [currentMonth, setCurrentMonth] = useState(getCurrentYearMonth());
    const [showModal, setShowModal] = useState(false);
    const [cancelling, setCancelling] = useState(false);
    const [confirmCancel, setConfirmCancel] = useState(false);

    const fetchData = useCallback(async () => {
        setLoading(true);
        try {
            // 获取活跃计划
            const planRes = await getActivePlan();
            const data = planRes.data;
            if ('plan' in data && data.plan === 'none') {
                setActivePlan(null);
            } else {
                setActivePlan(data as PlanDetail);
            }

            // 获取日历数据
            const calRes = await getCalendarData(currentMonth);
            setCalendarDays(calRes.data.days);
        } catch {
            // 静默失败，显示空状态
            setActivePlan(null);
            setCalendarDays([]);
        } finally {
            setLoading(false);
        }
    }, [currentMonth]);

    useEffect(() => {
        fetchData();
    }, [fetchData]);

    const handleMonthChange = (delta: number) => {
        const [y, m] = currentMonth.split('-').map(Number);
        const d = new Date(y, m - 1 + delta, 1);
        const newMonth = `${d.getFullYear()}-${(d.getMonth() + 1).toString().padStart(2, '0')}`;
        setCurrentMonth(newMonth);
    };

    const handlePlanCreated = () => {
        setShowModal(false);
        fetchData();
    };

    const handleCancelPlan = async () => {
        if (!activePlan) return;
        // 第一次点击：进入确认状态
        if (!confirmCancel) {
            setConfirmCancel(true);
            // 3秒后自动恢复
            setTimeout(() => setConfirmCancel(false), 3000);
            return;
        }
        // 第二次点击：执行取消
        setCancelling(true);
        setConfirmCancel(false);
        try {
            await cancelPlan(activePlan.plan.id);
            message.success('计划已取消');
            fetchData();
        } catch {
            message.error('取消失败');
        } finally {
            setCancelling(false);
        }
    };

    // 判断今天的任务
    const todayTask = activePlan?.tasks.find((t) => t.scheduledDate === getTodayStr());
    const canStudyToday = activePlan && todayTask && !todayTask.completed;

    // 找到下一个可以学习的任务（补学或当天）
    const nextStudyTask = activePlan?.tasks.find((t) => !t.completed);

    return (
        <section className="hero-section">
            <div className="grid-container align-top">
                {/* 左侧 */}
                <div className="col-4 section-label">
                    <h2 style={{
                        fontSize: 'clamp(3rem, 5vw, 5rem)',
                        fontWeight: 900,
                        color: 'var(--color-accent)',
                        marginBottom: 'var(--space-sm)',
                        lineHeight: 0.9,
                    }}>
                        01. <br />WEEKLY<br />PLAN
                    </h2>
                    <p style={{
                        fontSize: '1.1rem',
                        fontWeight: 500,
                        paddingRight: 'var(--space-sm)',
                        marginBottom: 'var(--space-lg)',
                    }}>
                        Manage your weekly English learning plan. Pick a video, set a start date, and follow the 7-day study flow.
                    </p>

                    <div className="border-top" style={{ paddingTop: 'var(--space-md)' }}>
                        <button
                            className="btn-primary"
                            style={{ width: '100%', textAlign: 'center' }}
                            onClick={() => {
                                if (activePlan) {
                                    message.warning('当前已有进行中的计划');
                                    return;
                                }
                                setShowModal(true);
                            }}
                        >
                            + NEW PLAN
                        </button>
                    </div>
                </div>

                {/* 右侧 */}
                <div className="col-8">
                    {/* 日历 */}
                    <Calendar
                        currentMonth={currentMonth}
                        days={calendarDays}
                        onPrev={() => handleMonthChange(-1)}
                        onNext={() => handleMonthChange(1)}
                    />

                    {/* 计划详情 */}
                    <div style={{ marginTop: 'var(--space-md)' }}>
                        {loading ? (
                            <div className="loading-spinner">LOADING...</div>
                        ) : activePlan ? (
                            <PlanCard
                                plan={activePlan}
                                canStudyToday={!!canStudyToday}
                                nextTask={nextStudyTask || null}
                                onStartStudy={() => navigate(`/plan/study/${activePlan.plan.id}`)}
                                onCancel={handleCancelPlan}
                                cancelling={cancelling}
                                confirmCancel={confirmCancel}
                            />
                        ) : (
                            <div className="empty-state">
                                <p className="empty-state-title">No active plan</p>
                                <p className="empty-state-desc">
                                    Create a new weekly plan to start your English learning journey.
                                </p>
                            </div>
                        )}
                    </div>
                </div>
            </div>

            {/* 创建计划弹窗 */}
            {showModal && (
                <CreatePlanModal
                    onClose={() => setShowModal(false)}
                    onCreated={handlePlanCreated}
                />
            )}
        </section>
    );
}

/* ─── 日历组件 ──────────────────────────────── */

function Calendar({
    currentMonth,
    days,
    onPrev,
    onNext,
}: {
    currentMonth: string;
    days: CalendarDay[];
    onPrev: () => void;
    onNext: () => void;
}) {
    const [y, m] = currentMonth.split('-').map(Number);
    const monthName = new Date(y, m - 1, 1).toLocaleDateString('en-US', { month: 'long' });
    const todayStr = getTodayStr();

    // 计算该月第一天是星期几 (0=Mon, 6=Sun for our grid)
    const firstDayOfMonth = new Date(y, m - 1, 1);
    let startDow = firstDayOfMonth.getDay() - 1; // JS: 0=Sun → we want 0=Mon
    if (startDow < 0) startDow = 6;

    const daysInMonth = new Date(y, m, 0).getDate();

    // 构建日历索引
    const dayMap: Record<number, CalendarDay> = {};
    for (const d of days) {
        const dayNum = parseInt(d.date.split('-')[2], 10);
        dayMap[dayNum] = d;
    }

    return (
        <div className="calendar">
            <div className="calendar-header">
                <span className="calendar-title">{y} · {monthName}</span>
                <div className="calendar-nav">
                    <button className="calendar-nav-btn" onClick={onPrev}>←</button>
                    <button className="calendar-nav-btn" onClick={onNext}>→</button>
                </div>
            </div>

            <div className="calendar-grid">
                {WEEKDAYS.map((wd) => (
                    <div key={wd} className="calendar-weekday">{wd}</div>
                ))}

                {/* 空白填充 */}
                {Array.from({ length: startDow }, (_, i) => (
                    <div key={`empty-${i}`} className="calendar-day empty" />
                ))}

                {/* 日期 */}
                {Array.from({ length: daysInMonth }, (_, i) => {
                    const dayNum = i + 1;
                    const dayData = dayMap[dayNum];
                    const dateStr = `${currentMonth}-${dayNum.toString().padStart(2, '0')}`;
                    const isToday = dateStr === todayStr;
                    const status = dayData?.status || 'none';

                    return (
                        <div
                            key={dayNum}
                            className={`calendar-day status-${status}${isToday ? ' today' : ''}`}
                        >
                            {dayNum}
                        </div>
                    );
                })}
            </div>

            <div className="calendar-legend">
                <div className="calendar-legend-item">
                    <span className="legend-box completed" />
                    <span>Completed</span>
                </div>
                <div className="calendar-legend-item">
                    <span className="legend-box pending" />
                    <span>Pending</span>
                </div>
                <div className="calendar-legend-item">
                    <span className="legend-box missed" />
                    <span>Missed</span>
                </div>
            </div>
        </div>
    );
}

/* ─── 计划卡片组件 ──────────────────────────── */

function PlanCard({
    plan,
    canStudyToday,
    nextTask,
    onStartStudy,
    onCancel,
    cancelling,
    confirmCancel,
}: {
    plan: PlanDetail;
    canStudyToday: boolean;
    nextTask: DailyTask | null;
    onStartStudy: () => void;
    onCancel: () => void;
    cancelling: boolean;
    confirmCancel: boolean;
}) {
    const { plan: p, tasks } = plan;
    const completedCount = tasks.filter((t) => t.completed).length;
    const todayStr = getTodayStr();

    return (
        <div className="plan-card">
            <div className="plan-card-header">
                <span className="plan-card-title">Active Plan</span>
                <span className="plan-card-status active">In Progress</span>
            </div>

            <h3 className="plan-video-title">{p.videoTitle}</h3>

            <div className="plan-meta">
                <span>DURATION: {formatDuration(p.durationSeconds)}</span>
                <span>PERIOD: {formatDate(p.startDate)} — {formatDate(p.endDate)}</span>
                <span>PROGRESS: {completedCount} / 7</span>
            </div>

            <div className="plan-task-list">
                {tasks.map((task) => {
                    const isToday = task.scheduledDate === todayStr;
                    let statusClass = 'pending';
                    let statusText = 'PENDING';

                    if (task.completed) {
                        statusClass = 'completed';
                        statusText = 'COMPLETED';
                    } else if (isToday) {
                        statusClass = 'current';
                        statusText = '● TODAY';
                    } else if (task.scheduledDate < todayStr) {
                        statusClass = 'pending';
                        statusText = 'MISSED';
                    }

                    return (
                        <div key={task.dayNumber} className={`plan-task-item ${statusClass}`}>
                            <span className="task-day">DAY {task.dayNumber.toString().padStart(2, '0')}</span>
                            <span className="task-label">{DAY_LABELS[task.taskType]}</span>
                            <span className="task-status">{statusText}</span>
                        </div>
                    );
                })}
            </div>

            {nextTask && (
                <div style={{ marginTop: 'var(--space-sm)' }}>
                    <button
                        className={canStudyToday ? 'btn-accent' : 'btn-primary'}
                        style={{ width: '100%', textAlign: 'center', padding: '1rem' }}
                        onClick={onStartStudy}
                    >
                        {canStudyToday ? "START TODAY'S STUDY →" : 'GO TO STUDY ROOM →'}
                    </button>
                </div>
            )}

            <div style={{ marginTop: 'var(--space-sm)', textAlign: 'right' }}>
                <button
                    className="btn-outline"
                    style={{
                        fontSize: '0.8rem',
                        padding: '0.5rem 1rem',
                        ...(confirmCancel ? { color: 'var(--color-accent)', borderColor: 'var(--color-accent)' } : {}),
                    }}
                    onClick={onCancel}
                    disabled={cancelling}
                >
                    {cancelling ? 'CANCELLING...' : confirmCancel ? '✖ CONFIRM CANCEL?' : 'CANCEL PLAN'}
                </button>
            </div>
        </div>
    );
}

/* ─── 创建计划弹窗 ──────────────────────────── */

function CreatePlanModal({
    onClose,
    onCreated,
}: {
    onClose: () => void;
    onCreated: () => void;
}) {
    const [youtubeUrl, setYoutubeUrl] = useState('');
    const [startDate, setStartDate] = useState(getTodayStr());
    const [creating, setCreating] = useState(false);

    const handleCreate = async () => {
        if (!youtubeUrl.trim()) {
            message.error('Please enter a YouTube URL');
            return;
        }
        if (!startDate) {
            message.error('Please select a start date');
            return;
        }

        setCreating(true);
        try {
            await createPlan({ youtubeUrl: youtubeUrl.trim(), startDate });
            message.success('学习计划创建成功！');
            onCreated();
        } catch (err: unknown) {
            // 显示后端返回的错误信息
            const axiosErr = err as { response?: { data?: { error?: string } } };
            const errorMsg = axiosErr.response?.data?.error || '创建失败，请检查 URL 或稍后重试';
            message.error(errorMsg);
        } finally {
            setCreating(false);
        }
    };

    return (
        <div className="modal-overlay" onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}>
            <div className="modal-content">
                <h3 className="modal-title">New Weekly Plan</h3>

                <div className="form-group">
                    <label className="form-label">YouTube Video URL</label>
                    <input
                        className="form-input"
                        type="text"
                        placeholder="https://youtu.be/..."
                        value={youtubeUrl}
                        onChange={(e) => setYoutubeUrl(e.target.value)}
                        disabled={creating}
                    />
                    <p className="form-hint">Video must be 10 – 15 minutes in length</p>
                </div>

                <div className="form-group">
                    <label className="form-label">Start Date</label>
                    <input
                        className="form-input"
                        type="date"
                        value={startDate}
                        onChange={(e) => setStartDate(e.target.value)}
                        disabled={creating}
                    />
                </div>

                <div className="modal-actions">
                    <button className="btn-outline" onClick={onClose} disabled={creating}>
                        CANCEL
                    </button>
                    <button className="btn-accent" onClick={handleCreate} disabled={creating}>
                        {creating ? 'CREATING...' : 'CREATE PLAN →'}
                    </button>
                </div>
            </div>
        </div>
    );
}
