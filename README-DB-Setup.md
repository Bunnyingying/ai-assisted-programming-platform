# 数据库执行说明

## 0. 文件清单

当前数据库相关文件：

- [001_init_schema.up.sql](D:/ai-assisted-programming/001_init_schema.up.sql)
- [001_init_schema.down.sql](D:/ai-assisted-programming/001_init_schema.down.sql)
- [seed.sql](D:/ai-assisted-programming/seed.sql)
- [seed-full-metadata.sql](D:/ai-assisted-programming/seed-full-metadata.sql)
- [db-schema-draft.sql](D:/ai-assisted-programming/db-schema-draft.sql)

建议使用顺序：

1. `001_init_schema.up.sql`
2. `seed.sql`
3. `seed-full-metadata.sql`

`db-schema-draft.sql` 是设计草案保留件，不建议和 `up/down` 迁移混用执行。

---

## 1. 环境要求

- PostgreSQL `14+`
- 已安装 `psql`
- 当前数据库用户有建表、建索引、建视图、建函数权限

---

## 2. 建库建议

如果你还没有数据库，可以先创建一个专用数据库：

```sql
CREATE DATABASE ai_course_platform;
```

然后连接进去：

```bash
psql -U postgres -d ai_course_platform
```

---

## 3. 执行顺序

### 3.1 执行 schema migration

```bash
psql -U postgres -d ai_course_platform -f "D:\ai-assisted-programming\001_init_schema.up.sql"
```

### 3.2 执行基础 seed

```bash
psql -U postgres -d ai_course_platform -f "D:\ai-assisted-programming\seed.sql"
```

### 3.3 执行完整资源元数据 seed

```bash
psql -U postgres -d ai_course_platform -f "D:\ai-assisted-programming\seed-full-metadata.sql"
```

---

## 4. 回滚顺序

如果需要整库结构回滚：

```bash
psql -U postgres -d ai_course_platform -f "D:\ai-assisted-programming\001_init_schema.down.sql"
```

注意：

- `down` 会删除表、视图、触发器、函数
- 数据会丢失
- 仅适合开发环境或重建场景

---

## 5. 本地验证命令

## 5.1 检查表是否创建成功

```sql
\dt
```

预期至少看到：

- `users`
- `courses`
- `resources`
- `assignments`
- `submissions`
- `download_logs`

## 5.2 检查视图是否创建成功

```sql
\dv
```

预期至少看到：

- `v_course_resource_counts`
- `v_assignment_submission_counts`

## 5.3 检查课程数量

```sql
SELECT COUNT(*) FROM courses;
```

预期：

- `11`

## 5.4 检查资源数量

```sql
SELECT COUNT(*) FROM resources;
```

预期：

- 执行 `seed.sql` 后：有一批代表性资源
- 再执行 `seed-full-metadata.sql` 后：资源数应明显增加

当前生成的完整元数据条数约为：

- `141`

## 5.5 按课次检查资源数

```sql
SELECT lesson_no, title, resource_count
FROM v_course_resource_counts
ORDER BY lesson_no;
```

## 5.6 检查作业数量

```sql
SELECT COUNT(*) FROM assignments;
```

预期：

- 至少 `4`

## 5.7 检查作业提交样例

```sql
SELECT id, assignment_id, user_id, submission_type, status
FROM submissions
ORDER BY submitted_at DESC;
```

## 5.8 检查可在线运行的 HTML 资源

```sql
SELECT id, name, course_id
FROM resources
WHERE resource_type = 'html' AND is_runnable_html = true
ORDER BY course_id, sort_order;
```

## 5.9 检查复杂资源是否被标记为仅说明

```sql
SELECT name, runtime_notes_json
FROM resources
WHERE resource_type = 'html' AND is_runnable_html = false
ORDER BY course_id, sort_order
LIMIT 20;
```

---

## 6. 推荐验证 SQL

### 6.1 查看课程主数据

```sql
SELECT lesson_no, title, status
FROM courses
ORDER BY lesson_no;
```

### 6.2 查看第 8-11 课的资源依赖标注

```sql
SELECT c.lesson_no, c.title, r.name, r.is_runnable_html, r.runtime_notes_json
FROM resources r
JOIN courses c ON c.id = r.course_id
WHERE c.lesson_no BETWEEN 8 AND 11
ORDER BY c.lesson_no, r.sort_order;
```

### 6.3 查看用户样例

```sql
SELECT role, name, email, status
FROM users
ORDER BY role;
```

预期至少包含：

- `admin@example.com`
- `teacher@example.com`
- `student@example.com`

---

## 7. 常见问题

## 7.1 执行 `up.sql` 报 `pgcrypto` 相关错误

说明：

- 当前脚本使用 `gen_random_uuid()`

解决方式：

- 确认 PostgreSQL 支持 `pgcrypto`
- 或手工启用：

```sql
CREATE EXTENSION IF NOT EXISTS pgcrypto;
```

## 7.2 执行 seed 时出现中文乱码

说明：

- 多数是终端显示编码问题，不一定是数据库存储问题

建议：

- `psql` 会话尽量使用 UTF-8
- 执行后用 `SELECT` 检查数据是否正常

## 7.3 重复执行 seed 是否会重复插入

说明：

- 当前 `seed.sql` 与 `seed-full-metadata.sql` 已使用 `ON CONFLICT DO NOTHING` 或 `ON CONFLICT DO UPDATE`
- 可以重复执行，但不建议把它当正式迁移机制

## 7.4 为什么 `seed-full-metadata.sql` 里有些 HTML 不能在线运行

说明：

- 这是业务规则，不是数据缺失
- 只有纯静态 HTML 会标记为可在线运行
- 依赖 `API / Flask / SQLite / MediaPipe / 摄像头权限` 的资源仍只做说明展示

---

## 8. 推荐开发流程

开发环境建议按下面顺序走：

1. 执行 `001_init_schema.up.sql`
2. 执行 `seed.sql`
3. 执行 `seed-full-metadata.sql`
4. 先开发课程列表和课程详情页
5. 再开发资源预览页
6. 再开发作业提交
7. 最后开发后台管理页

---

## 9. 快速执行示例

如果你想一次跑完：

```bash
psql -U postgres -d ai_course_platform -f "D:\ai-assisted-programming\001_init_schema.up.sql"
psql -U postgres -d ai_course_platform -f "D:\ai-assisted-programming\seed.sql"
psql -U postgres -d ai_course_platform -f "D:\ai-assisted-programming\seed-full-metadata.sql"
```

执行后建议立刻跑：

```sql
SELECT COUNT(*) AS course_count FROM courses;
SELECT COUNT(*) AS resource_count FROM resources;
SELECT COUNT(*) AS assignment_count FROM assignments;
SELECT COUNT(*) AS submission_count FROM submissions;
```

