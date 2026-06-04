# 校园互助小程序

一套基于微信小程序原生 WXML/WXSS/JS 与 CloudBase 云开发的“代课/跑腿/资料共享/笔记互换”项目骨架。平台定位为学习互助与校园生活服务，前端和后端均加入合规提示与违规关键词过滤。

## 项目目录结构

```text
.
├── miniprogram
│   ├── app.js
│   ├── app.json
│   ├── app.wxss
│   └── pages
│       ├── index      首页：需求列表、搜索、分类筛选
│       ├── publish    发布需求：表单、跑腿隐藏课程名、合规确认
│       ├── detail     详情：接单、联系发布者、状态更新、举报
│       ├── mine       我的：我发布的、我接的、个人资料、信用分
│       └── admin      管理端：查看需求、下架违规内容、查看投诉
├── cloudfunctions
│   ├── login
│   ├── createTask
│   ├── acceptTask
│   ├── updateOrderStatus
│   ├── reportTask
│   ├── adminRemoveTask
│   └── common/safety.js
└── project.config.json
```

## 数据库集合字段设计

### users

| 字段 | 类型 | 说明 |
| --- | --- | --- |
| openid | string | 微信用户唯一标识 |
| nickName | string | 昵称 |
| avatarUrl | string | 头像 |
| creditScore | number | 信用分，默认 100 |
| role | string | student/admin |
| completedCount | number | 完成订单数 |
| complaintCount | number | 被投诉次数 |
| createdAt / lastLoginAt | number | 时间戳 |

### tasks

| 字段 | 类型 | 说明 |
| --- | --- | --- |
| title | string | 需求标题 |
| type | string | course/material/errand/notes/other |
| typeName | string | 中文类型名 |
| courseName | string | 课程名，跑腿类型为空 |
| time | string | 时间 |
| location | string | 地点或线上 |
| reward | number | 报酬 |
| contact | string | 发布者联系方式 |
| description | string | 需求描述 |
| status | string | pending/accepted/doing/completed/cancelled/removed |
| publisherOpenid | string | 发布者 openid |
| publisherName / publisherAvatar | string | 发布者资料 |
| receiverOpenid / receiverName | string | 接单者资料 |
| orderId | string | 关联订单 ID |
| reportCount | number | 举报次数 |
| removedReason | string | 下架原因 |
| createdAt / updatedAt | number | 时间戳 |

### orders

| 字段 | 类型 | 说明 |
| --- | --- | --- |
| taskId | string | 需求 ID |
| taskTitle | string | 需求标题 |
| publisherOpenid | string | 发布者 |
| receiverOpenid | string | 接单者 |
| receiverName | string | 接单者昵称 |
| status | string | accepted/doing/completed/cancelled |
| reward | number | 报酬 |
| createdAt / updatedAt | number | 时间戳 |
| completedAt / cancelledAt | number | 完成或取消时间 |

### reports

| 字段 | 类型 | 说明 |
| --- | --- | --- |
| taskId | string | 被举报需求 |
| orderId | string | 关联订单，可为空 |
| taskTitle | string | 需求标题 |
| reporterOpenid | string | 举报者 |
| targetOpenid | string | 被投诉方 |
| reason | string | 举报原因 |
| status | string | pending/handled/rejected |
| handlerOpenid | string | 处理管理员 |
| createdAt / handledAt | number | 时间戳 |

### messages

| 字段 | 类型 | 说明 |
| --- | --- | --- |
| taskId | string | 关联需求 |
| orderId | string | 关联订单 |
| fromOpenid / toOpenid | string | 发送方和接收方 |
| content | string | 消息内容 |
| read | boolean | 是否已读 |
| createdAt | number | 时间戳 |

## 云函数说明

- `login`：微信登录，自动创建用户，默认信用分 100。
- `createTask`：创建需求，校验字段、跑腿类型规则、违规关键词。
- `acceptTask`：接单，禁止接自己发布的需求，防重复接单。
- `updateOrderStatus`：订单状态流转，完成订单给接单者信用分 +2。
- `reportTask`：举报与投诉，创建投诉记录，被投诉方信用分 -3。
- `adminRemoveTask`：管理员下架违规内容，需要在函数内配置管理员 openid。
- `common/safety.js`：内容审核工具函数，包含“替考、代考、作弊、帮考、考试答案”等违规关键词。

## 部署步骤

1. 用微信开发者工具导入本目录，确认 `project.config.json` 中的 `appid` 是你的 AppID。
2. 开通云开发环境，在 `miniprogram/app.js` 的 `globalData.env` 填入云环境 ID。
3. 在云开发控制台创建集合：`users`、`tasks`、`orders`、`reports`、`messages`。
4. 右键每个云函数目录，选择“上传并部署：云端安装依赖”。
5. 在 `cloudfunctions/adminRemoveTask/index.js` 的 `adminOpenids` 填入管理员 openid 后重新部署该函数。
6. 配置数据库权限。建议普通用户仅允许读公开任务，写操作统一走云函数；管理集合和投诉处理建议仅云函数可写。
7. 编译运行，先进入“我的”触发登录，再测试发布、接单、更新状态和举报。

## 后续可扩展功能建议

- 接入微信内容安全接口，对文本和图片做更完整审核。
- 增加站内私信页面，使用 `messages` 集合实现需求沟通。
- 增加云存储附件上传，用于资料共享、笔记图片或文件。
- 管理端增加投诉处理结果、信用分人工调整、违规词配置。
- 增加学校/校区/学院筛选，降低跨校误接单。
- 增加订单评价、押金托管、消息订阅提醒和接单超时自动取消。
