// Asks Google Translate (the free web endpoint behind translate.google.com) straight from the
// browser: about 0.1 s per sentence over the browser's own kept-alive connection.
export async function directTranslate(text) {
  const url = 'https://translate.googleapis.com/translate_a/single?client=gtx&sl=ar&tl=fr&dt=t&q=' + encodeURIComponent(text);
  const r = await fetch(url, { signal: AbortSignal.timeout(6000) });
  if (!r.ok) throw new Error('gtx ' + r.status);
  return (await r.json())[0].map((x) => x[0]).join('');
}
