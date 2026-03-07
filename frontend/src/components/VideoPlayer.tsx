import { useRef, useEffect, useCallback, useMemo, forwardRef, useImperativeHandle } from 'react';

interface VideoPlayerProps {
    src: string;
    subtitleSrc?: string;
    startTime?: number | null;
    endTime?: number | null;
    showSubtitle?: boolean;
    subtitleLabel?: string;
}

export interface VideoPlayerHandle {
    seekTo: (seconds: number) => void;
}

/**
 * 从 YouTube URL 中提取视频 ID
 * 支持: youtu.be/xxx, youtube.com/watch?v=xxx, youtube.com/embed/xxx
 */
function extractYouTubeId(url: string): string | null {
    if (!url) return null;
    // youtu.be/VIDEO_ID
    const shortMatch = url.match(/youtu\.be\/([a-zA-Z0-9_-]{11})/);
    if (shortMatch) return shortMatch[1];
    // youtube.com/watch?v=VIDEO_ID
    const longMatch = url.match(/youtube\.com\/watch\?v=([a-zA-Z0-9_-]{11})/);
    if (longMatch) return longMatch[1];
    // youtube.com/embed/VIDEO_ID
    const embedMatch = url.match(/youtube\.com\/embed\/([a-zA-Z0-9_-]{11})/);
    if (embedMatch) return embedMatch[1];
    return null;
}

// 全局标记：YouTube IFrame API 是否已加载
let ytApiReady = false;
let ytApiCallbacks: (() => void)[] = [];

function loadYouTubeApi(): Promise<void> {
    return new Promise((resolve) => {
        if (ytApiReady) {
            resolve();
            return;
        }
        ytApiCallbacks.push(resolve);
        // 只加载一次
        if (!document.getElementById('yt-iframe-api-script')) {
            const tag = document.createElement('script');
            tag.id = 'yt-iframe-api-script';
            tag.src = 'https://www.youtube.com/iframe_api';
            document.head.appendChild(tag);
            (window as unknown as Record<string, unknown>).onYouTubeIframeAPIReady = () => {
                ytApiReady = true;
                ytApiCallbacks.forEach(cb => cb());
                ytApiCallbacks = [];
            };
        }
    });
}

const VideoPlayer = forwardRef<VideoPlayerHandle, VideoPlayerProps>(function VideoPlayer(
    {
        src,
        subtitleSrc,
        startTime,
        endTime,
        showSubtitle = true,
        subtitleLabel = '中英双语字幕',
    },
    ref
) {
    const videoRef = useRef<HTMLVideoElement>(null);
    const ytPlayerRef = useRef<YT.Player | null>(null);
    const ytContainerRef = useRef<HTMLDivElement>(null);
    const ytIntervalRef = useRef<ReturnType<typeof setInterval> | null>(null);
    const youtubeId = useMemo(() => extractYouTubeId(src), [src]);

    // 暴露 seekTo 方法
    useImperativeHandle(ref, () => ({
        seekTo(seconds: number) {
            if (youtubeId && ytPlayerRef.current) {
                ytPlayerRef.current.seekTo(seconds, true);
            } else if (videoRef.current) {
                videoRef.current.currentTime = seconds;
            }
        },
    }), [youtubeId]);

    // ========== 本地视频逻辑 ==========

    // 设置初始时间（仅本地视频）
    useEffect(() => {
        const video = videoRef.current;
        if (!video || youtubeId) return;

        if (startTime != null) {
            video.currentTime = startTime;
        }
    }, [startTime, youtubeId]);

    // 限制播放范围（仅本地视频）— timeupdate：到达末尾暂停
    const handleTimeUpdate = useCallback(() => {
        const video = videoRef.current;
        if (!video) return;

        if (endTime != null && video.currentTime >= endTime) {
            video.pause();
            video.currentTime = endTime;
        }
    }, [endTime]);

    // 限制拖动范围（仅本地视频）— seeking：拖到片段外时拉回
    const handleSeeking = useCallback(() => {
        const video = videoRef.current;
        if (!video) return;

        if (startTime != null && video.currentTime < startTime) {
            video.currentTime = startTime;
        }
        if (endTime != null && video.currentTime > endTime) {
            video.currentTime = endTime;
        }
    }, [startTime, endTime]);

    // ========== YouTube IFrame Player API 逻辑 ==========

    useEffect(() => {
        if (!youtubeId || !ytContainerRef.current) return;

        let player: YT.Player | null = null;

        const initPlayer = async () => {
            await loadYouTubeApi();
            if (!ytContainerRef.current) return;

            // 创建一个 div 用于 YT.Player 挂载
            const playerDiv = document.createElement('div');
            playerDiv.id = `yt-player-${youtubeId}-${Date.now()}`;
            ytContainerRef.current.innerHTML = '';
            ytContainerRef.current.appendChild(playerDiv);

            const playerVars: YT.PlayerVars = {
                rel: 0,
                modestbranding: 1,
                start: startTime != null ? Math.floor(startTime) : undefined,
                end: endTime != null ? Math.floor(endTime) : undefined,
            };
            if (showSubtitle) {
                playerVars.cc_load_policy = 1;
                playerVars.cc_lang_pref = 'en';
            }

            player = new YT.Player(playerDiv.id, {
                videoId: youtubeId,
                width: '100%',
                height: '100%',
                playerVars,
                events: {
                    onReady: () => {
                        ytPlayerRef.current = player;
                    },
                    onStateChange: (event: YT.OnStateChangeEvent) => {
                        // 播放状态时启动边界检查
                        if (event.data === YT.PlayerState.PLAYING) {
                            startBoundaryCheck();
                        } else {
                            stopBoundaryCheck();
                        }
                    },
                },
            });
        };

        const startBoundaryCheck = () => {
            stopBoundaryCheck();
            ytIntervalRef.current = setInterval(() => {
                if (!ytPlayerRef.current) return;
                const currentTime = ytPlayerRef.current.getCurrentTime();
                if (startTime != null && currentTime < startTime) {
                    ytPlayerRef.current.seekTo(startTime, true);
                }
                if (endTime != null && currentTime >= endTime) {
                    ytPlayerRef.current.pauseVideo();
                    ytPlayerRef.current.seekTo(endTime, true);
                }
            }, 500);
        };

        const stopBoundaryCheck = () => {
            if (ytIntervalRef.current) {
                clearInterval(ytIntervalRef.current);
                ytIntervalRef.current = null;
            }
        };

        initPlayer();

        return () => {
            stopBoundaryCheck();
            if (ytPlayerRef.current) {
                try { ytPlayerRef.current.destroy(); } catch { /* ignore */ }
                ytPlayerRef.current = null;
            }
        };
    }, [youtubeId, startTime, endTime, showSubtitle]);

    const formatTime = (seconds: number) => {
        const m = Math.floor(seconds / 60).toString().padStart(2, '0');
        const s = Math.floor(seconds % 60).toString().padStart(2, '0');
        return `${m}:${s}`;
    };

    // YouTube 模式 — 使用 IFrame Player API
    if (youtubeId) {
        return (
            <div style={{ width: '100%', position: 'relative' }}>
                <div style={{
                    position: 'relative',
                    paddingBottom: '56.25%', /* 16:9 */
                    height: 0,
                    overflow: 'hidden',
                    borderRadius: 12,
                    backgroundColor: '#000',
                }}>
                    <div
                        ref={ytContainerRef}
                        style={{
                            position: 'absolute',
                            top: 0,
                            left: 0,
                            width: '100%',
                            height: '100%',
                        }}
                    />
                </div>
                {startTime != null && endTime != null && (
                    <div
                        style={{
                            textAlign: 'center',
                            marginTop: 8,
                            color: '#888',
                            fontSize: 13,
                        }}
                    >
                        播放范围：{formatTime(startTime)} - {formatTime(endTime)}
                    </div>
                )}
            </div>
        );
    }

    // 本地视频模式
    return (
        <div style={{ width: '100%', position: 'relative' }}>
            <video
                ref={videoRef}
                controls
                onTimeUpdate={handleTimeUpdate}
                onSeeking={handleSeeking}
                style={{
                    width: '100%',
                    borderRadius: 12,
                    backgroundColor: '#000',
                    maxHeight: 480,
                }}
            >
                <source src={src} type="video/mp4" />
                {showSubtitle && subtitleSrc && (
                    <track
                        kind="subtitles"
                        src={subtitleSrc}
                        srcLang="en"
                        label={subtitleLabel}
                        default
                    />
                )}
                您的浏览器不支持视频播放
            </video>
            {startTime != null && endTime != null && (
                <div
                    style={{
                        textAlign: 'center',
                        marginTop: 8,
                        color: '#888',
                        fontSize: 13,
                    }}
                >
                    播放范围：{formatTime(startTime)} - {formatTime(endTime)}
                </div>
            )}
        </div>
    );
});

export default VideoPlayer;
