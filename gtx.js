class TranslationError extends Error {
  constructor(message, retryable) {
    super(message);
    this.retryable = retryable;
  }
}

export async function directTranslate(text) {
  const url = 'https://translate.googleapis.com/translate_a/single?client=gtx&sl=ar&tl=fr&dt=t&q=' + encodeURIComponent(text);
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 6000);
  try {
    const r = await fetch(url, { signal: controller.signal });
    if (!r.ok) {
      throw new TranslationError(`Google a répondu HTTP ${r.status}`, r.status === 408 || r.status === 429 || r.status >= 500);
    }
    const data = await r.json();
    if (!Array.isArray(data) || !Array.isArray(data[0]) || !data[0].every((part) => Array.isArray(part) && typeof part[0] === 'string')) {
      throw new TranslationError('Réponse de Google invalide', false);
    }
    return data[0].map((part) => part[0]).join('');
  } catch (error) {
    if (error instanceof TranslationError) throw error;
    if (controller.signal.aborted) throw new TranslationError('Délai de connexion à Google dépassé', true);
    if (error instanceof TypeError) throw new TranslationError('Connexion à Google impossible ou bloquée par le navigateur', true);
    throw new TranslationError('Réponse de Google illisible', false);
  } finally {
    clearTimeout(timeout);
  }
}
