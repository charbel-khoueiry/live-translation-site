// Arabic (Lebanese) speech recognition with the browser's Web Speech API (Chrome/Edge/Safari).
// Restarts by itself when the browser ends a session on silence, but backs off and gives up with a
// clear message if it keeps ending immediately.
const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
const LANGS = ['ar-LB', 'ar-SA'];
const FATAL = {
  'not-allowed': 'Micro refusé : autorisez le micro (cadenas à côté de l\'adresse)',
  'service-not-allowed': 'Reconnaissance vocale non autorisée par le navigateur',
  'network': 'Erreur réseau : le service de reconnaissance vocale est inaccessible',
  'bad-grammar': 'Erreur de reconnaissance',
};

export function createListener({ onInterim, onFinal, onState, onError }) {
  let rec = null, wanted = false, langIdx = 0, quickEnds = 0, startedAt = 0;
  let audioErrors = 0, retryTimer = null;

  function begin() {
    rec = new SR();
    rec.lang = LANGS[langIdx];
    rec.continuous = true;
    rec.interimResults = true;
    rec.onresult = (ev) => {
      quickEnds = 0;
      audioErrors = 0;
      let interim = '';
      for (let i = ev.resultIndex; i < ev.results.length; i++) {
        const r = ev.results[i];
        if (r.isFinal) onFinal(r[0].transcript.trim()); else interim += r[0].transcript;
      }
      if (interim.trim()) onInterim(interim.trim());
    };
    rec.onerror = (e) => {
      if (e.error === 'language-not-supported' && langIdx < LANGS.length - 1) { langIdx++; return; }
      if (e.error === 'audio-capture') {
        audioErrors++;
        if (audioErrors <= 2) {
          onError('Micro interrompu : nouvelle tentative…');
        } else {
          stop('Micro indisponible : vérifiez son accès dans Safari et fermez les autres applications utilisant le micro.');
        }
        return;
      }
      if (FATAL[e.error] || e.error === 'language-not-supported') {
        stop(FATAL[e.error] || 'Langue arabe non supportée par ce navigateur');
      } else if (e.error !== 'no-speech' && e.error !== 'aborted') onError('micro: ' + e.error);
    };
    rec.onend = () => {
      if (!wanted) return;
      quickEnds = Date.now() - startedAt < 2000 ? quickEnds + 1 : 0;
      if (quickEnds >= 6) { stop('Le micro s\'arrête sans cesse – vérifiez le micro et utilisez Google Chrome'); return; }
      const delay = audioErrors ? 1000 * audioErrors : Math.min(300 * 2 ** quickEnds, 5000);
      retryTimer = setTimeout(() => { if (wanted) begin(); }, delay);
    };
    startedAt = Date.now();
    try { rec.start(); } catch (e) { stop('Impossible de démarrer le micro : ' + e.message); }
  }

  function start() {
    if (!SR) { onError('Navigateur non compatible – utilisez Google Chrome'); return; }
    wanted = true; quickEnds = 0; langIdx = 0; audioErrors = 0;
    onState(true);
    begin();
  }

  function stop(error) {
    wanted = false;
    clearTimeout(retryTimer);
    if (rec) { rec.onend = null; try { rec.stop(); } catch {} }
    onState(false);
    if (error) onError(error);
  }

  return { start, stop, get on() { return wanted; } };
}
