const MIN_PX = 22;

export function createSlide(el, { label = true } = {}) {
  el.classList.add('slide');
  const body = document.createElement('div');
  body.className = 'slide-body';
  const content = document.createElement('div');
  content.className = 'slide-content';
  const labelEl = document.createElement('span');
  labelEl.className = 'slide-label';
  labelEl.textContent = 'C : ';
  labelEl.hidden = !label;
  const interim = document.createElement('span');
  interim.className = 'slide-interim';
  content.append(labelEl, interim);
  body.append(content);
  el.replaceChildren(body);

  const closed = (t) => (/[.!?…»:;]$/.test(t) ? t : t + '.');

  function refit() {
    if (!el.clientHeight || !el.clientWidth) return;
    body.style.fontSize = Math.max(MIN_PX, Math.floor(Math.min(el.clientHeight / 10, el.clientWidth / 11.25))) + 'px';
    const style = getComputedStyle(body);
    const height = body.clientHeight - parseFloat(style.paddingTop) - parseFloat(style.paddingBottom);
    const offset = Math.max(0, content.offsetHeight - height);
    content.style.transform = `translateY(-${offset}px)`;
    body.classList.toggle('scrolled', offset > 0);
  }

  new ResizeObserver(refit).observe(el);
  return {
    push(text) {
      text = (text || '').trim();
      if (!text) return;
      const sentence = document.createElement('span');
      sentence.textContent = closed(text) + ' ';
      content.insertBefore(sentence, interim);
      interim.textContent = '';
      refit();
    },
    setInterim(text) {
      text = (text || '').trim();
      if (text === interim.textContent) return;
      interim.textContent = text;
      refit();
    },
    reset(texts = []) {
      content.style.transition = 'none';
      content.style.transform = 'translateY(0px)';
      content.replaceChildren(labelEl, interim);
      interim.textContent = '';
      for (const text of texts) {
        const trimmed = text.trim();
        if (!trimmed) continue;
        const sentence = document.createElement('span');
        sentence.textContent = closed(trimmed) + ' ';
        content.insertBefore(sentence, interim);
      }
      refit();
      content.getBoundingClientRect();
      content.style.transition = '';
    },
    setLabel(on) { labelEl.hidden = !on; refit(); },
    refit,
  };
}
