# Cinder 中文扩展

在 Cinder 的 Extensions → + 添加以下仓库地址。已添加过豆瓣书榜的用户可以刷新原仓库，在可用扩展中分别安装漫画和网文源。

```text
https://raw.githubusercontent.com/KevinTang520/cinder-douban/main/repo.json
```

## Z-Library · 中文检索（实验版，需账号）

此独立扩展支持书籍详情页 Search Downloads。它会清理常见的版次、书名号和作者后缀，筛选 EPUB、PDF，并将精确书名排在前面。部分简繁差异只在结果排序和过滤时处理，原站没有返回对应版本时，可换繁体书名再查。

- 仅适用于有权获取相应文件的用户。仅安装原社区插件不会共享登录。账号源需要在本机扩展设置单独填写自己的 Remix User ID 和 Remix User Key，密钥通过 Cinder secureStore 读取。会话只用于向固定地址 z-library.ec 请求账号服务，不尝试切换镜像。请先核实并信任该站，再决定是否使用。不要填邮箱密码，不要向他人发送密钥。
- 未设置会话、访问被拒绝、请求受限与正常无结果分别处理。下载时按所选记录请求文件链接，扩展不会把账号密钥添加到返回的文件地址中。
- **验证范围**：匿名搜索「三体」「活着」均返回 HTTP 400 Access denied。仅使用虚构响应测试了账号登录后的搜索、排序、去重和下载地址处理。没有真实账号下载验证，不保证收录、文件格式或下载权限。安娜档案的旧地址无法验证，未加入清单。

运行 `node --test test-modern.cjs test-books.cjs` 可执行离线测试。脚本和测试不含实际账号、密钥或书籍文件。


## 中文电子书 · 开放书库

在 Extensions 中刷新本仓库，单独安装并启用「中文电子书 · 开放书库」。打开 Metadata 搜到的书籍详情，选择 Search Downloads，查看此源返回的 EPUB 和 PDF。也可在扩展里手动输入书名，例如「红楼梦」「西游记」「三国演义」「呐喊」。若书名含出版社、作者或副标题，试试只保留主书名。

- **现代中文技术书** [Hello 算法](https://github.com/krahets/hello-algo/releases/tag/1.3.0) 简体 Python 版和 [Pro Git 中文版](https://github.com/progit/progit2-zh/releases/tag/2.1.81) 均从项目发布页提供 EPUB 和 PDF。已实际下载四个文件，检查 EPUB 书名、正文和 PDF 中文页面。
- **古典 EPUB** 使用 [Project Gutenberg 书目](https://www.gutenberg.org/ebooks/offline_catalogs.html)的 435 条中文文本记录，包含分卷和不同版本。搜索索引内置在脚本中，简体检索名借助 OpenCC 生成。选择下载后才从原站书页解析当前 EPUB 地址。正文可能是繁体，书目随扩展版本更新。
- **PDF** 使用[维基共享资源](https://commons.wikimedia.org/)实时检索文件名，返回原始 PDF。优先核对版本、分册和大小，有些扫描本只含一卷。书名可能匹配同名书或相关资料，搜索结果不保证与元数据所选 ISBN 或版次一致。
- 搜索词会发往维基共享资源。无需注册或自建服务。以公开提供的古典作品为主，无法保证找到现代出版书、网文或特定版本。请按所在地规则与原站许可使用。
- 本地模拟 Cinder 测试命令为 `node --test test-books.cjs`。使用真实书名联网检索时，可在 PowerShell 中先运行 `$env:LIVE="1"`。未在手机端实测。

## 一次导入，联合搜索中文元数据

[联合搜索服务和部署说明](metadata/README.md) · 在同一次搜索中查询微信读书与豆瓣。部署后只需导入服务的 /metadata.json 地址。请勿将源码地址用于导入。

## 单独导入元数据源

在 Settings → Metadata Sources → Add → From URL 中分别导入以下配置。只想装一个时，建议先装微信读书。上面的 repo.json 用于 Extensions，不能代替这一步。

**微信读书** 可返回书名、作者、封面、简介和出版社。每本书可用的字段有所不同。

https://raw.githubusercontent.com/KevinTang520/cinder-douban/main/weread-metadata.json

**豆瓣读书** 可按书名匹配作者和出版年份，范围不限于 Top 250。豆瓣封面直连测试遇到访问限制，因此此配置不覆盖封面。

https://raw.githubusercontent.com/KevinTang520/cinder-douban/main/douban-metadata.json

在书籍的 Metadata 搜索中输入书名，按作者、卷次和版本选择匹配项。搜索词会直接发送至选用的站点。无需提供登录信息。以上配置依赖站点的搜索接口，收录范围和可用性可能变化。

## LINE WEBTOON 繁中

在漫画搜索中选择此源，建议用繁体中文原名，例如「神之塔」。点进作品查看目录，选择一话即可加载漫画图片。目录来自[繁中站](https://www.webtoons.com/zh-hant/)阅读器中的选集菜单。长篇作品首次加载目录可能稍慢。

## 晋江文学城 · 公开章节

按书名关键词搜索，例如「修仙」，打开作品后选择公开章节。来源为[晋江手机版](https://m.jjwxc.net/)。只列出公开阅读链接，跳过 VIP 路径。部分作品有锁章、登录要求或区域限制。客户端可能先将所选章节构建为 EPUB 再打开阅读器。

网站使用 GB18030，扩展内置常用双字节映射表以处理搜索和正文。少数生僻字可能显示为替代字符。搜索词请使用常用简体汉字。

## 豆瓣读书 Top 250

在发现页浏览[豆瓣读书 Top 250](https://book.douban.com/top250)，每页 25 本。仅提供书目。搜索按书名或作者匹配首页和过去 24 小时内浏览过的榜单页，浏览完十页后可搜索整榜。页面缓存时间不同可能造成个别排名重复或遗漏。

## 可用性和更新

五个扩展均为非官方项目。搜索词会发送至对应站点。阅读时从原站加载公开内容，仓库不含漫画图片或小说正文。若遇到验证、付费或访问限制，请到原站查看。已使用真实网页和模拟 Cinder 接口进行测试，尚未在手机端验证。

修改脚本时同步递增脚本及 repo.json 中对应的版本号，推送至 main 后可在 Cinder 的 Updates 中检查更新。

接口参考 [Cinder 文档](https://cinderreader.com/docs)、[MangaDex](https://github.com/TrexxyMon/Cinder-Extensions/blob/main/mangadex.js)、[WEBTOON](https://github.com/TrexxyMon/Cinder-Extensions/blob/main/webtoons.js) 和 [NovelBin](https://github.com/TrexxyMon/Cinder-Extensions/blob/main/novelbin.js)。
