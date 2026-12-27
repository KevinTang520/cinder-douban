var Douban = {
  id: "douban-top250",
  name: "豆瓣读书 Top 250",
  version: "1.0.0",
  icon: "library-outline",
  description: "按排名浏览豆瓣读书 Top 250，按书名或作者搜索首页与已缓存页面。仅提供书目信息。",
  contentType: "books",
  capabilities: { search: true, discover: true, download: false, resolve: false, manga: false },
  cache: {},
  pending: {}
};

Douban.getDiscoverSections = async function () {
  return [{ id: "top250", title: this.name, type: "popular" }];
};

Douban.parse = function (html, offset) {
  var rows = cinder.parseHTML(html).querySelectorAll("tr.item");
  var items = [];
  function text(node) {
    return node ? node.text().replace(/\s+/g, " ").trim() : "";
  }
  for (var i = 0; i < rows.length; i++) {
    var row = rows[i], link = row.querySelector(".pl2 a");
    var match = link && /^https:\/\/book\.douban\.com\/subject\/(\d+)\//.exec(link.attr("href"));
    var title = link && (link.attr("title") || text(link));
    if (!match || !title) continue;
    var info = text(row.querySelector("p.pl"));
    var score = text(row.querySelector(".rating_nums"));
    var image = row.querySelector("a.nbg img");
    var cover = image && image.attr("src");
    var url = "https://book.douban.com/subject/" + match[1] + "/";
    var rank = "豆瓣读书 Top 250 · 第 " + (offset + i + 1) + " 名";
    items.push({
      id: "douban-" + match[1], title: title.trim(), url: url,
      source: this.name, contentType: "books",
      author: info.split(/\s+\/\s+/)[0],
      cover: /^https:\/\/img\d*\.doubanio\.com\//.test(cover) ? cover : undefined,
      description: [rank + (score ? " · " + score + " 分" : ""), info,
        text(row.querySelector(".inq")), url].filter(Boolean).join("\n")
    });
  }
  if (!items.length) throw new Error("未识别到豆瓣榜单，请检查访问限制或网页结构。");
  return items;
};

Douban.read = async function (page) {
  var key = "top250-v1-" + page;
  var data = this.cache[page];
  if (!data && cinder.store) {
    try { data = JSON.parse(await cinder.store.get(key)); } catch (_) {}
  }
  if (data && Array.isArray(data.items) && Date.now() - data.time < 86400000) {
    this.cache[page] = data;
    return data.items;
  }
  return [];
};

Douban.load = async function (page) {
  var cached = await this.read(page);
  if (cached.length) return cached;
  var offset = (page - 1) * 25;
  var res = await cinder.fetch("https://book.douban.com/top250" + (offset ? "?start=" + offset : ""),
    { timeout: 15000, headers: { Accept: "text/html" } });
  if (res.status >= 400) throw new Error("豆瓣请求失败 HTTP " + res.status);
  var items = this.parse(res.data, offset);
  var data = this.cache[page] = { time: Date.now(), items: items };
  if (cinder.store && cinder.store.set) {
    try { await cinder.store.set("top250-v1-" + page, JSON.stringify(data)); } catch (_) {}
  }
  return items;
};

Douban.getDiscoverItems = async function (section, page) {
  page = Number(page == null ? 1 : page);
  if (section !== "top250" || !(page >= 1 && page <= 10 && page % 1 === 0)) return [];
  if (!this.pending[page]) this.pending[page] = this.load(page);
  try { return await this.pending[page]; }
  finally { delete this.pending[page]; }
};

Douban.search = async function (query, page) {
  var q = String(query || "").trim().toLowerCase();
  if (!q || Number(page || 1) !== 1) return [];
  var found = [], seen = {};
  for (var p = 1; p <= 10; p++) {
    var books = p === 1 ? await this.getDiscoverItems("top250", 1) : await this.read(p);
    books.forEach(function (item) {
      if (!seen[item.id] && (item.title + " " + item.author).toLowerCase().indexOf(q) >= 0) {
        seen[item.id] = true;
        found.push(item);
      }
    });
  }
  return found;
};

__cinderExport = Douban;
