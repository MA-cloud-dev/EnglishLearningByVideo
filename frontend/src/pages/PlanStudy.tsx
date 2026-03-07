import { useEffect, useState, useCallback, useRef } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { message } from 'antd';
import VideoPlayer, { type VideoPlayerHandle } from '../components/VideoPlayer';
import { getPlanDetail, getActivePlan, completeDay, type PlanDetail, type DailyTask } from '../api';

const DAY_CONFIG: Record<string, {
    label: string;
    goal: string;
}> = {
    PREVIEW: {
        label: '准备日',
        goal: '泛听全片，了解视频内容',
    },
    DEEP_STUDY: {
        label: '精研日',
        goal: '精听对应片段，细致学习',
    },
    REVIEW: {
        label: '复盘日',
        goal: '无字幕通看，享受成果！',
    },
};

function formatTime(seconds: number) {
    const m = Math.floor(seconds / 60).toString().padStart(2, '0');
    const s = Math.floor(seconds % 60).toString().padStart(2, '0');
    return `${m}:${s}`;
}

function getTodayStr() {
    const d = new Date();
    const y = d.getFullYear();
    const m = (d.getMonth() + 1).toString().padStart(2, '0');
    const day = d.getDate().toString().padStart(2, '0');
    return `${y}-${m}-${day}`;
}

/** 格式化计时器显示 */
function formatTimer(totalSeconds: number) {
    const h = Math.floor(totalSeconds / 3600);
    const m = Math.floor((totalSeconds % 3600) / 60);
    const s = totalSeconds % 60;
    if (h > 0) {
        return `${h.toString().padStart(2, '0')}:${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
    }
    return `${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
}

export default function PlanStudy() {
    const { id } = useParams<{ id: string }>();
    const navigate = useNavigate();
    const [planDetail, setPlanDetail] = useState<PlanDetail | null>(null);
    const [loading, setLoading] = useState(true);
    const [completing, setCompleting] = useState(false);

    // VideoPlayer ref
    const videoPlayerRef = useRef<VideoPlayerHandle>(null);

    // 计时器状态
    const [timerRunning, setTimerRunning] = useState(false);
    const [timerSeconds, setTimerSeconds] = useState(0);
    const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);

    const fetchPlan = useCallback(async () => {
        if (!id) return;
        try {
            if (id === 'active') {
                const actRes = await getActivePlan();
                if ('plan' in actRes.data && actRes.data.plan !== 'none') {
                    setPlanDetail(actRes.data as PlanDetail);
                } else {
                    setPlanDetail(null);
                }
            } else {
                const res = await getPlanDetail(Number(id));
                setPlanDetail(res.data);
            }
        } catch {
            message.error('加载计划失败');
        } finally {
            setLoading(false);
        }
    }, [id]);

    useEffect(() => {
        fetchPlan();
    }, [fetchPlan]);

    // 计时器逻辑
    useEffect(() => {
        if (timerRunning) {
            timerRef.current = setInterval(() => {
                setTimerSeconds(prev => prev + 1);
            }, 1000);
        } else if (timerRef.current) {
            clearInterval(timerRef.current);
            timerRef.current = null;
        }
        return () => {
            if (timerRef.current) clearInterval(timerRef.current);
        };
    }, [timerRunning]);

    if (loading) {
        return (
            <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', minHeight: '60vh', fontSize: '1.5rem', fontWeight: 700, letterSpacing: '0.1em' }}>
                LOADING...
            </div>
        );
    }

    // 需求1：无计划时显示友好提示，不再是404
    if (!planDetail) {
        return (
            <div style={{ textAlign: 'center', marginTop: 'var(--space-xl)' }}>
                <h2 style={{ fontSize: '2rem', fontWeight: 900, marginBottom: 'var(--space-md)' }}>当前没有进行中的计划</h2>
                <p style={{ fontWeight: 500, color: 'var(--color-muted)', marginBottom: 'var(--space-lg)' }}>
                    请先创建一个学习计划开始你的英语学习之旅
                </p>
                <button className="btn-primary" onClick={() => navigate('/plan/create')}>
                    CREATE NEW PLAN →
                </button>
            </div>
        );
    }

    const { plan, tasks } = planDetail;

    // 计划已完成
    if (plan.status === 'COMPLETED') {
        return (
            <div style={{ textAlign: 'center', marginTop: 'var(--space-xl)' }}>
                <h2 style={{ fontSize: 'clamp(3rem, 6vw, 6rem)', fontWeight: 900, color: 'var(--color-accent)' }}>COMPLETED.</h2>
                <p style={{ marginTop: 'var(--space-md)', fontSize: '1.25rem', fontWeight: 500 }}>
                    You have finished all 7 days for "{plan.videoTitle}".
                </p>
                <div style={{ marginTop: 'var(--space-lg)' }}>
                    <button className="btn-primary" onClick={() => navigate('/plan/create')}>START NEW JOURNEY</button>
                </div>
            </div>
        );
    }

    // 需求2：时间锁逻辑
    // 优先推送当天任务，其次推送可补做的过期任务，不允许提前执行未来任务
    const todayStr = getTodayStr();

    // 找出当天的未完成任务
    const todayTask = tasks.find(t => t.scheduledDate === todayStr && !t.completed);
    // 找出可补做的过期未完成任务（日期早于今天）
    const missedTasks = tasks.filter(t => t.scheduledDate < todayStr && !t.completed);
    // 当前应显示的任务：优先当天 > 补做
    const currentTask: DailyTask | undefined = todayTask || (missedTasks.length > 0 ? missedTasks[0] : undefined);

    // 如果没有可执行的任务（所有过期和今天的都已完成，未来任务还未到时间）
    if (!currentTask) {
        const nextPending = tasks.find(t => !t.completed);
        return (
            <section className="content-section">
                <div style={{ textAlign: 'center', marginTop: 'var(--space-xl)' }}>
                    <h2 style={{ fontSize: '2rem', fontWeight: 900, marginBottom: 'var(--space-md)' }}>今日任务已完成</h2>
                    {nextPending ? (
                        <p style={{ fontWeight: 500, color: 'var(--color-muted)' }}>
                            下一个任务在 <strong>{nextPending.scheduledDate}</strong>，请按时回来学习！
                        </p>
                    ) : (
                        <p style={{ fontWeight: 500, color: 'var(--color-muted)' }}>
                            所有任务均已完成！
                        </p>
                    )}
                    <div style={{ marginTop: 'var(--space-lg)' }}>
                        <button className="btn-outline" onClick={() => navigate('/plan/create')}>
                            ← BACK TO PLAN
                        </button>
                    </div>
                </div>
            </section>
        );
    }

    const config = DAY_CONFIG[currentTask.taskType];
    const showSubtitle = currentTask.taskType === 'PREVIEW';
    const isMakeup = currentTask.scheduledDate < todayStr;

    const handleComplete = async () => {
        setCompleting(true);
        try {
            await completeDay(plan.id, currentTask.dayNumber);
            // 停止计时器
            setTimerRunning(false);
            fetchPlan();
            window.scrollTo(0, 0);
        } catch (err: unknown) {
            const axiosErr = err as { response?: { data?: { error?: string } } };
            message.error(axiosErr.response?.data?.error || '操作失败');
        } finally {
            setCompleting(false);
        }
    };

    const toggleTimer = () => {
        if (timerRunning) {
            setTimerRunning(false);
        } else {
            setTimerRunning(true);
        }
    };

    const resetTimer = () => {
        setTimerRunning(false);
        setTimerSeconds(0);
    };

    return (
        <section className="content-section">
            <div className="grid-container align-top">
                <div className="col-4 section-label">
                    <h2 style={{ fontSize: 'clamp(2.5rem, 5vw, 4rem)', fontWeight: 900, color: 'var(--color-accent)', marginBottom: '8px', lineHeight: 1 }}>
                        DAY {currentTask.dayNumber.toString().padStart(2, '0')}
                    </h2>
                    <h3 style={{ fontSize: '1.5rem', fontWeight: 700, textTransform: 'uppercase', marginBottom: '4px' }}>
                        {config.label}
                    </h3>
                    {isMakeup && (
                        <span style={{
                            display: 'inline-block',
                            fontSize: '0.75rem',
                            fontWeight: 700,
                            padding: '2px 8px',
                            border: '1px solid var(--color-accent)',
                            color: 'var(--color-accent)',
                            marginBottom: '12px',
                            letterSpacing: '0.05em',
                        }}>
                            MAKE-UP
                        </span>
                    )}
                    <p style={{ fontSize: '1.1rem', fontWeight: 500, marginBottom: 'var(--space-md)', paddingRight: 'var(--space-sm)' }}>
                        {config.goal}
                    </p>

                    {/* 需求3：计时器 */}
                    <div style={{
                        border: '1px solid var(--color-border)',
                        padding: 'var(--space-sm)',
                        marginBottom: 'var(--space-md)',
                    }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
                            <span style={{ fontSize: '0.75rem', fontWeight: 700, letterSpacing: '0.05em', color: 'var(--color-muted)' }}>
                                STUDY TIMER
                            </span>
                            <button
                                onClick={resetTimer}
                                style={{
                                    background: 'none', border: 'none', cursor: 'pointer',
                                    fontSize: '0.7rem', fontWeight: 700, color: 'var(--color-muted)',
                                    letterSpacing: '0.05em',
                                }}
                            >
                                RESET
                            </button>
                        </div>
                        <div style={{
                            fontSize: '2rem',
                            fontWeight: 900,
                            fontVariantNumeric: 'tabular-nums',
                            textAlign: 'center',
                            marginBottom: '8px',
                            letterSpacing: '0.05em',
                        }}>
                            {formatTimer(timerSeconds)}
                        </div>
                        <button
                            className={timerRunning ? 'btn-outline' : 'btn-primary'}
                            style={{ width: '100%', textAlign: 'center', padding: '0.5rem', fontSize: '0.8rem' }}
                            onClick={toggleTimer}
                        >
                            {timerRunning ? '⏸ PAUSE' : '▶ START'}
                        </button>
                    </div>

                    <div className="border-top" style={{ paddingTop: 'var(--space-md)', marginBottom: 'var(--space-md)' }}>
                        <h4 style={{ fontSize: '0.85rem', fontWeight: 700, marginBottom: 'var(--space-sm)', letterSpacing: '0.05em' }}>PROGRESS</h4>
                        <div style={{ display: 'flex', flexDirection: 'column', gap: '12px', fontSize: '0.85rem', fontWeight: 700 }}>
                            {tasks.map(t => {
                                const isCurrent = t.dayNumber === currentTask.dayNumber;
                                const isFuture = t.scheduledDate > todayStr && !t.completed;
                                let statusText = 'PENDING';
                                let color = 'var(--color-muted)';

                                if (t.completed) {
                                    statusText = 'COMPLETED';
                                    color = 'var(--color-text)';
                                } else if (isCurrent) {
                                    statusText = isMakeup ? 'MAKE-UP' : 'CURRENT';
                                    color = 'var(--color-accent)';
                                } else if (t.scheduledDate < todayStr) {
                                    statusText = 'MISSED';
                                    color = 'var(--color-muted)';
                                } else if (isFuture) {
                                    statusText = 'LOCKED';
                                    color = 'var(--color-border)';
                                }

                                return (
                                    <div key={t.dayNumber} style={{
                                        display: 'flex',
                                        justifyContent: 'space-between',
                                        color,
                                        textDecoration: t.completed ? 'line-through' : 'none',
                                    }}>
                                        <span>DAY {t.dayNumber.toString().padStart(2, '0')}</span>
                                        <span>{statusText}</span>
                                    </div>
                                );
                            })}
                        </div>
                    </div>

                    <button
                        className={currentTask.dayNumber >= 7 ? "btn-accent" : "btn-primary"}
                        style={{ width: '100%', padding: '1rem', textAlign: 'center', marginTop: 'var(--space-sm)' }}
                        disabled={completing}
                        onClick={handleComplete}
                    >
                        {completing ? 'PROCESSING...' : (currentTask.dayNumber >= 7 ? 'FINISH COURSE →' : 'COMPLETE TODAY →')}
                    </button>
                </div>

                <div className="col-8">
                    <div className="video-container" style={{ marginBottom: 'var(--space-sm)' }}>
                        <VideoPlayer
                            ref={videoPlayerRef}
                            src={plan.videoUrl}
                            subtitleSrc="/sample-subtitle.vtt"
                            startTime={currentTask.segmentStart}
                            endTime={currentTask.segmentEnd}
                            showSubtitle={showSubtitle}
                            subtitleLabel={showSubtitle ? 'BILINGUAL SUBTITLES' : undefined}
                        />
                    </div>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '0.85rem', fontWeight: 700, color: 'var(--color-muted)', marginBottom: 'var(--space-sm)' }}>
                        <span>
                            {currentTask.segmentStart != null && currentTask.segmentEnd != null
                                ? `SEGMENT: ${formatTime(currentTask.segmentStart)} - ${formatTime(currentTask.segmentEnd)}`
                                : 'FULL VIDEO'}
                        </span>
                        <span>
                            {showSubtitle ? 'SUBTITLES: ON' : 'SUBTITLES: OFF'}
                        </span>
                    </div>
                    {/* 跳转片段开头/末尾按钮 */}
                    <div style={{ display: 'flex', gap: '12px' }}>
                        <button
                            className="btn-outline"
                            style={{ flex: 1, padding: '0.5rem', fontSize: '0.8rem', textAlign: 'center' }}
                            onClick={() => {
                                const jumpTo = currentTask.segmentStart != null ? currentTask.segmentStart : 0;
                                videoPlayerRef.current?.seekTo(jumpTo);
                            }}
                        >
                            ⏮ 片段开头
                        </button>
                        <button
                            className="btn-outline"
                            style={{ flex: 1, padding: '0.5rem', fontSize: '0.8rem', textAlign: 'center' }}
                            onClick={() => {
                                const jumpTo = currentTask.segmentEnd != null ? currentTask.segmentEnd : plan.durationSeconds;
                                videoPlayerRef.current?.seekTo(jumpTo);
                            }}
                        >
                            ⏭ 片段末尾
                        </button>
                    </div>
                </div>
            </div>
        </section>
    );
}
