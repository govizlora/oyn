// Keep takes in memory. The microphone is requested only by the record key.
export function createTransport({
  slider,
  onPosition,
  readout,
  loop,
  record,
  onWave,
  onSelect,
}) {
  let ctx,
    source,
    recording,
    stream,
    begin = 0,
    raf = 0,
    take = 2,
    pending = 0;
  const takes = new Map();
  const context = () => (ctx ??= new AudioContext());
  function buffer() {
    if (!takes.has(take)) {
      const rate = 24000,
        samples = new Float32Array(rate * 6);
      let seed = take,
        y = 0;
      for (let i = 0; i < samples.length; i++) {
        seed = (Math.imul(1664525, seed) + 1013904223) >>> 0;
        const t = i / rate,
          noise = seed / 2147483648 - 1;
        y = 0.956 * y + 0.044 * noise;
        const q = t / 6,
          shift = (take - 2) * 0.012;
        const lobe = (c, w) => Math.exp(-(((q - c - shift) / w) ** 2));
        const env =
          0.025 +
          0.4 * lobe(0.16, 0.09) +
          0.27 * lobe(0.32, 0.05) +
          0.49 * lobe(0.58, 0.09) +
          0.2 * lobe(0.79, 0.1);
        samples[i] =
          env * (y * 2 + 0.2 * Math.sin(2 * Math.PI * (82 + take * 13) * t));
      }
      takes.set(take, { samples, rate });
    }
    return takes.get(take);
  }
  function move(f) {
    slider.value = String(f * 360);
    onPosition(f, (f * buffer().samples.length) / buffer().rate);
    slider.setAttribute(
      "aria-valuetext",
      Math.round(f * (buffer().samples.length / buffer().rate) * 10) / 10 +
        " seconds",
    );
  }
  function stopSource() {
    cancelAnimationFrame(raf);
    if (source) {
      source.onended = null;
      source.stop();
      source.disconnect();
      source = null;
    }
  }
  function stop() {
    pending++;
    stopSource();
    if (recording?.state === "recording") recording.stop();
    stream?.getTracks().forEach((t) => t.stop());
    move(0);
  }
  async function play() {
    if (recording?.state === "recording") return;
    const token = ++pending;
    stopSource();
    await context().resume();
    if (token !== pending) return;
    const clip = buffer(),
      b = context().createBuffer(1, clip.samples.length, clip.rate);
    b.copyToChannel(clip.samples, 0);
    const offset = ((Number(slider.value) / 360) * b.duration) % b.duration;
    source = ctx.createBufferSource();
    source.buffer = b;
    source.loop = loop.checked;
    source.connect(ctx.destination);
    source.onended = () => {
      stopSource();
      move(0);
    };
    source.start(0, offset);
    begin = ctx.currentTime - offset;
    function step() {
      const phase = (ctx.currentTime - begin) / b.duration;
      move(source.loop ? phase % 1 : Math.min(1, phase));
      raf = requestAnimationFrame(step);
    }
    step();
  }
  async function capture() {
    if (recording?.state === "recording") {
      stop();
      return;
    }
    stop();
    const id = ++pending,
      slot = take;
    try {
      const mic = await navigator.mediaDevices.getUserMedia({ audio: true });
      if (id !== pending) {
        mic.getTracks().forEach((t) => t.stop());
        return;
      }
      stream = mic;
      const rec = (recording = new MediaRecorder(mic)),
        chunks = [];
      rec.ondataavailable = (e) => {
        if (e.data.size) chunks.push(e.data);
      };
      rec.onstop = async () => {
        mic.getTracks().forEach((t) => t.stop());
        if (rec === recording) {
          recording = null;
          record.setAttribute("aria-pressed", "false");
        }
        try {
          const b = await context().decodeAudioData(
            await new Blob(chunks).arrayBuffer(),
          );
          takes.set(slot, { samples: b.getChannelData(0), rate: b.sampleRate });
          if (take === slot) {
            readout.textContent = "TAKE 0" + take;
            onWave(b.getChannelData(0));
          }
        } catch {
          if (take === slot) readout.textContent = "NO TAKE";
        }
      };
      rec.start();
      record.setAttribute("aria-pressed", "true");

      readout.textContent = "REC 0" + take;
    } catch {
      stream?.getTracks().forEach((t) => t.stop());
      if (id === pending) readout.textContent = "MIC OFF";
    }
  }
  slider.oninput = () => {
    const f = Number(slider.value) / 360;
    move(f);
    if (source) void play();
  };
  return {
    setLoop(enabled) {
      if (source) {
        if (source.loop && !enabled) {
          const clip = buffer(),
            duration = clip.samples.length / clip.rate;
          begin = ctx.currentTime - ((ctx.currentTime - begin) % duration);
        }
        source.loop = enabled;
      }
    },
    play,
    stop,
    capture,
    select(n) {
      stop();
      take = n;
      readout.textContent = "TAKE 0" + n;
      onSelect(n);
      onWave(buffer().samples);
    },
    dispose() {
      stop();
      ctx?.close();
    },
  };
}
