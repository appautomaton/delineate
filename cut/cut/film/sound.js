// The score, "Deep", through Web Audio: a loop with no seam, and the film's clock while it plays. What counts is the
// sound that is heard now, not the sound that has been handed to the card, which may be a tenth of a second ahead.
const LONG = 20;
/** What the encoder puts before the music. A decoder should leave it out; where one does not, it is stepped over. */
const PRIMING = 1024 / 48000;
export class Sound {
    #context;
    #url;
    #gain;
    #buffer = null;
    #source = null;
    /** Counts the times it was started or stopped: a start that has been overtaken while it waited does nothing. */
    #turn = 0;
    /** The music is here. */
    loaded = false;
    /** The card's time at which the music began, and the place in it, in seconds. */
    #since = 0;
    #from = 0;
    /** The context should be made in the reader's own click, or the browser keeps it silent. */
    constructor(url, context = new AudioContext({ latencyHint: "playback" })) {
        this.#url = url;
        this.#context = context;
        this.#gain = new GainNode(context, { gain: 0 });
        this.#gain.connect(context.destination);
    }
    /** Fetches the music; true when it can play. */
    async ready() {
        this.#buffer ??= fetch(this.#url, { priority: "high" })
            .then((r) => (r.ok ? r.arrayBuffer() : Promise.reject(new Error(String(r.status)))))
            .then((b) => this.#context.decodeAudioData(b))
            .catch(() => ((this.#buffer = null), null));
        this.loaded = (await this.#buffer) !== null;
        return this.loaded && this.#context.state !== "closed";
    }
    /** The card's time that is heard at `now`, a time of the page's own clock. Just after a rest the card may still tell of
        the moment before it, so nothing is believed to be heard that has not yet been played. */
    #heard(now) {
        const at = this.#context.getOutputTimestamp?.();
        if (at?.performanceTime && at.contextTime !== undefined)
            return Math.min(this.#context.currentTime, at.contextTime + (now - at.performanceTime) / 1000);
        return this.#context.currentTime - (this.#context.outputLatency || this.#context.baseLatency || 0);
    }
    /** Begins at `place` in the film. If the film is `running` already, the music joins it where it will be by then; if not,
        the film waits for the first sound to be heard. */
    async start(place, running) {
        const turn = ++this.#turn;
        const buffer = await this.#buffer;
        if (turn === this.#turn)
            await this.#context.resume();
        if (!buffer || turn !== this.#turn)
            return;
        this.stop();
        const now = performance.now();
        const at = this.#context.currentTime + 0.05;
        this.#since = at;
        this.#from = (place() + (running ? at - this.#heard(now) : 0)) % LONG;
        const skip = buffer.duration > LONG + 0.01 ? PRIMING : 0;
        const source = new AudioBufferSourceNode(this.#context, { buffer, loop: true, loopStart: skip, loopEnd: skip + LONG });
        source.connect(this.#gain);
        source.start(at, skip + this.#from);
        this.#gain.gain.cancelScheduledValues(at);
        this.#gain.gain.setValueAtTime(0, at);
        this.#gain.gain.linearRampToValueAtTime(1, at + (running ? 0.25 : 0.004));
        this.#source = source;
    }
    stop() {
        this.#turn++;
        const { currentTime: now } = this.#context;
        this.#gain.gain.cancelScheduledValues(now);
        this.#gain.gain.setTargetAtTime(0, now, 0.008);
        this.#source?.stop(now + 0.05);
        this.#source = null;
    }
    get playing() {
        return this.#source !== null && this.#context.state === "running";
    }
    /** The place in the film that is heard at `now`, in seconds. */
    place(now) {
        return (this.#from + Math.max(0, this.#heard(now) - this.#since)) % LONG;
    }
    /** Stops, and lets the sound card sleep once the last of it has died away. */
    rest() {
        this.stop();
        const turn = this.#turn;
        setTimeout(() => turn === this.#turn && this.#context.state === "running" && void this.#context.suspend(), 90);
    }
    close() {
        this.stop();
        void this.#context.close();
    }
}
