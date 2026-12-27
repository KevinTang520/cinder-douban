var LineTW = {
  id: "line-webtoon-zh-hant", name: "LINE WEBTOON 繁中", version: "1.0.0",
  icon: "images-outline", description: "搜索繁体中文漫画，浏览公开目录并在线阅读。",
  contentType: "manga", contentTypes: ["manga", "comic"],
  capabilities: { search: true, manga: true, discover: false, download: false, resolve: false },
  base: "https://www.webtoons.com/zh-hant/",
  text(n) { return n ? n.text().replace(/\s+/g, " ").trim() : ""; },
  attr(n,k) { return n && n.attr(k) || ""; },
  link(n) {
    var u = this.attr(n,"href").replace(/&amp;/g,"&");
    if (u.indexOf("/zh-hant/") === 0) u = "https://www.webtoons.com" + u;
    return u.indexOf(this.base) === 0 ? u : "";
  },
  async fetch(url) {
    if (String(url).indexOf(this.base) !== 0) throw Error("无效的漫画链接");
    var r = await cinder.fetch(url,{timeout:25000,headers:{Accept:"text/html",Referer:this.base}});
    if (r.status >= 400 || !r.data) throw Error("WEBTOON 请求失败 " + r.status);
    return r.data;
  },
  async search(query,page) {
    var q = String(query || "").trim();
    if (!q) return [];
    var p = Math.max(1,Math.floor(Number(page)||1));
    var url = this.base+"search?keyword="+encodeURIComponent(q)+(p>1?"&page="+p:"");
    var doc = cinder.parseHTML(await this.fetch(url));
    var links = doc.querySelectorAll("a._card_item"), out = [], seen = {};
    for (var a of links) {
      var id = this.link(a), title = this.text(a.querySelector(".title"));
      if (!title || !/\/list\?title_no=\d+/.test(id) || seen[id]) continue;
      seen[id] = true;
      out.push({id:id,url:id,title:title,author:this.text(a.querySelector(".author")),
        cover:this.attr(a.querySelector("img"),"src"),coverHeaders:{Referer:this.base},
        source:this.name,format:"manga",contentType:"manga"});
    }
    return out;
  },
  async getMangaDetails(id) {
    var doc = cinder.parseHTML(await this.fetch(id));
    var meta = k => this.attr(doc.querySelector('meta[property="og:'+k+'"]'),"content");
    return {id:id,url:id,title:this.text(doc.querySelector("h1.subj")) || meta("title"),
      author:this.text(doc.querySelector(".author_area")).replace(/作家資訊.*$/,"").trim(),
      description:meta("description"),cover:meta("image"),coverHeaders:{Referer:id}};
  },
  async getChapters(id) {
    var doc = cinder.parseHTML(await this.fetch(id));
    var first = this.link(doc.querySelector("#_btnEpisode")) || this.link(doc.querySelector("li._episodeItem a"));
    if (!first || first.indexOf("/viewer?") < 0) throw Error("未找到公开阅读入口，请在原站确认作品状态。");
    // The viewer contains the full episode picker, including earlier seasons.
    var html = await this.fetch(first), out = [], seen = {};
    var re = /<li\b[^>]*data-episode-no="(\d+)"[^>]*>([\s\S]*?)<\/li>/gi, m;
    while ((m = re.exec(html))) {
      var number = Number(m[1]);
      if (seen[number]) continue;
      var href = /<a\b[^>]*href="([^"]+)"/i.exec(m[2]);
      var u = href && href[1].replace(/&amp;/g,"&");
      if (!u || !u.startsWith(this.base) || !/\/viewer\?.*episode_no=\d+/.test(u)) continue;
      var label = /<span class="subj">([\s\S]*?)<\/span>/i.exec(m[2]);
      out.push({id:u,url:u,title:label ? cinder.normalizeText(label[1]) : "第 "+number+" 話",chapterNumber:number});
      seen[number] = true;
    }
    if (!out.length) throw Error("未取得 WEBTOON 公开目录，请检查原站访问限制。");
    return out.sort((a,b)=>a.chapterNumber-b.chapterNumber);
  },
  async getPages(id) {
    var html = await this.fetch(id), out = [], m;
    var re = /<img\b[^>]*class="[^"]*\b_images\b[^"]*"[^>]*>/gi;
    while ((m = re.exec(html))) {
      var src = /\bdata-url="([^"]+)"/i.exec(m[0]) || /\bsrc="([^"]+)"/i.exec(m[0]);
      if (src && /^https:\/\/[\w.-]+\.pstatic\.net\//i.test(src[1]))
        out.push({url:src[1].replace(/&amp;/g,"&"),headers:{Referer:id}});
    }
    if (!out.length) throw Error("本话没有公开图片，请到原站查看。");
    return out;
  }
};
LineTW.getBookDetails = LineTW.getMangaDetails;
__cinderExport = LineTW;
