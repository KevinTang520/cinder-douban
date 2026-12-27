const test=require("node:test"), assert=require("node:assert/strict"), vm=require("node:vm"),fs=require("node:fs");
function extension(file,cinder){
  const ctx={cinder};
  vm.runInNewContext(fs.readFileSync(file,"utf8"),ctx);
  const src=ctx.__cinderExport;
  const entry=require("./repo.json").extensions.find(x=>x.id===src.id);
  for(const key of ["name","version","description"])assert.equal(src[key],entry[key]);
  assert(entry.scriptUrl.endsWith("/"+file));
  return src;
}
function fixture(fetch,format="both"){
  return extension("zlibrary-zh.js",{fetch,store:new Map([["account_id","100"],["format",format]]),
    secureStore:new Map([["account_key","test-only"]])});
}
const ok=data=>({status:200,data:JSON.stringify({success:1,...data})});
test("模拟账号响应：合并精确和普通结果，清理副标题和作者",async()=>{
 const item={title:"三體",author:"劉慈欣",language:"Chinese",id:1,hash:"fake",extension:"EPUB"};
 const src=fixture(async(url,opt)=>{
   assert.equal(url,"https://z-library.ec/eapi/book/search");
   assert.equal(new URLSearchParams(opt.body).get("message"),"三体");
   assert(!opt.body.includes("test-only"));
   return ok({exactMatch:{books:[item]},books:[item,{...item,id:2,extension:"pdf"},
      {...item,id:3,extension:"mobi"},{...item,id:4,title:"三体詩"},
      {...item,id:5,language:"English"}]});
 });
 for(const q of ["三体 刘慈欣","《三体》（新版）",{title:"三体"}]){
   const list=await src.search(q);
   assert.equal(list.map(x=>x.format).join(),"epub,pdf");
 }
});
test("模拟账号响应：只选择 PDF，下载地址不附带会话",async()=>{
 const src=fixture(async(url,opt)=>{
   if(url.endsWith("/search")){
     assert.equal(new URLSearchParams(opt.body).get("extensions[]"),"pdf");
     return ok({results:[{title:"活著（新版）",author:"余華",id:2,hash:"fake",extension:"pdf"}]});
   }
   assert(url.endsWith("/book/2/fake/file"));
   return ok({file:{extension:"pdf",downloadLink:"https://example.org/sample.pdf"}});
 },"pdf");
 const result=await src.resolve((await src.search("活着"))[0]);
 assert.equal(result.url,"https://example.org/sample.pdf");
 assert.equal(result.headers,undefined);
});
test("缺少账号、拒绝、限流以及无匹配分开处理",async()=>{
 const src=extension("zlibrary-zh.js",{store:new Map(),secureStore:new Map(),fetch:()=>assert.fail()});
 await assert.rejects(src.search("书名"),/配置/);
 await assert.rejects(fixture(()=>({status:400,data:'{"success":0,"error":"Access denied"}'})).search("书名"),/拒绝/);
 await assert.rejects(fixture(()=>({status:429})).search("书名"),/额度/);
 assert.equal((await fixture(()=>ok({books:[]})).search("书名")).length,0);
});
test("开放书库：中文技术书提供两个格式",async()=>{
 const src=extension("chinese-ebooks.js",{});
 for(const q of ["Hello 算法","Pro Git（中文版）"]){
   const books=await src.search(q,1);
   assert.equal(books.map(b=>b.format).join(),"epub,pdf");
   for(const b of books)assert.equal((await src.resolve(b)).url,b.url);
 }
});
