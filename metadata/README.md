# 中文书籍联合搜索

一次导入后，Cinder 将每个书名发送到部署的 /search 接口。接口并行请求微信读书与豆瓣读书，将书目整理成 Cinder 所需的格式。原有独立配置和 repo.json 仍然可用。

## 部署

任选一个平台。GitHub Raw 只提供文件，无法在收到搜索词后执行查询。

- [使用 Netlify 部署](https://app.netlify.com/start/deploy?repository=https://github.com/KevinTang520/cinder-douban)。也可在 Netlify 关联本仓库，保留根目录的 netlify.toml 配置。部署完成后，打开站点首页复制导入链接。
- [使用 Cloudflare Workers 部署](https://deploy.workers.cloudflare.com/?url=https://github.com/KevinTang520/cinder-douban)。使用根目录 wrangler.toml，将部署域名加上 /metadata.json 即为导入链接。

在 Cinder 进入 Settings → Metadata Sources → Add → From URL，粘贴部署站点的 /metadata.json 地址。已装过两个独立源的用户可以先停用它们，避免重复请求。切换部署域名后需要重新导入。

## 结果与隐私

- 完全相同的结果去重。书名和作者规范化后一致且两站各只有一条时，将豆瓣年份补入微信读书记录。两站未提供可统一校验的 ISBN，同名同作者也可能属于不同版次，请核对年份。多卷和多个年份尽量分开保留。
- 每站最多等待 8 秒。单站失败时显示另一站结果，两站均失败返回 HTTP 502。响应的 sources 字段用数字表示各来源解析到的条数，null 表示请求或解析失败。
- 接口公开，无需密钥。搜索词由托管平台转发给两站，应用代码不记录查询或保存书目。托管平台和原站可能保留访问日志。公开使用会消耗部署账号配额，请关注用量。
- 服务只提供书目信息，不包含全文。网站接口变化、地区限制或限流都可能影响可用性。

## 测试

在仓库根目录使用 Node.js 22 或更新版本运行。默认离线测试不访问站点。以下为 PowerShell 命令。

~~~powershell
node --test metadata/test.mjs
$env:LIVE = "1"
node --test metadata/test.mjs
# 将下一行替换为已经部署的站点根地址，末尾不加斜杠
$env:ORIGIN = "https://example.org"
node --test metadata/test.mjs
~~~

在线测试读取同一份导入配置并套用搜索模板，检查四本中文书的作者、两个来源的返回数量和字段覆盖。它不替代手机端实测。
