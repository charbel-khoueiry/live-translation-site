// "Mass slide" look for the French text: big bold serif, black on white, left aligned,
// red "C :" label. The font is fitted so the text fills the slide. Like a real slide, the text
// stays big and readable: when the next sentence would not fit, a new "page" starts with it.
const MIN_PX = 22;

export function createSlide(el, { label = true } = {}) {
  el.classList.add('slide');
  const body = document.createElement('div');
  body.className = 'slide-body';
  el.replaceChildren(body);

  let page = [];
  let interim = '';
  let showLabel = label;

  // Translation engines often drop the final punctuation, which glues sentences together.
  const closed = (t) => (/[.!?…»:;]$/.test(t) ? t : t + '.');

  function build(list, extra) {
    body.replaceChildren();
    if (showLabel) {
      const l = document.createElement('span');
      l.className = 'slide-label';
      l.textContent = 'C : ';
      body.append(l);
    }
    for (const t of list) body.append(document.createTextNode(closed(t) + ' '));
    if (extra) {
      const s = document.createElement('span');
      s.className = 'slide-interim';
      s.textContent = extra;
      body.append(s);
    }
  }

  const overflows = () => body.scrollHeight > body.clientHeight + 1;
  const readableMin = () => Math.floor(Math.min(el.clientHeight / 10, el.clientWidth / 11)); // smallest comfortable size

  function fitsReadable(list, extra) {
    build(list, extra);
    body.style.fontSize = readableMin() + 'px';
    return !overflows();
  }

  function render() {
    if (!el.clientHeight) return; // hidden: refit when shown
    while (page.length > 1 && !fitsReadable(page, '')) page.shift();
    // A live preview that does not fit next to the page starts a fresh page by itself.
    const list = interim && !fitsReadable(page, interim) ? [] : page;
    build(list, interim);
    // Capped like the church slides (about 9 lines on screen) so a short sentence is not gigantic.
    // ...and about 9 characters of width per em, so a narrow portrait phone does not get 3 words per line.
    let lo = MIN_PX, hi = Math.max(MIN_PX + 1, Math.floor(Math.min(el.clientHeight / 8, el.clientWidth / 9)));
    body.style.fontSize = lo + 'px';
    while (hi - lo > 1) {
      const mid = Math.floor((lo + hi) / 2);
      body.style.fontSize = mid + 'px';
      if (overflows()) hi = mid; else lo = mid;
    }
    body.style.fontSize = lo + 'px';
  }

  new ResizeObserver(render).observe(el); // window resize, panel shown/hidden, fullscreen
  return {
    push(text) {
      text = (text || '').trim();
      if (!text) return;
      const next = [...page, text];
      page = el.clientHeight && !fitsReadable(next, '') ? [text] : next;
      interim = '';
      render();
    },
    setInterim(text) { interim = (text || '').trim(); render(); },
    reset(texts = []) { page = []; interim = ''; texts.forEach((t) => this.push(t)); render(); },
    setLabel(on) { showLabel = on; render(); },
    refit: render,
  };
}
