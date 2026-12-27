// Optional Cinder source for a user's own Z-Library account.
// API field reference: https://github.com/TrexxyMon/Cinder-Extensions/blob/main/zlibrary.js
// One fixed API origin. No password sign-in, mirror discovery or application logs.
var ZhAccount = {
  id:"zh-zlibrary-account", name:"Z-Library · 中文检索（实验版，需账号）",version:"0.1.0",
  description:"实验版。通过已授权的账号搜索中文 EPUB 与 PDF。需单独配置，未完成真实账号下载验证。",
  icon:"book-outline",language:"中文",contentType:"books",contentTypes:["ebook"],
  excludeFromDefaultMetadataProviders:true,debridSupport:"none",
  capabilities:{search:true,searchDownloads:true,resolve:true,resolveOnDownload:true,download:false,discover:false,manga:false},
  downloadResults:{limit:40,order:"source"},
  base:"https://z-library.ec",
  getSettings(){
    return [
      {id:"account_id",type:"text",label:"Remix User ID",subtitle:"仅使用自己的授权会话。此源只连接 z-library.ec，不与其他扩展共享登录。"},
      {id:"account_key",type:"password",label:"Remix User Key",subtitle:"会话密钥将发往 z-library.ec。请先确认信任该站；不要填邮箱密码或把密钥发给其他人。"},
      {id:"format",type:"select",label:"格式",defaultValue:"both",options:[
        {label:"EPUB 和 PDF",value:"both"},{label:"仅 EPUB",value:"epub"},{label:"仅 PDF",value:"pdf"}]}
    ];
  },
  async api(path,form) {
    var id=String(await cinder.store.get("account_id")||"").trim();
    var secret=String(await cinder.secureStore.get("account_key")||"").trim();
    if(!/^\d+$/.test(id)||!/^[a-zA-Z0-9._~-]+$/.test(secret))
      throw Error("需在此扩展内单独配置有效的账号会话。未执行搜索或下载。");
    var opts={method:form?"POST":"GET",timeout:14000,redirect:"error",
      headers:{Accept:"application/json",Cookie:"remix_userid="+id+"; remix_userkey="+secret}};
    if(form){
      opts.headers["Content-Type"]="application/x-www-form-urlencoded; charset=UTF-8";
      opts.body=Object.keys(form).map(k=>encodeURIComponent(k)+"="+encodeURIComponent(form[k])).join("&");
    }
    var res;
    try {res=await cinder.fetch(this.base+path,opts);}
    catch(_){throw Error("账号源连接失败，请检查网络或站点状态。");}
    var payload;
    try {payload=JSON.parse(res.data);} catch(_){}
    if(res.status===429 || /quota|limit exceeded|daily limit/i.test(String(payload && payload.error)))
      throw Error("账号额度或请求频率受限，请稍后再试。");
    if([400,401,403].includes(res.status)||/access denied|please login|unauthorized/i.test(String(payload && payload.error)))
      throw Error("访问被拒绝，请确认会话是否有效。");
    if(!payload||res.status>=400||Number(payload.success)===0||payload.error)
      throw Error("站点未返回可用的数据，请检查服务状态。");
    return payload;
  },
  norm(s){
    var a="體華劉著傳國書時長夢後樓東萬風與塵門開終盡邊間過遠愛餘雲",
        b="体华刘着传国书时长梦后楼东万风与尘门开终尽边间过远爱余云";
    return String(s||"").toLowerCase().replace(/./g,c=>a.indexOf(c)<0?c:b[a.indexOf(c)]).replace(/[\s《》·:：,，.。\-_]/g,"");
  },
  async search(query,page) {
    var raw=String(query && (query.title||query.query)||query||"").trim();
    var q=(/《([^》]+)》/.exec(raw)||[])[1]||raw;
    q=q.replace(/[（(【\[][^）)】\]]*[）)】\]]/g," ").replace(/\.(?:epub|pdf)$/i,"")
      .replace(/\s+[-—|]\s+.*$/,"").replace(/^(\S*[\u3400-\u9fff])\s+[\u3400-\u9fff]{2,4}(?:著)?$/,"$1").trim().slice(0,160);
    if(!q)return [];
    var fmt=await cinder.store.get("format"), n=Math.max(1,Math.floor(Number(page)||1));
    var form={message:q,page:n,limit:40};
    if(fmt==="pdf"||fmt==="epub")form["extensions[]"]=fmt;
    var data=await this.api("/eapi/book/search",form);
    var groups=[data.exactMatch && data.exactMatch.books,data.books,data.results].filter(Array.isArray);
    if(!groups.length)throw Error("搜索响应结构变化，不能确认书目。");
    var seen={},out=[], term=this.norm(q);
    for(var group of groups) for(var b of group){
      if(!b || !/^\d+$/.test(String(b.id)) || !/^[a-zA-Z0-9_-]+$/.test(b.hash||""))continue;
      var ext=String(b.extension||"").toLowerCase(),lang=String(b.language||"").trim();
      if(!["epub","pdf"].includes(ext)||(form["extensions[]"]&&ext!==fmt))continue;
      if(lang&&!/(?:chinese|中文|汉语|漢語|简体|簡體|繁体|繁體|^zh\b|^chi$|^zho$|mandarin)/i.test(lang))continue;
      var title=String(b.title||"").trim(),author=String(b.author||"").trim(),key=this.norm(title);
      var isbn=String(b.isbn||b.isbn13||"").replace(/\D/g,"");
      if(!title||!(key.includes(term)||this.norm(author).includes(term)||(/^\d{10,13}$/.test(term)&&isbn===term)))continue;
      if(term.length===2 && /^[\u3400-\u9fff]+$/.test(term) && key.includes(term) && key!==term && !/^(?:[：:（(【\[·\s0-9ⅠⅡⅢ一二三全集部曲])/.test(title.slice(2)) && !this.norm(author).includes(term))continue;
      var uid="zh-zlib-"+b.id+"-"+ext;
      if(seen[uid])continue;
      seen[uid]=true;
      out.push({id:uid,source:this.name,title:title,author:author,format:ext,language:lang||undefined,
        size:b.filesizeString||undefined,description:[b.publisher,b.year,b.description].filter(Boolean).join(" · "),
        extra:{bookId:String(b.id),hash:String(b.hash)}});
    }
    var score=b=>this.norm(b.title)===term?0:this.norm(b.title).startsWith(term)?1:2;
    return out.sort((a,b)=>score(a)-score(b));
  },
  async resolve(item) {
    var e=item && item.extra;
    if(!e||!/^\d+$/.test(e.bookId)||!/^[a-zA-Z0-9_-]+$/.test(e.hash||""))throw Error("请重新搜索后选择版本。");
    var r=await this.api("/eapi/book/"+e.bookId+"/"+e.hash+"/file"),f=r.file||{};
    var u=String(f.downloadLink||f.downloadUrl||"");
    if(/^\/[^/]/.test(u))u=this.base+u;
    if(/^\/\//.test(u))u="https:"+u;
    if(!/^https:\/\/[a-z0-9.-]+\/[^\s\\]+$/i.test(u))throw Error("未返回有效的 HTTPS 下载链接。");
    var fmt=String(f.extension||item.format).toLowerCase();
    if(!["epub","pdf"].includes(fmt)||fmt!==item.format)throw Error("返回的文件格式与选择不符。");
    return {url:u,fileName:String(item.title||"book").replace(/[\\/:*?"<>|\x00-\x1f]/g," ").slice(0,64)+"-"+e.bookId+"."+fmt};
  }
};
__cinderExport=ZhAccount;
