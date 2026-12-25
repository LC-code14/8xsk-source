/**
 * HentaiPark 0.17.5 site plugin: 八叉书库 (8xsk.com)
 *
 * Site pages observed:
 *   Search:  /modules/art
 *   Detail:  /book/{bookId}
 *   Chapter: /read/{bookId}/{chapterId}
 *
 * The site requires a logged-in account. Sign in through the in-app site
 * browser so HentaiPark can synchronize the site's own cookies.
 */
Park.register({
  key: '8xsk',
  name: '八叉书库',
  version: '1.0.0',
  minAppVersion: '0.17.5',
  type: 'novel',
  category: 'novel',
  description: '八叉书库小说阅读',
  homepage: 'https://8xsk.com/',
  domains: ['8xsk.com'],
  linkPatterns: [
    '8xsk\\.com/book/(\\d+)',
    '8xsk\\.com/read/(\\d+)/(\\d+)'
  ],
  idPattern: '^\\d+$',
  browseLayout: 'list',
  defaultFeed: 'latest',
  searchHint: '输入小说名称或关键词',
  network: { mode: 'auto' },
  imageHeaders: { Referer: 'https://8xsk.com/' },

  account: {
    type: 'cookies',
    title: '八叉书库账号',
    hint: '本站需要登录。点击网页登录，在八叉书库登录后返回应用。',
    required: true,
    loginUrl: 'https://8xsk.com/',
    cookieUrl: 'https://8xsk.com/'
  },

  feeds: [
    { key: 'latest', label: '最新入库' },
    { key: 'ranking', label: '排行榜' },
    { key: 'score', label: '评分榜' },
    { key: 'categories', label: '分类', options: [
      { key: 'category', label: '小说分类', type: 'select', default: '1', values: [
        { value: '1', label: '玄幻奇幻' }, { value: '2', label: '都市青春' },
        { value: '3', label: '武侠仙侠' }, { value: '4', label: '历史军事' },
        { value: '5', label: '女生言情' }, { value: '6', label: '网游竞技' },
        { value: '7', label: '都市激情' }, { value: '8', label: '综合其他' },
        { value: '9', label: '科幻灵异' }, { value: '10', label: '扒灰乱伦' },
        { value: '11', label: '情色武侠' }, { value: '12', label: '绿帽情怀' },
        { value: '13', label: '混乱修仙' }, { value: '14', label: '调教养成' },
        { value: '15', label: '古代言情' }, { value: '16', label: '校园青春' },
        { value: '17', label: '系统穿越' }, { value: '18', label: '动漫同人' },
        { value: '19', label: '末世异能' }
      ] }
    ] }
  ],

  // -------------------------- shared helpers --------------------------

  _base: 'https://8xsk.com',

  _cleanText(value) {
    return String(value || '')
      .replace(/[\u00a0\u3000]/g, ' ')
      .replace(/[ \t\r\n]+/g, ' ')
      .trim();
  },

  _abs(value, base) {
    if (!value) return '';
    try {
      const u = new URL(value, base || this._base + '/');
      if (u.protocol !== 'https:' || !/(^|\.)8xsk\.com$/i.test(u.hostname)) return '';
      return u.href;
    } catch (_) {
      return '';
    }
  },

  _idFromUrl(value) {
    const s = String(value || '');
    let m = s.match(/\/book\/(\d+)(?:\.html?)?(?:[/?#]|$)/i);
    if (m) return m[1];
    m = s.match(/\/read\/(\d+)\/\d+(?:[/?#]|$)/i);
    return m ? m[1] : '';
  },

  _chapterFromUrl(value, bookId) {
    const m = String(value || '').match(/\/read\/(\d+)\/(\d+)(?:[/?#]|$)/i);
    return m && (!bookId || m[1] === String(bookId)) ? m[2] : '';
  },

  _text(node) {
    if (!node) return '';
    try { return this._cleanText(Park.html.text(node)); }
    catch (_) { return this._cleanText(node.textContent || ''); }
  },

  _firstText(doc, selectors) {
    for (const selector of selectors) {
      const node = doc.querySelector(selector);
      const value = this._text(node);
      if (value) return value;
    }
    return '';
  },

  _findNext(doc, currentPage) {
    const links = [...doc.querySelectorAll('a[href]')];
    for (const a of links) {
      const label = this._text(a);
      const rel = String(a.getAttribute('rel') || '').toLowerCase();
      if (rel === 'next' || /^(下一页|下页|›|»|下一章)$/i.test(label)) {
        return this._abs(a.getAttribute('href'), doc.baseURI);
      }
    }
    for (const a of links) {
      const href = a.getAttribute('href') || '';
      const m = href.match(/[?&](?:page|p)=(\d+)/i);
      if (m && Number(m[1]) > Number(currentPage || 1)) {
        return this._abs(href, doc.baseURI);
      }
    }
    return '';
  },

  _bookCard(anchor, doc) {
    const href = anchor.getAttribute('href') || '';
    const id = this._idFromUrl(href);
    if (!id) return null;

    let card = anchor;
    for (let i = 0; i < 5 && card.parentElement; i++) {
      const text = this._text(card);
      if (text.length > 20 || card.querySelector('img')) break;
      card = card.parentElement;
    }

    const title = this._text(anchor) ||
      this._firstText(card, ['.title', '.book-title', 'h2', 'h3', 'h4']);
    if (!title) return null;

    const img = card.querySelector('img');
    let cover = '';
    if (img) {
      cover = this._abs(
        img.getAttribute('data-src') ||
        img.getAttribute('data-original') ||
        img.getAttribute('src'),
        doc.baseURI
      );
    }

    let subtitle = '';
    const snippets = [...card.querySelectorAll('p, .intro, .description, .desc, .summary')];
    if (snippets.length) subtitle = this._text(snippets[0]);
    if (!subtitle) {
      const all = this._text(card);
      subtitle = all.startsWith(title) ? all.slice(title.length).trim() : '';
    }

    return {
      id,
      title,
      cover,
      mediaKind: 'novel',
      language: 'zh',
      authors: [],
      subtitle: subtitle.slice(0, 500),
      category: '',
      tags: [],
      uploaded: ''
    };
  },

  _items(doc) {
    const seen = new Set();
    const items = [];
    for (const a of doc.querySelectorAll('a[href*="/book/"], a[href*="/read/"]')) {
      const item = this._bookCard(a, doc);
      if (!item || seen.has(item.id)) continue;
      seen.add(item.id);
      items.push(item);
    }
    return items;
  },

  async _getDoc(url) {
    const safe = this._abs(url);
    if (!safe) throw new Error('无效的八叉书库页面地址');
    const html = await this.http.text(safe);
    return Park.html.parse(html);
  },

  async _homeDoc() {
    return await this._getDoc(this._base + '/');
  },

  _navUrl(doc, labels) {
    const wanted = labels.map(x => x.toLowerCase());
    for (const a of doc.querySelectorAll('a[href]')) {
      const label = this._text(a).toLowerCase();
      if (!label) continue;
      if (wanted.some(x => label === x || label.includes(x))) {
        const url = this._abs(a.getAttribute('href'), doc.baseURI);
        if (url) return url;
      }
    }
    return '';
  },

  _withPage(url, page) {
    try {
      const u = new URL(url);
      if (page > 1) u.searchParams.set('page', String(page));
      else u.searchParams.delete('page');
      return u.href;
    } catch (_) {
      return url;
    }
  },

  async feed(key, { page = 1, options = {} } = {}) {
    const home = await this._homeDoc();
    const routes = {
      latest: this._base + '/modules/article/index.php',
      ranking: this._base + '/modules/article/top.php',
      score: this._base + '/top/rating_rank.php'
    };

    let url = routes[key] || '';
    if (key === 'categories') {
      const categoryId = String(options.category || '1').match(/^\d+$/)?.[0] || '1';
      url = this._base + '/sort/' + categoryId + '/' + page + '.html';
    } else {
      if (!url) url = this._base + '/';
      url = this._withPage(url, page);
    }

    const doc = (key === 'latest' && page === 1 && !this._navUrl(home, ['全本', '书库']))
      ? home
      : await this._getDoc(url);

    return {
      items: this._items(doc),
      page,
      hasNext: !!this._findNext(doc, page)
    };
  },

  // Search forms on the site are discovered from the live home page rather
  // than assuming a hard-coded query parameter name.
  async search({ keyword, page = 1 } = {}) {
    const query = this._cleanText(keyword);
    if (!query) return { items: [], page: 1, hasNext: false };

    const home = await this._homeDoc();
    let form = null;
    for (const f of home.querySelectorAll('form')) {
      if (f.querySelector('input[type="search"], input[name*="search" i], input[name*="key" i], input[name*="word" i], input[name*="name" i], input:not([type]), input[type="text"]')) {
        form = f;
        break;
      }
    }

    let doc;
    if (form) {
      const action = this._abs(form.getAttribute('action') || '/', home.baseURI) || this._base + '/';
      const fields = {};
      let queryField = '';
      for (const input of form.querySelectorAll('input[name]')) {
        const name = input.getAttribute('name');
        const type = (input.getAttribute('type') || 'text').toLowerCase();
        if (!name || ['submit', 'button', 'image', 'file'].includes(type)) continue;
        if (type === 'hidden') fields[name] = input.getAttribute('value') || '';
        else if (!queryField && ['text', 'search', ''].includes(type)) queryField = name;
      }
      if (!queryField) queryField = 'keyword';
      fields[queryField] = query;
      if (page > 1) fields.page = String(page);

      const method = String(form.getAttribute('method') || 'get').toLowerCase();
      if (method === 'post') {
        const response = await this.http.request({
          method: 'POST',
          url: action,
          form: fields,
          timeout: 20000,
          readOnly: true
        });
        doc = Park.html.parse(response.body || '');
      } else {
        const u = new URL(action);
        for (const [k, v] of Object.entries(fields)) u.searchParams.set(k, String(v));
        doc = await this._getDoc(u.href);
      }
    } else {
      // The observed result page is /modules/art. Try the common site search
      // endpoint and query names used by PHP novel libraries.
      const u = new URL(this._base + '/modules/art');
      u.searchParams.set('keyword', query);
      if (page > 1) u.searchParams.set('page', String(page));
      doc = await this._getDoc(u.href);
    }

    return {
      items: this._items(doc),
      page,
      hasNext: !!this._findNext(doc, page)
    };
  },

  async detail(id) {
    const bookId = String(id || '').match(/^\d+$/)?.[0];
    if (!bookId) throw new Error('无效的小说编号');

    const url = this._base + '/book/' + bookId;
    const doc = await this._getDoc(url);

    const title = this._firstText(doc, [
      'h1', '.book-title', '.title', '.info h2', '.bookinfo h2',
      'meta[property="og:title"]'
    ]) || this._cleanText(doc.title).replace(/[-_|].*$/, '');

    const description = this._firstText(doc, [
      '.intro', '.description', '.book-intro', '.summary',
      '#intro', '#description', '.bookinfo .desc'
    ]);

    const chapters = [];
    const chapterSeen = new Set();
    for (const a of doc.querySelectorAll('a[href*="/read/' + bookId + '/"]')) {
      const chapterId = this._chapterFromUrl(a.getAttribute('href'), bookId);
      const chapterTitle = this._text(a);
      if (!chapterId || !chapterTitle || chapterSeen.has(chapterId)) continue;
      chapterSeen.add(chapterId);
      chapters.push({ id: chapterId, title: chapterTitle });
    }

    // Some themes use a separate catalogue page.
    if (!chapters.length) {
      for (const a of doc.querySelectorAll('a[href*="/book/"]')) {
        const href = a.getAttribute('href') || '';
        if (!/\/book\/\d+\/?$/.test(href) && !/\/book\/\d+\.html?$/i.test(href)) continue;
        const text = this._text(a);
        if (/目录|章节|查看全部/.test(text)) {
          const catalogUrl = this._abs(href, doc.baseURI);
          if (catalogUrl && catalogUrl !== url) {
            const catalog = await this._getDoc(catalogUrl);
            for (const ca of catalog.querySelectorAll('a[href*="/read/' + bookId + '/"]')) {
              const cid = this._chapterFromUrl(ca.getAttribute('href'), bookId);
              const ct = this._text(ca);
              if (cid && ct && !chapterSeen.has(cid)) {
                chapterSeen.add(cid);
                chapters.push({ id: cid, title: ct });
              }
            }
          }
        }
      }
    }

    const coverNode = doc.querySelector(
      '.book-cover img, .cover img, .bookinfo img, .book-info img, img'
    );
    const cover = coverNode ? this._abs(
      coverNode.getAttribute('data-src') ||
      coverNode.getAttribute('data-original') ||
      coverNode.getAttribute('src'),
      doc.baseURI
    ) : '';

    const author = this._firstText(doc, ['.author', '.book-author', '[class*="author"]']);
    const category = this._firstText(doc, ['.category', '.book-category', '[class*="category"]']);

    return {
      id: bookId,
      title,
      cover,
      mediaKind: 'novel',
      language: 'zh',
      authors: author ? [author.replace(/^作者[:：]\s*/, '')] : [],
      subtitle: description,
      description,
      category: category.replace(/^分类[:：]\s*/, ''),
      tags: [],
      uploaded: '',
      url,
      chapters: chapters.length ? chapters : null,
      singleChapterId: chapters.length ? undefined : '1'
    };
  },

  _isAdText(text) {
    const s = this._cleanText(text).toLowerCase();
    if (!s) return true;
    return /糖心短剧|黄果短剧|mama短剧|哔咔漫画|国漫风月录|我踏马全都要|本站发布页|广告|推广|赞助|最新网址|点击下载|扫码关注|www\./i.test(s);
  },

  _extractParagraphs(doc) {
    const selectors = [
      '#content', '#chapter-content', '#read-content',
      '.read-content', '.chapter-content', '.book-content',
      '.novel-content', '.readtext', '.read_txt', '.txt',
      '.content', '.article-content', '.article', 'main'
    ];

    const candidates = [];
    for (const selector of selectors) {
      for (const node of doc.querySelectorAll(selector)) {
        let text = this._text(node);
        if (text.length < 80) continue;
        const links = node.querySelectorAll('a').length;
        const ps = node.querySelectorAll('p, .content p, div');
        candidates.push({ node, text, score: text.length - links * 80 + Math.min(ps.length, 100) * 3 });
      }
    }

    // Pick the densest plausible article container, not the entire page.
    candidates.sort((a, b) => b.score - a.score);
    let root = candidates.length ? candidates[0].node : null;

    if (!root) {
      // Fallback: choose the largest block with substantial text and few links.
      for (const node of doc.querySelectorAll('div, article, section')) {
        const text = this._text(node);
        if (text.length < 150) continue;
        const links = node.querySelectorAll('a').length;
        const score = text.length - links * 100;
        if (!root || score > this._text(root).length - root.querySelectorAll('a').length * 100) root = node;
      }
    }
    if (!root) root = doc.body;

    let paragraphs = [];
    try { paragraphs = Park.html.paragraphs(root); } catch (_) {}

    if (!Array.isArray(paragraphs) || !paragraphs.length) {
      paragraphs = [...root.querySelectorAll('p')].map(p => this._text(p));
    }
    if (!paragraphs.length) {
      paragraphs = String(root.textContent || '')
        .split(/\n+/)
        .map(s => this._cleanText(s));
    }

    return paragraphs
      .map(s => this._cleanText(s))
      .filter(s => s.length > 0 && !this._isAdText(s))
      .filter(s => !/^(上一章|返回目录|下一章|首页|目录|书评)$/.test(s))
      .filter(s => !/^hgame\s*[:：]/i.test(s));
  },

  async textChapter(id, chapterId) {
    const bookId = String(id || '').match(/^\d+$/)?.[0];
    const cid = String(chapterId || '').match(/^\d+$/)?.[0];
    if (!bookId || !cid) throw new Error('无效的章节编号');

    const url = this._base + '/read/' + bookId + '/' + cid;
    const doc = await this._getDoc(url);

    const title = this._firstText(doc, [
      'h1', 'h2', '.chapter-title', '.read-title',
      '.title', '.book-title'
    ]) || this._cleanText(doc.title);

    const paragraphs = this._extractParagraphs(doc);
    if (!paragraphs.length) {
      throw new Error('未能提取章节正文，请确认已登录并检查原站页面结构');
    }

    return { title, paragraphs };
  }
});
