# 更新日志

本项目版本号同时记录在 `manifest` 的 `version`、`app/server/core.py` 的 `APP_VERSION` 与服务启动默认值中，发布时三处需保持一致。

## 1.0.11（2026-12-26）

### 强化数据一致性校验（写入时拦截，不等事后冲突检测）

- **地址池**：指定所属子网后，起止 IP 必须完整落在该子网可用主机范围内，禁止包含网络地址与广播地址；同时修正编辑时只改子网可绕过校验的问题。
- **IP 记录**：IP 必须属于所选子网且不能是网络/广播地址；部门必须属于所选单位（未填单位时按部门自动补齐）；全局 `IP + 端口` 唯一，解决单位留空时可重复添加同一 IP 的问题；保留地址不可被非「预留」状态的记录占用。
- **保留地址**：必须落在所选子网可用主机范围内，且不可与已有在用/空闲记录冲突；未指定子网时自动推断。
- **存量数据**：冲突检测新增「地址池越界 / 含网络广播地址」「保留地址越界 / 含网络广播地址」识别，方便升级后修正历史错误数据。

### 分配、回收与联动体验

- 地址池「分配」弹窗可指定归属单位与部门，分配出的 IP 记录不再出现单位/部门空白；「回收」支持按单位定位。
- 删除地址池不再按备注模糊删除 IP 记录。
- 前端部门下拉按所选单位级联过滤并显示所属单位名；资产「位置」输入框提供物理位置节点建议；新增地址池与 IP 记录去掉易误导的默认 `192.168.1.x` 预填；仪表盘区分「离线」与「未探测」。

### 回归验证

- 完整工厂数据集（2 单位、7 部门、5 子网、3 地址池、18 IP 记录、8 资产与 8 绑定）全部创建成功，冲突检测 0 项；7 类错配场景全部返回 400 与明确中文提示；存量错配池可被冲突检测发现；前端级联、位置建议与分配弹窗经真实界面核对。

## 1.0.10（2026-12-10）

### 改为统一网关访问（修复白屏）

- **根因**：旧版是端口服务（`http://内网IP:8765` iframe），通过 HTTPS 域名或 fn Connect 远程访问时，浏览器把 http iframe 当作混合内容拦截，表现为灰屏 + 破损图标。用户本机内网 HTTP 访问正常，所以难以复现。
- **修复**：入口改 `gatewayPrefix=/app/fnos-ipam` + `gatewaySocket=app.sock`；`cmd/main` 启动服务监听 Unix Socket 并注入 `IPAM_BASE`；前端 `api()` 改用基于路径的绝对前缀（避免 `/app/xxx` 无尾斜杠时相对路径解析到 `/app/api/`）；`ThreadingUnixServer` 显式用 `AF_UNIX` 建 socket。
- manifest 去掉 `service_port` 与 `checkport`，不再占用 8765。
- **真机验证**：在 fnOS 设备安装测试包，入口 `/app/fnos-ipam-test/` 正常显示登录页，网关能正确转发 `/api/ping`（返回 `initialized=true`），登录成功进入主界面。HTTPS(5667) 访问正常。

### 修复安装向导账号密码失效

两个场景均已复现并修复：

1. **零用户假成功**：未提供 `wizard_password` 时 `install_callback` 走 else 分支只建表、不建账号，退出码 0，装完任何密码都登不上。改为明确 `fail` 并把原因写入 `TRIM_TEMP_LOGFILE`。
2. **旧用户跳过**：`init_admin` 原用 `SELECT id FROM users LIMIT 1`，只要库里有任意用户就跳过，导致重装/升级时向导新密码被静默忽略。改为按 `username` 精确匹配：同名重置密码并确认 admin 角色与启用状态，不同名新增。

### 向导移除开源地址

`wizard/install` 与 `wizard/config` 删除 `wizard_source_url` 字段，`cmd/*_callback` 同步移除映射；后台 `source_url` 字段保留兼容旧配置，界面不再渲染。

### 验证

测试包真机全流程通过；本地复现两个账号失败场景并确认修复；9 个脚本 `bash -n`、7 个 JSON、`py_compile`、`node --check` 全过；包内改造点逐项核对，签名指纹匹配。

## 1.0.9（2026-12-08）

### 登录页版权区精简为单行

- 版权声明与联系邮箱合并为同一行：`© 2026 梦非常浪漫 · 12031050@qq.com`。
- 登录页不再展示 QQ群，也不再展示开源地址。
- 「关于本应用」页**保留**「QQ群 / 其他联系方式」一行，QQ群 仍可查。

### 应用包名改为 fnos-ipam（上架必需）

- 开发者中心的「注册包名」要求 5-30 字符且**必须与包内 `manifest` 的 `appname` 一致**，否则包解析失败、不进审核队列。原 `appname=IPAM` 仅 4 字符，不满足要求。
- `appname` 改为 **`fnos-ipam`**（9 字符），安装目录相应为 `/var/apps/fnos-ipam/`。
- 连带修改（fnpack 强校验会拦截，必须同步）：
  - `app/ui/config` 入口 ID：`IPAM.Application` → **`fnos-ipam.Application`**（官方要求入口 ID 以 appname 开头）。
  - `manifest` 的 `desktop_applaunchname` 同步为 `fnos-ipam.Application`。
  - 7 个生命周期脚本中 `/var/apps/IPAM/...` 的 fallback 默认路径改为 `/var/apps/fnos-ipam/...`（`TRIM_*` 存在时仍以框架注入为准）。
- 应用显示名 `display_name` 仍为「IP 地址管理」，界面与品牌信息不受影响。
- 验证：包内 appname、desktop_applaunchname、入口 ID 三者一致；按 `/var/apps/fnos-ipam/` 布局模拟安装，`install_init` / `install_callback` / `main start` / 接口 / `main stop` 退出码全 0。

### 打包可复现性

- `build_fpk.py` 固定归档时间戳（tar 成员 mtime 与 gzip 头 mtime），**同样源码连续构建产出字节完全一致的包**，README 中记录的 SHA-256 不会因构建时刻不同而失效。
- 修复打包器 gzip 流未显式关闭导致包尾部截断的问题（`RuntimeError: lost gzip_file`）：改为显式 `gz.close()`，确保 gzip 尾部标记与校验值落盘。
- 验证：连续两次构建 SHA-256 一致，且解包校验通过（外层 30 项、内层 13 个文件、`branding.json` 就位）。

### 与 1.0.8 的关系

1.0.8 已移除全应用的开源地址展示；本版在此基础上进一步精简登录页信息层级：登录页只保留版权与邮箱两个必要信息，其余归入关于页。

## 1.0.8（2026-12-08）

### 全应用移除「开源地址」展示

- 登录页与「关于本应用」页均不再显示开源地址，避免应用内出现外部代码仓库链接（应用中心审核关注点）。
- 后台品牌字段 `source_url` 保留不动（`branding.json`、`/api/settings/info` 仍可读写），仅前端不渲染，便于日后需要时一行恢复。

### 登录页版权区重新排版

- 原为一行拼接后自然折行（`© 2026 梦非常浪漫 · 12031050@qq.com · QQ群：416290431`），在 380px 宽的登录卡片里断行位置随机。
- 改为三行独立排版：

  ```
  © 2026 梦非常浪漫
  12031050@qq.com
  QQ群：416290431
  ```

  **QQ群固定位于邮箱下方**，不再出现「QQ群：」与号码被拆到两行的情况。

### 清理死代码

- 移除 `SOURCE_DEFAULT`、`isHttpUrl`、`linkHtml` 三个常量/函数——移除开源地址后已无引用。
- 样式表 `.login-foot a, .kv dd a` 改为 `.kv dd { word-break: break-word; }`，保留长文本换行能力。

## 1.0.7（2026-12-08）

本版为**飞牛应用中心上架合规改造版**，由官方 `fnpack` 签名打包。

### 补齐签名（上架硬性要求）

- 使用官方 `fnpack` 1.3.4 + 开发者证书打包，产出 `META-INF/signature.json`、`META-INF/checksums.json`、`META-INF/developer.crt` 三件套，签名算法 RSA-SHA256。
- 证书 DER 指纹与 `signature.json` 中 `certificate_sha256` 校验一致（`0b401520…eeed5`），证书有效期 2026-12-04 至 2027-12-04。
- `build_fpk.py` 新增 `--sign` 参数，可直接调用 fnpack 出签名包，产物按版本号命名 `IPAM-<version>-signed.fpk`，**不覆盖历史版本**。

### 声明 Python 运行时依赖（白屏根因）

- manifest 增加 `install_dep_apps=python312`，框架会自动安装官方 Python 运行时。
- 此前依赖设备自带 `python3`，精简版系统缺失时安装不报错、打开才白屏——这正是 1.0.6 之前客户反馈白屏的原因之一。
- 5 个生命周期脚本统一优先使用 `/var/apps/python312/target/bin/python3`，并把官方运行时 `bin` 显式加入 `PATH`，确保子进程也能找到解释器。

### 应用包结构对齐官方规范

- `branding.json` 由项目根目录移入 `app/`，随 `app.tgz` 落到 target 根（即 `$TRIM_APPDEST/branding.json`），与 `install_callback` / `config_callback` 的读取路径一致。原先放在顶层时会被 fnpack 丢弃，导致安装期读不到默认品牌值。
- 自研打包器 `build_fpk.py` 同步适配新结构，校验项改为检查内层 `app.tgz`。

### 生命周期脚本修正

- **修复升级失败**：原脚本用 `sys.path.insert(0,'$APPDEST/server')` 拼接路径，路径含空格或特殊字符时 Python 导入失败，升级直接退出 1。改为 `cd "$APPDEST/server"` 后用相对导入。
- 日志规范：安装/升级脚本的输出改走 stdout/stderr 由框架收集，不再单独维护 `install.log` / `upgrade.log`；守护进程的运行时日志仍保留 `ipam.log`（后台进程 stdout 已被框架收走，必须落盘）。
- `cmd/main` 启动成功时输出「服务已启动（端口 8765）」，便于在应用中心日志中确认状态。

### 向导文案修正

- 安装向导与配置向导的提示改为指向「用户管理 → 修改我的密码」（1.0.5 已完成该迁移），并说明品牌信息通过应用中心的「配置」修改。

### 验证

- 9 个脚本 `bash -n` 全通过；7 个 JSON 文件全部合法。
- 模拟 fnOS 安装目录（target / etc / var / tmp / home）完整跑通：`install_init` → `install_callback` → `upgrade_callback` → `config_callback` → `main start` → 接口（`/api/ping` 返回 1.0.7、首页 200、登录成功）→ `main stop` → `uninstall_callback`，退出码全部为 0。
- 对**最终签名包**重复上述流程，结果一致。

## 1.0.6（2026-11-20）

本版针对「安装后打开应用整页白屏、无法判断原因」的反馈做可观测性加固。

### 为什么会白屏

`index.html` 里 `#loginScreen` 与 `#app` 默认带 `hidden`，完全依赖 `boot()` 执行后显隐。只要出现下面任一情况，页面就停在纯白：

1. `app.js` 请求失败或被当成别的类型解析（脚本没跑）；
2. 接口请求一直挂起（服务进程假死，`fetch` 无超时）；
3. 浏览器拦截（HTTPS 页面里嵌 `http://ip:port` 的 iframe、扩展或公司策略）；
4. 服务根本没起来（端口不可达，iframe 内是空白）。

### 修复

- 新增 `#bootScreen` 启动占位层：默认可见，`showLogin()` / `showApp()` 成功后移除；`window.onerror` 捕获脚本异常并直接写在该层。
- `index.html` 末尾加一段独立于 `app.js` 的内联看门狗：8 秒后若 `window.__ipamReady` 仍为假，把提示改为「加载超时」并给出处置建议。即使 `app.js` 完全没加载，这段也会执行。
- `api()` 增加 `AbortController` 20 秒超时，超时与连接失败分别给出不同文案。
- 服务端 `_static` 修正：未知扩展名/不存在的文件返回 **404**，不再回退 `index.html`。原行为会让 `GET /app.js`（文件缺失时）返回 HTML，浏览器按 JS 解析全页失败，是典型的「无声白屏」来源。
- `_send()` 支持按资源类型覆盖 `Cache-Control`：`html/js/css` 为 `no-store`，图片仍 `public, max-age=300`。升级后不会加载旧资源。
- 登录页脚注在服务不可达时显示原因（此前静默留空）。

### 回归验证

- `node --check app/ui/app.js`、`python -m py_compile app/server/server.py` 通过；`build_fpk.py --check` 通过（外层 31 项、`app.tgz` 内 15 项）。
- 本地起服务实测：`GET /` 200 且含 `bootScreen`、`Cache-Control: no-store`；`GET /app.js` 200 且为 `application/javascript` + `no-store`；`GET /nope.js` 404；`GET /records`（无扩展名）仍回退 SPA；`GET /api/ping` 返回 `1.0.6`。

## 1.0.5（2026-11-14）

本次为界面归位与元信息修复版本。

### 修复「发布者」显示为「-」

- **根因**：`manifest` 中 `distributor` / `distributor_url` 一直是空值。飞牛应用中心的「开发者」取自 `maintainer`，「发布者」取自 `distributor`，后者为空时直接渲染成 `-`。
- **修复**：填入 `distributor=梦非常浪漫`、`distributor_url=https://github.com/12031050/ipam.git`；`build_fpk.py` 的 `apply_branding_to_manifest()` 同步新增这两个字段的写入，构建时以 `branding.json` 的 `owner_name` / `website`（缺省回退 `source_url`）为准，避免下次再被空值覆盖。

### 「修改登录密码」迁入用户管理

- 系统设置页移除「修改登录密码」卡片，页面仅保留「字段显示名称」。
- 用户管理工具栏新增 **修改我的密码** 按钮，弹出表单包含原密码、新密码、确认新密码三项。
- 前端校验：原密码与新密码必填、新密码不少于 6 位、两次输入必须一致；后端 `POST /api/change_password` 仍校验原密码正确性与长度，并写入审计日志。
- 管理员重置他人密码仍走用户编辑表单的密码字段（留空表示不修改），两处不再重复。

### 关于本应用精简

- 移除「运行环境」（Python 版本）与「数据存储」（SQLite 大小）两行。
- 保留应用名称、版本、作者 / 维护者、联系邮箱、QQ群、版权声明、开源地址、运行平台。

### 回归验证

- `node --check app/ui/app.js`、`python -m py_compile` 全部通过；`build_fpk.py --check` 校验通过（外层 31 项、`app.tgz` 内 15 项）。
- 本地起服务端到端验证：登录 → 会话（version 1.0.5）→ 改密成功 → 原密码错误被拒 → 新密码少于 6 位被拒 → 新密码重新登录成功 → 用户列表接口正常。

## 1.0.4（2026-11-14）

本次为问题修复版本，共处理三项反馈。

### 系统设置精简

- 移除系统设置页的「基本设置」（系统名称 / 界面模式）与「版权与联系信息」两个卡片，**本页不再展示、也不提供修改入口**。
- 同步清理 `#saveAppName` / `#saveMode` / `#saveBranding` 三处事件绑定，避免元素消失后抛异常导致后续的「保存字段名称」「修改密码」按钮一并失效。
- 系统设置页现只保留「字段显示名称」与「修改登录密码」。系统名称、界面模式、作者、邮箱、QQ群、版权声明、开源地址、免责声明统一由安装向导、配置向导与 `branding.json` 管理；后端设置接口仍保留（限管理员）供向导与程序化调用。

### 修复对话框误关闭

- 移除「点击遮罩层即关闭对话框」的监听。新增 / 编辑表单较长，误点对话框外会直接丢失已填内容。
- 现在只能通过右上角 × 或底部「取消 / 关闭」按钮关闭。

### 修复在线探测把在线设备判为离线（核心缺陷）

**根因**：旧实现只做一次 `socket.create_connection((ip, 记录端口或 80), timeout=0.35)`，用「能否连上单个 TCP 端口」判断主机存活。而台式机 / 主机 / 手机等终端既不监听 80，Windows 与 Linux 防火墙又默认拒绝入站连接，所以明明能 ping 通的在线设备全部被判为离线；同时 `is_online` 初始值为 0，从未探测过的记录也一律显示「离线」。

**修复**：

- 改为**双策略**：系统 `ping` 发 ICMP Echo 优先（Linux / Windows / macOS 参数自动适配），失败时并发探测 15 个常见端口（记录自定义端口优先，其次 80/443/22/3389/445/8080/…）。任一命中即判在线。
- 增加**控制组校验**：先探测 RFC 5737 保留地址 `192.0.2.1`。若该地址也能建立 TCP 连接，说明网络存在透明代理 / 通配路由（会把任意不存在的 IP 都判成在线），此时自动禁用 TCP 兜底，只以 ICMP 为准。
- 探测任务放进线程池并发执行（最多 16 并发、单次上限 100 条），SQLite 写回仍在主线程完成，避免连接跨线程与串行超时。
- IP 先用 `ipaddress` 严格校验，`subprocess.run` 使用参数列表、不经过 shell，杜绝命令注入。
- 接口返回 `detail`（在线/离线数量与判定方式）、`items`（逐条结果与依据）、`scan_time`、`icmp_available`、`tcp_trustworthy`，便于排查环境。
- 前端列表区分**未探测 / 在线 / 离线**三态，鼠标悬停显示最近一次探测时间；未勾选记录时点击「在线探测」自动探测当前页全部记录，并提示「正在探测 N 个地址…」。

**环境要求**：ICMP 判定依赖系统 `ping` 命令可用且网络放行 ICMP；若 fnOS 上无 `ping` 或禁 ICMP，会自动退化为 TCP 端口探测，探测结果提示里会注明。跨网段设备需保证 NAS 到目标之间路由可达。

## 1.0.3（2026-11-13）

- 侧栏「IP 地址管理」下方副标题由版权署名改为 **`IP AM`**。
- 新增**开源项目专属免责声明**（247 字），覆盖 `branding.json`、关于页、系统设置与 `LICENSE`。
- 新增 `source_url` 品牌字段，版权声明后紧跟**开源地址** `https://github.com/12031050/ipam.git`：关于页与登录页均为可点击链接，`manifest.maintainer_url` 同步。
- 开源地址可在安装向导、配置向导与应用内「系统设置」中修改；链接渲染只允许 `http/https` 协议并做输出转义。
- 品牌字段长度上限由 200 提升到 1000，避免长免责声明被截断；`save_branding` 白名单补充 `website` / `source_url`。
- 补充完整开发文档（README、`docs/DEVELOPMENT.md`、`docs/API.md`）与 FPK 下载地址。

## 1.0.2（2026-11-13）

- 全量替换 Logo 为蓝底圆角白色 iP 标识，重新生成 64 / 256 两套共四张图标；源图四角处理为透明并保存为 `assets/ipamlogo.png`。
- `build_fpk.py --refresh-icons` 支持优先读取 PNG 源图一键重建全部图标。
- 导航四个分组标题字号由 15.6px 调整为固定 **14px**（子项目仍为 13px）。

## 1.0.1（2026-11-13）

- 写入作者「梦非常浪漫」、联系邮箱 `12031050@qq.com`、QQ群 `416290431` 到全部品牌位置。
- 更换应用与界面 Logo；登录页与侧栏由文字方块改为真实图片。
- 导航分组标题字号放大到子项目的 1.2 倍（15.6px）。
- 修复升级路径：旧版配置中的空品牌字段不再覆盖内置作者信息。

## 1.0.0（2026-11-13）

- 首个飞牛 fnOS 版本：以 Python 标准库 + 原生 JS 完整重写，零第三方运行时依赖。
- 实现 IP 记录、子网与 VLAN、地址空间、IP 池与保留地址、资产绑定、组织与位置、标签与保存视图。
- 实现仪表盘与统计、冲突检测、CSV 导入导出、数据库备份恢复、审计日志。
- 实现独立账号体系（PBKDF2 密码、会话 Cookie、登录锁定、角色与单位数据隔离）。
- 实现 fnOS 应用框架：`manifest`、`cmd/` 生命周期脚本、`config/` 权限声明、`wizard/` 安装向导、桌面入口与双尺寸图标。
- 提供纯 Python 打包器 `build_fpk.py`，生成符合官方 tar.gz 结构的 `.fpk`。
