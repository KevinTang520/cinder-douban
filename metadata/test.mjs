import test from "node:test";
import assert from "node:assert/strict";
import {handle} from "./service.mjs";
const url = "https://test.invalid";
const request = path => new Request(url+path);
const wr = {books:[{bookInfo:{title:"三体",author:"刘慈欣",intro:"简介",publisher:"重庆出版社",cover:"https://example.org/a.jpg"}}]};
const db = [{title:"三体",author_name:"刘慈欣",year:"2008",type:"b"}];
const search = (a,b) => handle(request("/search?q=三体"),async u => {
  const data = u.includes("weread.qq.com") ? a : b;
  if (data instanceof Error) throw data;
  return data instanceof Response ? data : Response.json(data);
});
test("一个配置，两个请求，中文和特殊字符只编码一次",async()=>{
  const config = await (await handle(request("/metadata.json"))).json();
  const term = "科幻 + A&B #1";
  const calls = [];
  const r = await handle(new Request(config.search.request.url.replace("{QUERY}",encodeURIComponent(term))),async u=>{
    calls.push(new URL(u));return Response.json(u.includes("weread")?wr:db);
  });
  assert.equal(calls.length,2);
  assert.equal(calls[0].searchParams.get("keyword"),term);
  assert.equal(calls[1].searchParams.get("q"),term);
  const rows = (await r.json())[config.search.response.resultsPath];
  assert.equal(rows.length,1);
  for(const field of Object.values(config.search.response.mapping)) assert.ok(rows[0][field]);
  assert.equal(rows[0].publishedYear,"2008");
});
test("保留不同年份、作者和卷次，过滤非书籍与重复记录",async()=>{
  const other = {...db[0],year:"2020"};
  const r=await search(wr,[...db,...db,other,{...other,author_name:"另一位作者"},{...other,title:"三体Ⅱ"},{...other,type:"a"}]);
  const {results}=await r.json();
  assert.equal(results.length,5);
  assert.equal(results[0].publishedYear,undefined);
  assert.equal(results.at(-1).title,"三体Ⅱ");
});
test("任一来源超时、结构变化或被限流时保留另一站",async()=>{
  for(const [a,b] of [[Error("timeout"),db],[{},db],[wr,new Response("",{status:429})],[wr,new Response("<html>")]]){
    const r=await search(a,b);
    assert.equal(r.status,200);
    assert.equal((await r.json()).results.length,1);
  }
});
test("无结果、输入错误、上游全失败分别处理",async()=>{
  assert.equal((await search({},{})).status,502);
  assert.deepEqual((await (await search({books:[]},[])).json()).results,[]);
  for(const term of ["","a".repeat(129)]) assert.equal((await handle(request("/search?q="+term))).status,400);
  assert.equal((await handle(request("/other"))).status,404);
});
if(process.env.LIVE) test("真实书目搜索",async()=>{
  const get = u=>process.env.ORIGIN?fetch(u):handle(new Request(u));
  const cfg = await (await get((process.env.ORIGIN||url)+"/metadata.json")).json();
  for(const [q,author] of [["三体","刘慈欣"],["活着","余华"],["诡秘之主","爱潜水的乌贼"],["斗破苍穹","天蚕土豆"]]){
    const r = await get(cfg.search.request.url.replace("{QUERY}",encodeURIComponent(q)));
    const {sources,results}=await r.json();
    console.log(q,sources,results.length,results[0]?.title,results[0]?.author);
    assert.ok(sources.weread && sources.douban);
    assert.ok(results.some(b=>b.title.includes(q)&&b.author.includes(author)));
    assert.ok(results.some(b=>b.cover && b.description));
    assert.ok(results.some(b=>b.publishedYear));
  }
});
