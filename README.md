# 豆瓣读书 Top 250 · Cinder 扩展

在 Cinder 的 Extensions → + 添加以下仓库地址，选择「豆瓣读书 Top 250」安装。

```text
https://raw.githubusercontent.com/KevinTang520/cinder-douban/main/repo.json
```

在发现页浏览[豆瓣读书 Top 250](https://book.douban.com/top250)，每页 25 本。书目描述包含排名、评分、出版信息和豆瓣链接。仅提供书目，不提供书籍全文或下载。

搜索按书名或作者匹配首页和过去 24 小时内浏览过的榜单页。浏览完十页后可搜索整榜。缓存过期后重新浏览即可刷新。排名变动可能导致不同时间缓存的页面间有重复或遗漏。

若豆瓣要求验证或限制访问，请稍后再试。扩展不处理验证码。封面能否显示取决于图片服务器和客户端网络。

## 更新

修改 douban.js 后同步递增脚本及 repo.json 中的版本号，推送至 main 分支。在 Cinder 的 Updates 中检查更新。

本项目为非官方扩展。接口参考 [Cinder 文档](https://cinderreader.com/docs) 和 [社区扩展](https://github.com/TrexxyMon/Cinder-Extensions)。已使用真实榜单首尾页和模拟运行环境测试，尚未在手机端验证。
