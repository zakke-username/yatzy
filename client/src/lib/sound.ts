let context: AudioContext | undefined;

document.addEventListener(
  "click",
  () => {
    context = new AudioContext();
  },
  { capture: true, once: true },
);

export function loadSound(url: string, volume: number) {
  const data = fetch(url).then((response) => response.arrayBuffer());
  let buffer: Promise<AudioBuffer> | undefined; // decoded on first play

  return {
    async play() {
      const audio = context;
      if (!audio) return;
      buffer ??= data.then((data) => audio.decodeAudioData(data));
      const source = new AudioBufferSourceNode(audio, { buffer: await buffer });
      const gain = new GainNode(audio, { gain: volume });
      source.connect(gain).connect(audio.destination);
      source.start();
    },
  };
}
