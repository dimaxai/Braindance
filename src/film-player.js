import { InkRenderer, prepareArt, prepareScore } from './ink.js';
import { analyzeInk, waveform } from './film-score.js';
import { titles, makeCuts, cutIndex } from './film-cuts.js';
import { procedural } from './line-film.js';

const $ = (id) => document.getElementById(id);
const audio = new Audio();
audio.preload = 'auto';
const art = new Map(),
  stage = $('stage'),
  ctx = stage.getContext('2d', { alpha: false });
const clock = (t) => Math.floor(t / 60) + ':' + String(Math.floor(t % 60)).padStart(2, '0');
const demo = new URL('../Shatter the Silence (1).mp3', import.meta.url).href;
let score,
  cuts,
  bars,
  renderer,
  image,
  active = -1,
  ticket = 0,
  trackUrl,
  downloadUrl,
  recording,
  graph,
  loading = true;
let lastDraw = -Infinity,
  lastTime = -1,
  ready = false,
  focusCut = false,
  pendingTime = null;

function controls() {
  const locked = !!recording,
    unavailable = !ready || loading;
  $('play').disabled = unavailable || locked;
  $('drop').disabled = unavailable || locked || score.duration < 2;
  $('seek').disabled = unavailable || locked;
  $('file').disabled = locked || !ready;
  $('export').disabled = unavailable || (!locked && !canRecord());
  $('cuts').inert = locked || loading;
}
function canRecord() {
  return !!(window.MediaRecorder && stage.captureStream && window.AudioContext);
}
function status(s) {
  $('status').textContent = s;
}
function scrub(t) {
  if (!ready || recording) return;
  const target = Math.max(0, Math.min(t, score.duration));
  if (audio.readyState >= 1) audio.currentTime = target;
  else pendingTime = target;
  draw(target, true);
}
audio.onloadedmetadata = () => {
  if (pendingTime !== null) {
    audio.currentTime = pendingTime;
    pendingTime = null;
  }
  if (ready) draw(audio.currentTime, true);
};
function drawWave(t) {
  const c = $('wave'),
    box = c.getBoundingClientRect(),
    width = Math.max(1, Math.round(box.width)),
    height = 36;
  if (c.width !== width || c.height !== height) {
    c.width = width;
    c.height = height;
  }
  const cx = c.getContext('2d');
  cx.clearRect(0, 0, width, height);
  const position = (t / score.duration) * width,
    bar = width / bars.length;
  for (let i = 0; i < bars.length; i++) {
    const x = i * bar,
      h = Math.max(2, Math.round(bars[i] * 23));
    cx.fillStyle = x < position ? '#dbea9c' : '#64675d';
    cx.fillRect(x, (height - h) / 2, Math.max(1, bar - 1.6), h);
  }
  cx.fillStyle = '#e7e9dd';
  cx.fillRect(Math.min(width - 2, position), 2, 2, height - 4);
}
function draw(t, force = false) {
  if (!renderer || !score) return;
  if (!force && t === lastTime) return;
  lastTime = t;
  renderer.frame(art, score, cuts, t);
  ctx.putImageData(image, 0, 0);
  const i = cutIndex(cuts, t),
    buttons = $('cuts').children;
  if (i !== active) {
    if (active >= 0) buttons[active]?.removeAttribute('aria-current');
    const el = buttons[i];
    el.setAttribute('aria-current', 'true');
    const list = $('cuts');
    if (!focusCut) {
      if (list.scrollWidth > list.clientWidth + 2) list.scrollLeft = el.offsetLeft - list.offsetLeft - 30;
      else list.scrollTop = el.offsetTop - list.clientHeight * 0.35;
    }
    active = i;
  }
  $('seek').value = t;
  $('seek').setAttribute('aria-valuetext', clock(t));
  $('time').textContent = clock(t) + ' / ' + clock(score.duration);
  drawWave(t);
}
function resize() {
  if (!score || recording) return;
  const w = Math.min(
    960,
    Math.max(
      400,
      Math.round((stage.getBoundingClientRect().width * Math.min(devicePixelRatio || 1, 1.5)) / 4) * 4,
    ),
  );
  setSize(w);
  draw(audio.currentTime, true);
}
function setSize(w) {
  if (renderer?.width === w) return;
  stage.width = w;
  stage.height = (w * 3) / 4;
  renderer = new InkRenderer(stage.width, stage.height);
  image = new ImageData(new Uint8ClampedArray(renderer.pixels.buffer), stage.width, stage.height);
}
function mount(name, url, newScore, original) {
  audio.pause();
  pendingTime = null;
  audio.src = url;
  audio.load();
  if (trackUrl) URL.revokeObjectURL(trackUrl);
  trackUrl = url;
  clearDownload();
  score = prepareScore(newScore);
  cuts = makeCuts(score, original);
  bars = waveform(score);
  $('title').textContent = name;
  $('title').lang = original ? 'en' : '';
  $('seek').max = score.duration;
  const list = $('cuts');
  list.replaceChildren();
  active = -1;
  for (const s of cuts) {
    const button = document.createElement('button');
    button.className = 'cut';
    const time = document.createElement('time');
    time.textContent = clock(s.time);
    button.append(time, document.createTextNode(titles[s.id]));
    button.onclick = () => scrub(s.time);
    list.append(button);
  }
  $('count').textContent = String(cuts.length).padStart(2, '0');
  $('drop').textContent = original ? 'К дропу' : 'К акценту';
  const landmark = original
    ? cuts.find((c) => c.id === 'saw')
    : cuts
        .slice(1)
        .sort(
          (a, b) =>
            score.envelope[2 * Math.floor(b.time / score.step)] -
            score.envelope[2 * Math.floor(a.time / score.step)],
        )[0];
  $('drop').onclick = () => {
    scrub(Math.max(0, (landmark?.time ?? score.duration * 0.5) - (original ? 1.6 : 0.6)));
    play();
  };
  ready = true;
  loading = false;
  controls();
  resize();
  status(canRecord() ? '' : 'Сохранение видео доступно через офлайн-рендер в репозитории.');
}
async function play() {
  try {
    if (graph) await graph.context.resume();
    if (audio.ended) audio.currentTime = 0;
    await audio.play();
  } catch (e) {
    status('Не удалось запустить звук. ' + e.message);
  }
}
$('play').onclick = () => (audio.paused ? play() : audio.pause());
audio.onplay = () => ($('play').textContent = 'Пауза');
audio.onpause = () => ($('play').textContent = 'Смотреть');
audio.onended = () => {
  draw(score.duration, true);
  if (recording) stopRecording(true);
};
audio.onerror = () => {
  status('Не удалось прочитать аудиофайл.');
  if (recording) stopRecording(false);
};
$('seek').oninput = (e) => scrub(+e.target.value);
$('cuts').onpointerenter = () => (focusCut = true);
$('cuts').onpointerleave = () => (focusCut = false);
$('full').onclick = async () => {
  try {
    if (document.fullscreenElement) await document.exitFullscreen();
    else await $('player').requestFullscreen();
  } catch {
    status('Полный экран недоступен в этом браузере.');
  }
};
window.addEventListener('resize', resize);
document.addEventListener('keydown', (e) => {
  if (
    e.code === 'Space' &&
    !e.repeat &&
    !['INPUT', 'BUTTON', 'A', 'LABEL'].includes(e.target.tagName) &&
    !$('play').disabled
  ) {
    e.preventDefault();
    $('play').click();
  }
});
function tick(now) {
  if (ready && !audio.paused && now - lastDraw >= 1000 / (recording ? 30 : 36) - 1) {
    draw(audio.currentTime);
    lastDraw = now;
  }
  requestAnimationFrame(tick);
}
async function importTrack(e) {
  const file = e.target.files[0];
  if (!file) return;
  const token = ++ticket;
  audio.pause();
  loading = true;
  controls();
  status('Читаю аудиофайл…');
  try {
    const offline = new OfflineAudioContext(1, 1, 22050);
    const buffer = await offline.decodeAudioData(await file.arrayBuffer());
    if (token !== ticket) return;
    const mono = new Float32Array(buffer.length);
    for (let i = 0; i < buffer.numberOfChannels; i++) {
      const ch = buffer.getChannelData(i);
      for (let n = 0; n < mono.length; n++) mono[n] += ch[n] / buffer.numberOfChannels;
    }
    const analysis = await analyzeInk(mono, buffer.sampleRate, (p) => {
      if (token === ticket) status('Анализ музыки · ' + Math.round(p * 100) + '%');
    });
    if (token === ticket)
      mount(file.name.replace(/\.[^.]+$/, ''), URL.createObjectURL(file), analysis, false);
  } catch (err) {
    if (token === ticket) status('Не удалось открыть трек. ' + err.message);
  } finally {
    if (token === ticket) {
      loading = false;
      controls();
      e.target.value = '';
    }
  }
}
$('file').onchange = importTrack;
function clearDownload() {
  if (downloadUrl) URL.revokeObjectURL(downloadUrl);
  downloadUrl = null;
  $('download').hidden = true;
  $('download').removeAttribute('href');
}
function audioGraph() {
  if (!graph) {
    const context = new AudioContext(),
      source = context.createMediaElementSource(audio),
      output = context.createMediaStreamDestination();
    source.connect(context.destination);
    source.connect(output);
    graph = { context, output };
  }
  return graph;
}
function stopRecording(complete) {
  if (!recording) return;
  recording.complete = complete;
  audio.pause();
  if (recording.recorder.state !== 'inactive') recording.recorder.stop();
}
async function record() {
  if (recording) {
    if (recording.recorder) stopRecording(false);
    return;
  }
  const previous = audio.currentTime,
    resume = !audio.paused;
  let stream, recorder;
  function restore() {
    for (const track of stream?.getVideoTracks() || []) track.stop();
    recording = null;
    audio.pause();
    audio.currentTime = previous;
    $('export').textContent = 'Сохранить видео ↓';
    controls();
    resize();
    if (resume) play();
  }
  try {
    recording = { previous };
    controls();
    $('export').disabled = true;
    const { context, output } = audioGraph();
    await context.resume();
    audio.pause();
    clearDownload();
    setSize(960);
    if (audio.currentTime !== 0) {
      await new Promise((ok, fail) => {
        const done = () => {
          clearTimeout(timer);
          audio.removeEventListener('seeked', done);
          ok();
        };
        const timer = setTimeout(() => {
          audio.removeEventListener('seeked', done);
          fail(Error('Не удалось перейти к началу трека'));
        }, 8000);
        audio.addEventListener('seeked', done);
        audio.currentTime = 0;
      });
    }
    draw(0, true);
    stream = stage.captureStream(25);
    stream.addTrack(output.stream.getAudioTracks()[0]);
    const type = [
      'video/mp4;codecs=avc1.42E01E,mp4a.40.2',
      'video/webm;codecs=vp9,opus',
      'video/webm;codecs=vp8,opus',
      'video/mp4',
      'video/webm',
    ].find((t) => MediaRecorder.isTypeSupported(t));
    recorder = new MediaRecorder(stream, {
      ...(type ? { mimeType: type } : {}),
      videoBitsPerSecond: 5500000,
    });
    const chunks = [];
    recording = { recorder, complete: false };
    $('export').textContent = 'Отменить запись';
    controls();
    recorder.ondataavailable = (e) => {
      if (e.data.size) chunks.push(e.data);
    };
    recorder.onstop = () => {
      if (recording?.complete && chunks.length) {
        const blob = new Blob(chunks, { type: recorder.mimeType }),
          link = $('download');
        downloadUrl = URL.createObjectURL(blob);
        link.href = downloadUrl;
        link.download = $('title').textContent + (/mp4/i.test(blob.type) ? '.mp4' : '.webm');
        link.hidden = false;
        status('Видео готово.');
        link.click();
      } else status('Запись прервана.');
      restore();
    };
    recorder.onerror = () => stopRecording(false);
    recorder.start(1000);
    draw(0, true);
    status('Идёт запись клипа со звуком. Оставь вкладку открытой до конца песни.');
    await audio.play();
  } catch (err) {
    if (recorder?.state === 'recording') {
      stopRecording(false);
    } else restore();
    status('Не удалось сохранить видео. ' + err.message);
  }
}
$('export').onclick = record;
document.addEventListener('visibilitychange', () => {
  if (document.hidden && recording?.recorder) stopRecording(false);
});
async function init() {
  try {
    const load = async (url) => {
      const r = await fetch(url);
      if (!r.ok) throw Error('HTTP ' + r.status);
      return r.json();
    };
    const [, map, file] = await Promise.all([
      Promise.all(
        Object.keys(titles).filter((id) => !procedural.has(id)).map(async (id) => {
          const url = new URL(`../groove-art/${id}.json`, import.meta.url);
          art.set(id, prepareArt(await load(url)));
        }),
      ),
      load(new URL('../film/shatter-score.json', import.meta.url)),
      fetch(demo).then((r) => {
        if (!r.ok) throw Error('MP3 / HTTP ' + r.status);
        return r.blob();
      }),
    ]);
    mount('Shatter the Silence', URL.createObjectURL(file), map, true);
    const at = Number(new URLSearchParams(location.hash.slice(1)).get('t'));
    if (Number.isFinite(at) && at > 0) scrub(at);
    requestAnimationFrame(tick);
  } catch (e) {
    status('Не удалось загрузить клип. ' + e.message);
  }
}
controls();
init();
