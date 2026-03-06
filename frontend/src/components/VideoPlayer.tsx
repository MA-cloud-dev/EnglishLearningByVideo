import { useRef, useEffect, useCallback, useMemo } from 'react';

interface VideoPlayerProps {
    src: string;
    subtitleSrc?: string;
    startTime?: number | null;
    endTime?: number | null;
    showSubtitle?: boolean;
    subtitleLabel?: string;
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

export default function VideoPlayer({
    src,
    subtitleSrc,
    startTime,
    endTime,
    showSubtitle = true,
    subtitleLabel = '中英双语字幕',
}: VideoPlayerProps) {
    const videoRef = useRef<HTMLVideoElement>(null);
    const youtubeId = useMemo(() => extractYouTubeId(src), [src]);

    // 设置初始时间（仅本地视频）
    useEffect(() => {
        const video = videoRef.current;
        if (!video || youtubeId) return;

        if (startTime != null) {
            video.currentTime = startTime;
        }
    }, [startTime, youtubeId]);

    // 限制播放范围（仅本地视频）
    const handleTimeUpdate = useCallback(() => {
        const video = videoRef.current;
        if (!video) return;

        if (endTime != null && video.currentTime >= endTime) {
            video.pause();
            video.currentTime = endTime;
        }
    }, [endTime]);

    const formatTime = (seconds: number) => {
        const m = Math.floor(seconds / 60).toString().padStart(2, '0');
        const s = Math.floor(seconds % 60).toString().padStart(2, '0');
        return `${m}:${s}`;
    };

    // YouTube 嵌入模式
    if (youtubeId) {
        // 构建 embed URL，带起止时间
        let embedUrl = `https://www.youtube.com/embed/${youtubeId}?rel=0&modestbranding=1`;
        if (startTime != null) embedUrl += `&start=${Math.floor(startTime)}`;
        if (endTime != null) embedUrl += `&end=${Math.floor(endTime)}`;
        if (showSubtitle) embedUrl += `&cc_load_policy=1&cc_lang_pref=en`;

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
                    <iframe
                        src={embedUrl}
                        title="YouTube video player"
                        allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                        allowFullScreen
                        style={{
                            position: 'absolute',
                            top: 0,
                            left: 0,
                            width: '100%',
                            height: '100%',
                            border: 'none',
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
}
