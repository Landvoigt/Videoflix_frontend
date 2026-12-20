/** Fades the sound of a video out within a moment, then mutes it. */
export function fadeOutAudio(video: HTMLVideoElement): void {
    const step = video.volume / 10;
    const interval = setInterval(() => {
        if (step > 0 && video.volume > step) {
            video.volume -= step;
        } else {
            clearInterval(interval);
            video.volume = 0;
            video.muted = true;
        }
    }, 10);
}
