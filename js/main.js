const i18nNode = document.getElementById('fuisun-i18n');
let i18n = {};
if (i18nNode) {
  try {
    i18n = JSON.parse(i18nNode.textContent);
  } catch (error) {
    i18n = {};
  }
}
const t = (key, fallback) => {
  const value = key.split('.').reduce((node, part) => (node == null ? undefined : node[part]), i18n);
  return value || fallback;
};

// Mobile navigation
const nav = document.querySelector('.site-nav');
const navToggle = document.querySelector('.site-nav__toggle');

if (nav && navToggle) {
  navToggle.addEventListener('click', () => {
    const open = nav.classList.toggle('is-open');
    navToggle.setAttribute('aria-expanded', open ? 'true' : 'false');
  });

  nav.querySelectorAll('a').forEach((link) => {
    link.addEventListener('click', () => {
      nav.classList.remove('is-open');
      navToggle.setAttribute('aria-expanded', 'false');
    });
  });
}

// Article table of contents
const tocNav = document.querySelector('.post-toc');
const tocToggle = document.querySelector('.post-toc__toggle');

if (tocNav && tocToggle) {
  const wide = window.matchMedia('(min-width: 84rem)');
  const tocPanel = tocNav.querySelector('.post-toc__panel');

  const renderToc = () => {
    const open = tocNav.classList.contains('is-open');
    tocToggle.setAttribute('aria-expanded', open ? 'true' : 'false');
    if (tocPanel) {
      tocPanel.inert = !open;
      tocPanel.setAttribute('aria-hidden', open ? 'false' : 'true');
    }
  };

  renderToc();

  tocToggle.addEventListener('click', () => {
    tocNav.classList.toggle('is-open');
    renderToc();
  });

  const dropTocIfShort = () => {
    if (document.documentElement.scrollHeight <= window.innerHeight + 1) {
      tocNav.remove();
    }
  };
  if (document.fonts && document.fonts.ready) {
    document.fonts.ready.then(dropTocIfShort);
  } else {
    window.addEventListener('load', dropTocIfShort);
  }

  tocNav.querySelectorAll('a[href="#footnote-label"]').forEach((link) => {
    const item = link.closest('li');
    if (item) item.remove();
  });

  tocNav.querySelectorAll('.post-toc__list a').forEach((link) => {
    link.addEventListener('click', () => {
      const id = decodeURIComponent(
        (link.getAttribute('href') || '').replace(/^#/, ''),
      );
      const heading = id ? document.getElementById(id) : null;
      if (heading) {
        let node = heading.parentElement;
        while (node && !node.classList.contains('post-content')) {
          if (node.classList.contains('heading-fold')) {
            node.classList.remove('is-folded');
            const mark =
              node.previousElementSibling &&
              node.previousElementSibling.querySelector('.heading-mark');
            if (mark) {
              mark.setAttribute('aria-expanded', 'true');
              mark.setAttribute('aria-label', t('fold.fold', 'Fold this section'));
            }
          }
          node = node.parentElement;
        }
      }
      if (wide.matches) return;
      tocNav.classList.remove('is-open');
      renderToc();
    });
  });

  if (typeof wide.addEventListener === 'function') {
    wide.addEventListener('change', () => {
      if (wide.matches) return;
      tocNav.classList.remove('is-open');
      renderToc();
    });
  } else if (typeof wide.addListener === 'function') {
    wide.addListener(() => {
      if (wide.matches) return;
      tocNav.classList.remove('is-open');
      renderToc();
    });
  }
}

// Enhance code blocks with language and copy controls
document.querySelectorAll('pre[class*="language-"]').forEach((pre) => {
  const match = pre.className.match(/language-(\w+)/);
  const lang = match ? match[1] : '';

  // Keep the header and code together.
  const wrapper = document.createElement('div');
  wrapper.className = 'code-block';

  // Build the code header.
  const header = document.createElement('div');
  header.className = 'code-header';

  const more = document.createElement('button');
  more.type = 'button';
  more.className = 'code-block__more';
  more.textContent = '···';
  more.hidden = true;
  if (lang) {
    const langButton = document.createElement('button');
    langButton.type = 'button';
    langButton.className = 'code-lang';
    langButton.textContent = lang.toUpperCase();
    langButton.setAttribute('aria-expanded', 'true');
    langButton.setAttribute('aria-label', t('code.hide', 'Hide this code'));
    const setFolded = (folded) => {
      wrapper.classList.toggle('is-folded', folded);
      more.hidden = !folded;
      langButton.setAttribute('aria-expanded', folded ? 'false' : 'true');
      langButton.setAttribute(
        'aria-label',
        folded ? t('code.show', 'Show this code') : t('code.hide', 'Hide this code'),
      );
    };
    langButton.addEventListener('click', () =>
      setFolded(!wrapper.classList.contains('is-folded')),
    );
    more.addEventListener('click', () => setFolded(false));
    header.appendChild(langButton);
  }

  const copy = document.createElement('button');
  copy.type = 'button';
  copy.className = 'code-copy';
  copy.textContent = t('code.copy', 'Copy');
  let copiedTimer;
  copy.addEventListener('click', () => {
    const code = pre.querySelector('code');
    const source = (code || pre).cloneNode(true);
    source
      .querySelectorAll('.line-numbers-rows')
      .forEach((row) => row.remove());
    const text = source.textContent.replace(/\n$/, '');
    const finish = (label) => {
      copy.textContent = label;
      clearTimeout(copiedTimer);
      copiedTimer = setTimeout(() => {
        copy.textContent = t('code.copy', 'Copy');
      }, 1500);
    };
    const fallback = () => {
      const area = document.createElement('textarea');
      area.value = text;
      area.setAttribute('readonly', '');
      area.style.position = 'fixed';
      area.style.opacity = '0';
      document.body.appendChild(area);
      area.select();
      const ok = document.execCommand('copy');
      area.remove();
      if (!ok) throw new Error('copy');
    };
    const write = navigator.clipboard
      ? navigator.clipboard.writeText(text).catch(fallback)
      : Promise.resolve().then(fallback);
    write.then(() => finish(t('code.copied', 'Copied'))).catch(() => finish(t('code.failed', 'Failed')));
  });
  header.appendChild(copy);

  // Place the block inside its wrapper.
  pre.parentNode.insertBefore(wrapper, pre);
  wrapper.append(header, pre, more);
});

// Fold article sections below their headings
const postContent = document.querySelector('.post-content');

if (postContent) {
  const headings = [...postContent.querySelectorAll('h1, h2')].reverse();
  headings.forEach((heading) => {
    if (heading.closest('.footnotes')) return;
    const stop = heading.tagName === 'H1' ? ['H1'] : ['H1', 'H2'];
    const nodes = [];
    let sibling = heading.nextElementSibling;
    while (
      sibling &&
      !stop.includes(sibling.tagName) &&
      !sibling.classList.contains('footnotes')
    ) {
      const next = sibling.nextElementSibling;
      nodes.push(sibling);
      sibling = next;
    }

    if (!nodes.length) return;

    const mark = document.createElement('button');
    mark.type = 'button';
    mark.className = 'heading-mark';
    mark.textContent = heading.tagName === 'H1' ? '#' : '##';
    heading.insertBefore(mark, heading.firstChild);

    const fold = document.createElement('div');
    const inner = document.createElement('div');
    const more = document.createElement('div');
    fold.className = 'heading-fold';
    inner.className = 'heading-fold__inner';
    more.className = 'heading-fold__more';
    more.setAttribute('aria-hidden', 'true');
    more.textContent = '···';
    nodes.forEach((node) => inner.appendChild(node));
    fold.append(inner, more);
    heading.after(fold);
    mark.setAttribute('aria-expanded', 'true');
    const setFolded = (folded) => {
      fold.classList.toggle('is-folded', folded);
      mark.setAttribute('aria-expanded', folded ? 'false' : 'true');
      const label = folded ? t('fold.show', 'Show this section') : t('fold.fold', 'Fold this section');
      mark.setAttribute('aria-label', label);
      mark.title = label;
    };
    setFolded(false);
    mark.addEventListener('click', (event) => {
      event.preventDefault();
      setFolded(!fold.classList.contains('is-folded'));
    });
    more.addEventListener('click', () => setFolded(false));
  });

  postContent.querySelectorAll('.headerlink').forEach((link) => {
    link.tabIndex = -1;
    link.setAttribute('aria-hidden', 'true');
  });

  postContent.querySelectorAll('li input[type="checkbox"]').forEach((box) => {
    if (box.getAttribute('aria-label') || box.labels?.length) return;
    const item = box.closest('li');
    const label = item ? item.textContent.replace(/\s+/g, ' ').trim() : '';
    if (label) box.setAttribute('aria-label', label);
  });
}

function syncCommentTheme(mode) {
  const theme = mode === 'night' ? 'noborder_dark' : 'noborder_light';
  document.querySelectorAll('iframe.giscus-frame').forEach((frame) => {
    // about:blank is still this page's origin. postMessage to giscus.app throws until the widget navigates.
    if (!frame.contentWindow || frame.contentDocument) return;
    frame.contentWindow.postMessage(
      { giscus: { setConfig: { theme: theme } } },
      'https://giscus.app',
    );
  });
}

const commentRoot = document.querySelector('.post-comments');
if (commentRoot) {
  commentRoot.addEventListener(
    'load',
    (event) => {
      const frame = event.target;
      if (!frame || frame.tagName !== 'IFRAME') return;
      syncCommentTheme(document.documentElement.getAttribute('data-mode') || 'read');
    },
    true,
  );
}

// Display mode
const modeToggle = document.querySelector('.mode-toggle');

if (modeToggle) {
  const modes = ['night', 'read', 'day'];
  const labels = {
    night: t('mode.night', 'Display mode: night'),
    read: t('mode.read', 'Display mode: read'),
    day: t('mode.day', 'Display mode: day'),
  };
  const applyMode = (mode, persist) => {
    document.documentElement.setAttribute('data-mode', mode);
    document.documentElement.classList.toggle('dark-theme', mode === 'night');
    syncCommentTheme(mode);
    modeToggle.setAttribute('aria-label', labels[mode]);
    document.querySelectorAll('.home-mode').forEach((button) => {
      button.setAttribute(
        'aria-pressed',
        button.dataset.mode === mode ? 'true' : 'false',
      );
    });
    if (!persist) return;
    try {
      localStorage.setItem('fuisun-mode', mode);
    } catch {
      // Storage may be blocked by the browser.
    }
  };
  applyMode(
    document.documentElement.getAttribute('data-mode') || 'read',
    false,
  );
  modeToggle.addEventListener('click', () => {
    const current =
      document.documentElement.getAttribute('data-mode') || 'read';
    const index = modes.indexOf(current);
    applyMode(modes[(index + 1) % modes.length], true);
  });
  document.querySelectorAll('.home-mode').forEach((button) => {
    button.addEventListener('click', () => {
      applyMode(button.dataset.mode, true);
    });
  });
}

const searchDialog = document.querySelector('.search');
const searchToggle = document.querySelector('.search-toggle');

if (searchDialog && searchToggle) {
  const input = searchDialog.querySelector('.search__input');
  const status = searchDialog.querySelector('.search__status');
  const results = searchDialog.querySelector('.search__results');
  const backdrop = searchDialog.querySelector('.search__backdrop');
  backdrop.tabIndex = -1;
  let indexPromise = null;

  const loadIndex = () => {
    if (!indexPromise) {
      indexPromise = fetch(searchDialog.dataset.index)
        .then((response) => {
          if (!response.ok) throw new Error(String(response.status));
          return response.json();
        })
        .catch((error) => {
          indexPromise = null;
          throw error;
        });
    }
    return indexPromise;
  };

  const plain = (value) => {
    let text = String(value || '');
    const box = document.createElement('div');
    for (let pass = 0; pass < 3; pass += 1) {
      box.innerHTML = text;
      const next = box.textContent || '';
      if (next === text) break;
      text = next;
    }
    return text.replace(/\s+/g, ' ').trim();
  };

  const snippet = (content, query) => {
    const text = plain(content);
    const at = text.toLowerCase().indexOf(query.toLowerCase());
    const start = at < 0 ? 0 : Math.max(0, at - 40);
    const end = Math.min(text.length, (at < 0 ? 0 : at) + query.length + 80);
    const slice = text.slice(start, end);
    return (start > 0 ? '…' : '') + slice + (end < text.length ? '…' : '');
  };

  const renderSearch = async () => {
    const query = input.value.trim();
    results.replaceChildren();
    if (!query) {
      status.hidden = true;
      return;
    }
    let posts;
    try {
      posts = await loadIndex();
    } catch (e) {
      status.hidden = false;
      status.textContent = t('search.unavailable', 'Search unavailable');
      return;
    }
    const needle = query.toLowerCase();
    const hits = (Array.isArray(posts) ? posts : [])
      .filter((post) => {
        const title = String(post.title || '').toLowerCase();
        const content = plain(post.content).toLowerCase();
        return title.includes(needle) || content.includes(needle);
      })
      .slice(0, 8);
    if (!hits.length) {
      status.hidden = false;
      status.replaceChildren();
      status.append(document.createTextNode(t('search.no_results', 'No results') + ' '));
      const browse = document.createElement('a');
      browse.href = searchDialog.dataset.archives || '/archives/';
      browse.textContent = t('search.browse_archives', 'Browse archives');
      status.append(browse);
      return;
    }
    status.hidden = true;
    hits.forEach((post) => {
      const item = document.createElement('li');
      const link = document.createElement('a');
      link.className = 'search__hit';
      link.href = post.url || '#';
      const title = document.createElement('div');
      title.className = 'search__title';
      title.textContent = post.title || post.url || t('search.untitled', 'Untitled');
      const text = document.createElement('div');
      text.className = 'search__snippet';
      text.textContent = snippet(post.content, query);
      link.append(title, text);
      item.append(link);
      results.append(item);
    });
  };

  const openSearch = () => {
    searchDialog.hidden = false;
    searchToggle.setAttribute('aria-expanded', 'true');
    document
      .querySelectorAll('.site-header, .site-main, .site-footer')
      .forEach((element) => {
        element.inert = true;
      });
    input.focus();
  };

  const closeSearch = () => {
    searchDialog.hidden = true;
    searchToggle.setAttribute('aria-expanded', 'false');
    document
      .querySelectorAll('.site-header, .site-main, .site-footer')
      .forEach((element) => {
        element.inert = false;
      });
    searchToggle.focus();
  };

  searchToggle.addEventListener('click', () => {
    if (searchDialog.hidden) openSearch();
    else closeSearch();
  });
  backdrop.addEventListener('click', closeSearch);
  input.addEventListener('input', () => {
    renderSearch();
  });
  input.addEventListener('keydown', (event) => {
    if (event.key !== 'Enter') return;
    const first = results.querySelector('a');
    if (first) first.click();
  });
  document.addEventListener('keydown', (event) => {
    if (event.key === 'Tab' && !searchDialog.hidden) {
      const focusable = [
        ...searchDialog.querySelectorAll('input, a, button'),
      ].filter((element) => !element.hidden && element.offsetParent !== null);
      if (!focusable.length) return;
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
      return;
    }
    if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k') {
      event.preventDefault();
      openSearch();
      return;
    }
    if (event.key === 'Escape' && !searchDialog.hidden) closeSearch();
  });
}

const markExternalLinks = () => {
  document.querySelectorAll('a[href]').forEach((link) => {
    let url;
    try {
      url = new URL(link.href, location.href);
    } catch (error) {
      return;
    }
    if (url.protocol !== 'http:' && url.protocol !== 'https:') return;
    if (url.hostname === location.hostname) return;
    const note =
      link.getAttribute('target') === '_blank'
        ? t('link.new_tab', 'opens in a new tab')
        : t('link.external', 'external');
    const label = link.getAttribute('aria-label');
    if (label) {
      if (!label.includes(note)) link.setAttribute('aria-label', `${label}, ${note}`);
    } else if (!link.querySelector('.external-note')) {
      const hidden = document.createElement('span');
      hidden.className = 'sr-only external-note';
      hidden.textContent = ` (${note})`;
      link.append(hidden);
    }
    if (link.querySelector('.external-mark, svg, iconify-icon')) return;
    const mark = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    mark.setAttribute('class', 'external-mark');
    mark.setAttribute('viewBox', '0 0 12 12');
    mark.setAttribute('aria-hidden', 'true');
    const box = document.createElementNS('http://www.w3.org/2000/svg', 'path');
    box.setAttribute('d', 'M4.6 3.4H2.4v6.2h6.2V7.4');
    box.setAttribute('fill', 'none');
    box.setAttribute('stroke', 'currentColor');
    box.setAttribute('stroke-width', '1.3');
    box.setAttribute('stroke-linecap', 'round');
    box.setAttribute('stroke-linejoin', 'round');
    const arrow = document.createElementNS('http://www.w3.org/2000/svg', 'path');
    arrow.setAttribute('d', 'M6.4 5.6 10 2M7.1 2H10v2.9');
    arrow.setAttribute('fill', 'none');
    arrow.setAttribute('stroke', 'currentColor');
    arrow.setAttribute('stroke-width', '1.3');
    arrow.setAttribute('stroke-linecap', 'round');
    arrow.setAttribute('stroke-linejoin', 'round');
    mark.append(box, arrow);
    const noteNode = link.querySelector('.external-note');
    if (noteNode) link.insertBefore(mark, noteNode);
    else link.append(mark);
  });
};

markExternalLinks();

const nameMath = (root) => {
  root.querySelectorAll('mjx-container').forEach((math) => {
    const latexNode = math.querySelector('[data-latex]');
    const latex = latexNode && latexNode.getAttribute('data-latex');
    if (latex && !math.querySelector('.sr-only')) {
      const name = document.createElement('span');
      name.className = 'sr-only';
      name.textContent = latex;
      math.append(name);
      math.querySelectorAll('svg').forEach((svg) => {
        svg.setAttribute('aria-hidden', 'true');
      });
    }
    if (math.getAttribute('display') === 'true') return;
    if (math.parentElement && math.parentElement.classList.contains('math-glue')) return;
    const next = math.nextSibling;
    if (!next || next.nodeType !== Node.TEXT_NODE) return;
    const match = /^([.,;:!?]+)/.exec(next.textContent || '');
    if (!match) return;
    const wrap = document.createElement('span');
    wrap.className = 'math-glue';
    math.before(wrap);
    wrap.append(math);
    wrap.append(document.createTextNode(match[1]));
    next.textContent = next.textContent.slice(match[1].length);
  });
};

const footnoteContent = document.querySelector('.post-content');
if (footnoteContent) nameMath(footnoteContent);
const footnoteList = footnoteContent && footnoteContent.querySelector('.footnotes');

if (footnoteContent && footnoteList) {
  document.documentElement.classList.add('has-inline-notes');
  footnoteContent.querySelectorAll('a[data-footnote-ref]').forEach((link) => {
    link.addEventListener('click', (event) => {
      event.preventDefault();
      const id = decodeURIComponent((link.getAttribute('href') || '').slice(1));
      const item = id ? document.getElementById(id) : null;
      const host = link.closest('p') || link.parentElement;
      if (!item || !host) return;
      const current = host.nextElementSibling;
      if (
        current &&
        current.classList.contains('footnote-inline') &&
        current.dataset.for === id
      ) {
        current.remove();
        return;
      }
      const note = document.createElement('div');
      note.className = 'footnote-inline';
      note.dataset.for = id;
      note.innerHTML = item.innerHTML;
      note.querySelectorAll('[data-footnote-backref]').forEach((back) => {
        back.remove();
      });
      host.insertAdjacentElement('afterend', note);
    });
  });
}

document.querySelectorAll('button.post-header__date.is-updated').forEach((button) => {
  const note = button.querySelector('.post-header__updated');
  button.addEventListener('click', () => {
    const open = button.getAttribute('aria-expanded') === 'true';
    button.setAttribute('aria-expanded', open ? 'false' : 'true');
    if (note) note.hidden = open;
  });
});
