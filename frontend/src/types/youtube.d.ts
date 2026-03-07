// YouTube IFrame Player API 类型定义
declare namespace YT {
    interface PlayerVars {
        autoplay?: 0 | 1;
        cc_load_policy?: 1;
        cc_lang_pref?: string;
        controls?: 0 | 1;
        end?: number;
        modestbranding?: number;
        rel?: 0 | 1;
        start?: number;
        [key: string]: unknown;
    }

    interface PlayerOptions {
        videoId: string;
        width?: string | number;
        height?: string | number;
        playerVars?: PlayerVars;
        events?: {
            onReady?: (event: { target: Player }) => void;
            onStateChange?: (event: OnStateChangeEvent) => void;
            onError?: (event: { data: number }) => void;
        };
    }

    interface OnStateChangeEvent {
        data: number;
        target: Player;
    }

    const PlayerState: {
        UNSTARTED: -1;
        ENDED: 0;
        PLAYING: 1;
        PAUSED: 2;
        BUFFERING: 3;
        CUED: 5;
    };

    class Player {
        constructor(elementId: string | HTMLElement, options: PlayerOptions);
        playVideo(): void;
        pauseVideo(): void;
        stopVideo(): void;
        seekTo(seconds: number, allowSeekAhead: boolean): void;
        getCurrentTime(): number;
        getDuration(): number;
        getPlayerState(): number;
        destroy(): void;
    }
}
