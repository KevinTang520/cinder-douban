const test=require("node:test"),assert=require("node:assert/strict"),vm=require("node:vm"),fs=require("node:fs");
const api={warn(){},fetch:async()=>{throw Error("offline")}};
const sandbox={cinder:api};
vm.runInNewContext(fs.readFileSync("chinese-ebooks.js","utf8"),sandbox);
const source=sandbox.__cinderExport;
test("清单与中文索引",()=>{
  const list=require("./repo.json").extensions;
  assert.equal(list.length,new Set(list.map(x=>x.id)).size);
  const entry=list.find(x=>x.id===source.id);
  for(const k of ["version","name","description","contentType"]) assert.equal(entry[k],source[k]);
  assert.equal(source.catalog.length,new Set(source.catalog.map(x=>x[0])).size);
  assert(source.capabilities.searchDownloads && source.capabilities.download);
});
test("断网仍能匹配简繁书名、作者、别名和分卷",async()=>{
  for (const [q,id] of [["《红楼梦》（珍藏版）","24264"],["紅樓夢 曹雪芹","24264"],["三国演义","23950"],[{title:"西游记"},"23962"],["阿Q正传","25332"]]){
    const books=await source.search(q,1);assert.equal(books[0].id,"pg-"+id);
  }
  assert.equal((await source.search("  ")).length,0);
  await assert.rejects(source.search("红楼梦",2),/PDF/);
});
test("检查地址和下载格式",async()=>{
  api.fetch=async()=>({status:200,data:'<a href="/ebooks/24264.epub3.images">EPUB</a>'});
  const b=await source.resolve({title:"红楼梦",url:"https://www.gutenberg.org/ebooks/24264"});
  assert(b.url.endsWith("24264.epub3.images") && b.fileName.endsWith(".epub"));
  await assert.rejects(source.resolve({url:"https://example.org/invalid.pdf"}));
  api.fetch=async()=>({status:200,data:"<html></html>"});
  await assert.rejects(source.resolve({url:"https://www.gutenberg.org/ebooks/24264"}));
});
test("短书名与分册区别",async()=>{
  const names=["三体詩絶句解1","三体 第1册","活着的兵隊"];
  api.fetch=async()=>({status:200,data:JSON.stringify({query:{pages:names.map((title,i)=>({
    title:"File:"+title+".pdf",pageid:i,index:i,imageinfo:[{url:"https://upload.wikimedia.org/wikipedia/commons/a/ab/book.pdf",mime:"application/pdf",size:1024}]
  }))}})});
  assert.equal((await source.search("三体 刘慈欣")).length,1);
  assert.equal((await source.search("活着 余华")).length,0);
  assert.equal((await source.search("红楼梦",2)).length,0);
});
if(process.env.LIVE) test("实站搜索与下载解析",async()=>{
  api.fetch=async(url,opts)=>{const r=await fetch(url,{headers:opts?.headers,signal:AbortSignal.timeout(15000)});return {data:await r.text(),status:r.status}};
  for(const title of ["红楼梦","西游记","三国演义","呐喊"]){
    const books=await source.search(title,1);
    const pdf=books.find(x=>x.format==="pdf");
    assert(pdf && source.validPdf((await source.resolve(pdf)).url),title);
    assert.equal(books[0].format,"epub");
    assert((await source.resolve(books[0])).fileName.endsWith(".epub"));
    console.log(title,books.length);
  }
});

