const fields = ["title", "author", "cover", "description", "publisher", "publishedYear"];

export function provider(origin) {
  return {
    id: "chinese-books-metadata",
    name: "中文书籍 · 微信读书 + 豆瓣",
    version: "1.0.0",
    description: "同时搜索微信读书和豆瓣读书。搜索词会通过此服务发送给两个站点。",
    icon: "library-outline",
    capabilities: { search: true, discover: false },
    search: {
      request: { method: "GET", url: origin + "/search?q={QUERY}", timeout: 15000,
        headers: { Accept: "application/json" } },
      response: { type: "json", resultsPath: "results",
        mapping: Object.fromEntries(fields.map(k => [k, k])) }
    }
  };
}

const text = v => typeof v === "string" ? v.trim() : "";
const key = v => text(v).normalize("NFKC").toLowerCase().replace(/\s+/gu, "");
function clean(item) {
  return Object.fromEntries(Object.entries(item).filter(([,v]) => v));
}

function parse(source, data) {
  const wr = source === "weread";
  const rows = wr ? data?.books : data;
  if (!Array.isArray(rows)) throw Error("Unexpected response");
  const books = [];
  for (const row of rows) {
    const b = wr ? row?.bookInfo : row;
    if (!b || (!wr && b.type && b.type !== "b")) continue;
    const title = text(b.title), author = text(wr ? b.author : b.author_name);
    if (!title || !author) continue;
    const cover = text(b.cover);
    books.push(wr ? clean({title, author, publisher: text(b.publisher),
      description: text(b.intro), cover: /^https:\/\//i.test(cover) ? cover : ""})
      : clean({title, author, publishedYear: /^\d{4}$/.test(b.year) ? String(b.year) : ""}));
  }
  return books;
}

export function combine(wr, db, q) {
  const signature = b => JSON.stringify([key(b.title), key(b.author)]);
  const unique = list => [...new Map(list.map(b => [JSON.stringify(b), b])).values()];
  const left = unique(wr), right = unique(db);
  const used = new Set();
  // Only attach a year for an unambiguous title/author match.
  for (const b of left) {
    const match = other => signature(other) === signature(b);
    const candidates = right.filter(match);
    if (candidates.length === 1 && left.filter(match).length === 1) {
      if (candidates[0].publishedYear) b.publishedYear = candidates[0].publishedYear;
      used.add(candidates[0]);
    }
  }
  const rest = right.filter(b => !used.has(b)), results = [];
  for (let i=0; i<Math.max(left.length,rest.length); i++) {
    if (left[i]) results.push(left[i]);
    if (rest[i]) results.push(rest[i]);
  }
  const term = key(q);
  const rank = b => key(b.title) === term ? 0 : key(b.title).startsWith(term) ? 1 :
    key(b.title).includes(term) ? 2 : 3;
  return results.sort((a,b) => rank(a)-rank(b));
}

async function query(source, q, fetcher) {
  const base = source === "weread" ? "https://weread.qq.com/web/search/global?keyword=" :
    "https://book.douban.com/j/subject_suggest?q=";
  const r = await fetcher(base + encodeURIComponent(q), {
    headers: {Accept:"application/json"}, redirect:"error", signal:AbortSignal.timeout(8000)
  });
  if (!r.ok) throw Error("Upstream unavailable");
  return parse(source, await r.json());
}

export async function handle(req, fetcher = fetch) {
  const url = new URL(req.url);
  const send = (body, status=200) => Response.json(body, {status, headers:{
    "Cache-Control":"no-store", "Access-Control-Allow-Origin":"*",
    "X-Content-Type-Options":"nosniff"
  }});
  if (req.method !== "GET") return send({error:"GET only"},405);
  if (url.pathname === "/metadata.json") return send(provider(url.origin));
  if (url.pathname !== "/search") return send({error:"Not found"},404);
  const q = (url.searchParams.get("q") || "").trim();
  if (!q || q.length>128) return send({error:"请输入 1 至 128 个字符",results:[]},400);
  const [a,b] = await Promise.allSettled(["weread","douban"].map(s => query(s,q,fetcher)));
  const sources = {weread:a.value?.length ?? null, douban:b.value?.length ?? null};
  if (!a.value && !b.value) return send({error:"两个来源暂时不可用",sources,results:[]},502);
  return send({sources,results:combine(a.value || [], b.value || [],q)});
}

export default { fetch(request) { return handle(request); } };
