# Cinder 中文扩展

在 Cinder 的 Extensions → + 添加以下仓库地址。已添加过豆瓣书榜的用户可以刷新原仓库，在可用扩展中分别安装漫画和网文源。

```text
https://raw.githubusercontent.com/KevinTang520/cinder-douban/main/repo.json
```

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

三个扩展均为非官方项目。搜索词会发送至对应站点。阅读时从原站加载公开内容，仓库不含漫画图片或小说正文。若遇到验证、付费或访问限制，请到原站查看。已使用真实网页和模拟 Cinder 接口进行测试，尚未在手机端验证。

修改脚本时同步递增脚本及 repo.json 中对应的版本号，推送至 main 后可在 Cinder 的 Updates 中检查更新。

接口参考 [Cinder 文档](https://cinderreader.com/docs)、[MangaDex](https://github.com/TrexxyMon/Cinder-Extensions/blob/main/mangadex.js)、[WEBTOON](https://github.com/TrexxyMon/Cinder-Extensions/blob/main/webtoons.js) 和 [NovelBin](https://github.com/TrexxyMon/Cinder-Extensions/blob/main/novelbin.js)。
