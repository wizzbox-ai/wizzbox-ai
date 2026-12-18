// WizzBox blog: builds the contents list from a post's section headings and marks the one being read.
// An entry is made for every <h2 id="..."> directly inside <article class="post">, and for any other direct
// child with both an id and data-toc (e.g. the opening paragraph). data-toc="Short name" overrides the heading text. Runs once on load, then only while the reader scrolls.
(function () {
  var y = document.getElementById('y');
  if (y) y.textContent = new Date().getFullYear();

  var post = document.querySelector('article.post');
  var toc = document.querySelector('nav.toc ol');
  if (!post || !toc) return;

  var heads = Array.prototype.filter.call(post.querySelectorAll(':scope > h2[id], :scope > [id][data-toc]'), function (h) { return !h.hasAttribute('data-no-toc'); });
  var links = {};
  heads.forEach(function (h, i) {
    var label = h.getAttribute('data-toc') || h.textContent.replace(/^\s*\d+\s*/, '').replace(/\.$/, '').trim();
    var li = document.createElement('li');
    var a = document.createElement('a');
    a.href = '#' + h.id;
    a.innerHTML = '<span class="n">' + String(i + 1).padStart(2, '0') + '</span><span></span>';
    a.lastChild.textContent = label;
    li.appendChild(a); toc.appendChild(li);
    links[h.id] = a;
  });

  // Which section is being read: checked on scroll only (one read per frame at most). An
  // IntersectionObserver would also work, but it makes the browser run a full frame update on every
  // tick of the brain art's blink, which costs far more than this.
  var current = null, queued = false;
  function mark(id) {
    if (id === current || !links[id]) return;
    if (current && links[current]) links[current].classList.remove('on');
    current = id; var a = links[id]; a.classList.add('on');
    // on the chip bar, bring the active chip into view without moving the page
    if (toc.scrollWidth > toc.clientWidth) toc.scrollTo({ left: a.parentNode.offsetLeft - 24, behavior: 'smooth' });
  }
  function update() {
    queued = false;
    var line = window.innerHeight * 0.25, id = null;
    for (var i = 0; i < heads.length; i++) { if (heads[i].getBoundingClientRect().top <= line) id = heads[i].id; else break; }
    // at the very bottom the last heading may never reach the line: the last section is the one being read
    if (window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 4) id = heads[heads.length - 1].id;
    if (id) mark(id);
    else if (current) { links[current].classList.remove('on'); current = null; }
  }
  window.addEventListener('scroll', function () { if (!queued) { queued = true; requestAnimationFrame(update); } }, { passive: true });
  update();
})();
