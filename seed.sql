-- AI 编程课程资源学习平台
-- Seed data for MVP
-- 说明：
-- 1. 先执行 001_init_schema.up.sql
-- 2. 当前 seed 仅灌入课程主数据 + 代表性资源样例 + 基础作业
-- 3. 文件 URL 为占位路径，后续可替换为真实对象存储地址

BEGIN;

-- ------------------------------------------------------------
-- 1. Users
-- ------------------------------------------------------------

INSERT INTO users (id, role, name, email, password_hash, status)
VALUES
  ('00000000-0000-0000-0000-000000000001', 'admin', '平台管理员', 'admin@example.com', 'seed_admin_hash', 'active'),
  ('00000000-0000-0000-0000-000000000002', 'teacher', '张老师', 'teacher@example.com', 'seed_teacher_hash', 'active'),
  ('00000000-0000-0000-0000-000000000003', 'student', '李同学', 'student@example.com', 'seed_student_hash', 'active')
ON CONFLICT (email) DO NOTHING;

-- ------------------------------------------------------------
-- 2. Courses
-- ------------------------------------------------------------

INSERT INTO courses (
  id, lesson_no, title, full_title, summary, grade_level, duration_minutes,
  tags_json, tech_stack_json, learning_goals_json, prerequisites_json,
  cover_image_url, status, sort_order
)
VALUES
  (
    '10000000-0000-0000-0000-000000000001',
    1,
    '数学方程式检验器',
    '第1课 AI编程解决实际生活小问题：数学方程式检验器',
    '用 AI 辅助生成网页，完成一元一次方程检验器的基础功能。',
    '七年级',
    45,
    '["HTML","CSS","JavaScript","Prompt"]'::jsonb,
    '["HTML","CSS","JavaScript"]'::jsonb,
    '["理解需求拆解","完成基础网页生成","体验 AI 迭代优化"]'::jsonb,
    '[]'::jsonb,
    '/covers/course-01.png',
    'published',
    1
  ),
  (
    '10000000-0000-0000-0000-000000000002',
    2,
    '每日作息规划网页',
    '第2课 AI 编程打造个性化生活小助手：我的每日作息规划网页',
    '通过表单、DOM 操作和数据展示，完成作息规划网页。',
    '七年级',
    45,
    '["HTML","DOM","JavaScript"]'::jsonb,
    '["HTML","CSS","JavaScript"]'::jsonb,
    '["理解表单输入","掌握 DOM 增删改查","完成迭代优化"]'::jsonb,
    '[]'::jsonb,
    '/covers/course-02.png',
    'published',
    2
  ),
  (
    '10000000-0000-0000-0000-000000000003',
    3,
    '光的折射模拟',
    '第3课 模拟光的反射与折射：简单页面交互与判断',
    '用 Canvas 与条件判断完成光的折射模拟。',
    '七年级',
    45,
    '["Canvas","条件判断","三角函数"]'::jsonb,
    '["Canvas","JavaScript"]'::jsonb,
    '["理解交互逻辑","掌握 if 分支","认识 Canvas 绘图"]'::jsonb,
    '[]'::jsonb,
    '/covers/course-03.png',
    'published',
    3
  ),
  (
    '10000000-0000-0000-0000-000000000004',
    4,
    '智能时间屏保',
    '第4课 智能时间屏保：条件判断与状态管理',
    '结合 Date 对象与条件判断，制作状态感知型时间屏保。',
    '七年级',
    45,
    '["Date","状态管理","CSS"]'::jsonb,
    '["JavaScript","CSS"]'::jsonb,
    '["理解状态切换","实现时间问候","做出动态屏保"]'::jsonb,
    '[]'::jsonb,
    '/covers/course-04.png',
    'published',
    4
  ),
  (
    '10000000-0000-0000-0000-000000000005',
    5,
    'RFID刷卡开锁系统',
    '第5课 RFID刷卡开锁系统：基于条件判断的身份识别与状态响应',
    '利用数组与身份判断逻辑，模拟门禁授权系统。',
    '七年级',
    45,
    '["数组","条件判断","身份识别"]'::jsonb,
    '["JavaScript"]'::jsonb,
    '["理解授权名单","掌握身份识别逻辑","区分不同响应结果"]'::jsonb,
    '[]'::jsonb,
    '/covers/course-05.png',
    'published',
    5
  ),
  (
    '10000000-0000-0000-0000-000000000006',
    6,
    '空间几何透视切割实验室',
    '第6课 空间几何透视切割实验室：空间想象与三维可视化的编程表达',
    '用 Three.js 进行三维空间表达与几何切割可视化。',
    '七年级',
    45,
    '["Three.js","3D","空间几何"]'::jsonb,
    '["Three.js","JavaScript"]'::jsonb,
    '["理解三维坐标","认识场景与相机","完成空间几何可视化"]'::jsonb,
    '[]'::jsonb,
    '/covers/course-06.png',
    'published',
    6
  ),
  (
    '10000000-0000-0000-0000-000000000007',
    7,
    '全息地球手势互动系统',
    '第7课 全息地球手势互动系统：手势识别与三维交互',
    '结合 MediaPipe 与 Three.js，制作手势控制地球系统。',
    '七年级',
    45,
    '["MediaPipe","Three.js","手势识别"]'::jsonb,
    '["Three.js","MediaPipe"]'::jsonb,
    '["理解手势识别","掌握三维交互映射","实现地球控制"]'::jsonb,
    '[]'::jsonb,
    '/covers/course-07.png',
    'published',
    7
  ),
  (
    '10000000-0000-0000-0000-000000000008',
    8,
    '微观天气图',
    '第8课 微观天气图：API调用与数据可视化',
    '使用高德 API 与图表组件完成天气可视化。',
    '七年级',
    45,
    '["API","高德地图","Chart.js"]'::jsonb,
    '["AMap","Chart.js","JavaScript"]'::jsonb,
    '["理解 API 调用","展示天气数据","完成可视化图表"]'::jsonb,
    '[]'::jsonb,
    '/covers/course-08.png',
    'published',
    8
  ),
  (
    '10000000-0000-0000-0000-000000000009',
    9,
    'AI天气智能问答系统',
    '第9课 AI天气智能问答系统：接入大语言模型',
    '将天气数据与大语言模型结合，完成智能问答场景。',
    '七年级',
    45,
    '["LLM","GLM","天气问答"]'::jsonb,
    '["fetch","GLM","JavaScript"]'::jsonb,
    '["理解 LLM API","掌握上下文输入","完成问答页面"]'::jsonb,
    '[]'::jsonb,
    '/covers/course-09.png',
    'published',
    9
  ),
  (
    '10000000-0000-0000-0000-000000000010',
    10,
    '3D校园星空留言板',
    '第10课 3D校园星空留言板：打通前端界面与后端数据的逻辑链路',
    '结合 3D 前端、Flask 与 SQLite，完成留言板系统。',
    '七年级',
    45,
    '["Flask","SQLite","REST API"]'::jsonb,
    '["Python","Flask","SQLite","Three.js"]'::jsonb,
    '["理解前后端联动","认识数据库","完成留言系统"]'::jsonb,
    '[]'::jsonb,
    '/covers/course-10.png',
    'published',
    10
  ),
  (
    '10000000-0000-0000-0000-000000000011',
    11,
    '智慧校园导览系统',
    '第11课 综合项目：智慧校园导览系统',
    '整合 3D、手势、天气和 AI 助手，完成综合项目。',
    '七年级',
    45,
    '["综合项目","Three.js","MediaPipe","API","LLM"]'::jsonb,
    '["Three.js","MediaPipe","AMap","GLM"]'::jsonb,
    '["完成多模块整合","理解系统协作","形成综合项目能力"]'::jsonb,
    '[]'::jsonb,
    '/covers/course-11.png',
    'published',
    11
  )
ON CONFLICT (lesson_no) DO UPDATE
SET
  title = EXCLUDED.title,
  full_title = EXCLUDED.full_title,
  summary = EXCLUDED.summary,
  grade_level = EXCLUDED.grade_level,
  duration_minutes = EXCLUDED.duration_minutes,
  tags_json = EXCLUDED.tags_json,
  tech_stack_json = EXCLUDED.tech_stack_json,
  learning_goals_json = EXCLUDED.learning_goals_json,
  prerequisites_json = EXCLUDED.prerequisites_json,
  cover_image_url = EXCLUDED.cover_image_url,
  status = EXCLUDED.status,
  sort_order = EXCLUDED.sort_order,
  updated_at = NOW();

-- ------------------------------------------------------------
-- 3. Representative resources
-- ------------------------------------------------------------

INSERT INTO resources (
  id, course_id, name, resource_type, category, summary, file_url, preview_url,
  thumbnail_url, file_size, is_runnable_html, requires_runtime, runtime_notes_json,
  is_downloadable, sort_order
)
VALUES
  ('20000000-0000-0000-0000-000000000001','10000000-0000-0000-0000-000000000001','1 教学课件.pptx','pptx','课件','第1课教学课件。','/files/course-01/1-教学课件.pptx',NULL,'/thumbs/course-01-pptx.png',NULL,FALSE,FALSE,'[]'::jsonb,TRUE,1),
  ('20000000-0000-0000-0000-000000000002','10000000-0000-0000-0000-000000000001','数学方程式检验器_基础版.html','html','演示网页','第1课基础版演示网页，可在线运行。','/files/course-01/math-basic.html','/runtime/course-01/math-basic/index.html','/thumbs/course-01-html.png',NULL,TRUE,FALSE,'["纯静态 HTML，可直接在线运行"]'::jsonb,TRUE,2),
  ('20000000-0000-0000-0000-000000000003','10000000-0000-0000-0000-000000000002','3 学生任务单.docx','docx','任务单','第2课学生任务单。','/files/course-02/3-学生任务单.docx',NULL,NULL,NULL,FALSE,FALSE,'[]'::jsonb,TRUE,1),
  ('20000000-0000-0000-0000-000000000004','10000000-0000-0000-0000-000000000002','我的每日作息规划网页（迭代优化版）.html','html','演示网页','第2课迭代优化版网页，可在线运行。','/files/course-02/schedule-optimized.html','/runtime/course-02/schedule-optimized/index.html','/thumbs/course-02-html.png',NULL,TRUE,FALSE,'["纯静态 HTML，可直接在线运行"]'::jsonb,TRUE,2),
  ('20000000-0000-0000-0000-000000000005','10000000-0000-0000-0000-000000000003','01 光的折射（基础演示版）.html','html','演示网页','第3课基础演示网页，可在线运行。','/files/course-03/refraction-basic.html','/runtime/course-03/refraction-basic/index.html','/thumbs/course-03-html.png',NULL,TRUE,FALSE,'["Canvas 静态项目，可直接在线运行"]'::jsonb,TRUE,1),
  ('20000000-0000-0000-0000-000000000006','10000000-0000-0000-0000-000000000003','6 微课-光的折射.mp4','mp4','视频素材','第3课配套微课视频。','/files/course-03/refraction-video.mp4','/media/course-03/refraction-video.mp4',NULL,NULL,FALSE,FALSE,'[]'::jsonb,TRUE,2),
  ('20000000-0000-0000-0000-000000000007','10000000-0000-0000-0000-000000000004','01 智能时间屏保（基础版）.html','html','演示网页','第4课基础版屏保网页，可在线运行。','/files/course-04/time-saver-basic.html','/runtime/course-04/time-saver-basic/index.html','/thumbs/course-04-html.png',NULL,TRUE,FALSE,'["纯静态 HTML，可直接在线运行"]'::jsonb,TRUE,1),
  ('20000000-0000-0000-0000-000000000008','10000000-0000-0000-0000-000000000005','01 RFID刷卡开锁系统设计.html','html','演示网页','第5课系统设计演示网页，可在线运行。','/files/course-05/rfid-design.html','/runtime/course-05/rfid-design/index.html','/thumbs/course-05-html.png',NULL,TRUE,FALSE,'["纯静态 HTML，可直接在线运行"]'::jsonb,TRUE,1),
  ('20000000-0000-0000-0000-000000000009','10000000-0000-0000-0000-000000000006','01 认识空间直角坐标系.html','html','演示网页','第6课 Three.js 3D 页面。','/files/course-06/3d-coordinate.html','/runtime/course-06/3d-coordinate/index.html','/thumbs/course-06-html.png',NULL,TRUE,FALSE,'["Three.js 前端静态资源，可在线运行"]'::jsonb,TRUE,1),
  ('20000000-0000-0000-0000-000000000010','10000000-0000-0000-0000-000000000007','index1.html','html','演示网页','第7课手势互动地球页面。','/files/course-07/index1.html',NULL,'/thumbs/course-07-html.png',NULL,FALSE,TRUE,'["依赖 MediaPipe 与摄像头权限，仅展示说明，不在线运行"]'::jsonb,TRUE,1),
  ('20000000-0000-0000-0000-000000000011','10000000-0000-0000-0000-000000000008','index1.html','html','演示网页','第8课微观天气图页面。','/files/course-08/index1.html',NULL,'/thumbs/course-08-html.png',NULL,FALSE,TRUE,'["依赖高德天气 API，不在线运行"]'::jsonb,TRUE,1),
  ('20000000-0000-0000-0000-000000000012','10000000-0000-0000-0000-000000000008','8 城市编码对照表AMap_adcode_citycode.xlsx','xlsx','附件','高德城市编码表。','/files/course-08/amap-city-code.xlsx',NULL,NULL,NULL,FALSE,FALSE,'[]'::jsonb,TRUE,2),
  ('20000000-0000-0000-0000-000000000013','10000000-0000-0000-0000-000000000009','index.html','html','演示网页','第9课 AI 天气问答页面。','/files/course-09/index.html',NULL,'/thumbs/course-09-html.png',NULL,FALSE,TRUE,'["依赖高德 API 与智谱 GLM，不在线运行"]'::jsonb,TRUE,1),
  ('20000000-0000-0000-0000-000000000014','10000000-0000-0000-0000-000000000010','index.html','html','演示网页','第10课 3D 校园星空留言板前端。','/files/course-10/index.html',NULL,'/thumbs/course-10-html.png',NULL,FALSE,TRUE,'["依赖 Flask 与 SQLite，不在线运行"]'::jsonb,TRUE,1),
  ('20000000-0000-0000-0000-000000000015','10000000-0000-0000-0000-000000000010','app.py','py','运行说明','第10课 Flask 后端主程序。','/files/course-10/app.py',NULL,NULL,NULL,FALSE,TRUE,'["需要本地 Python 与 Flask 环境"]'::jsonb,TRUE,2),
  ('20000000-0000-0000-0000-000000000016','10000000-0000-0000-0000-000000000010','messages.db','db','附件','第10课 SQLite 数据库示例文件。','/files/course-10/messages.db',NULL,NULL,NULL,FALSE,TRUE,'["仅下载查看，不在线运行"]'::jsonb,TRUE,3),
  ('20000000-0000-0000-0000-000000000017','10000000-0000-0000-0000-000000000011','index.html','html','演示网页','第11课 智慧校园导览系统主页面。','/files/course-11/index.html',NULL,'/thumbs/course-11-html.png',NULL,FALSE,TRUE,'["依赖 Three.js、MediaPipe、高德 API、GLM，不在线运行"]'::jsonb,TRUE,1),
  ('20000000-0000-0000-0000-000000000018','10000000-0000-0000-0000-000000000011','6 校园手绘2d平面图.png','png','视频素材','第11课校园手绘平面图素材。','/files/course-11/campus-map.png','/media/course-11/campus-map.png',NULL,NULL,FALSE,FALSE,'[]'::jsonb,TRUE,2)
ON CONFLICT (id) DO NOTHING;

-- ------------------------------------------------------------
-- 4. Assignments
-- ------------------------------------------------------------

INSERT INTO assignments (
  id, course_id, title, description, submission_types_json, is_active, due_at, sort_order
)
VALUES
  ('30000000-0000-0000-0000-000000000001','10000000-0000-0000-0000-000000000001','第1课课后作业','提交你设计的数学方程式检验器思路或页面链接。','["text","link"]'::jsonb,TRUE,NULL,1),
  ('30000000-0000-0000-0000-000000000002','10000000-0000-0000-0000-000000000003','第3课课后作业','提交你完成的光的折射页面说明或文件。','["text","file","link"]'::jsonb,TRUE,NULL,1),
  ('30000000-0000-0000-0000-000000000003','10000000-0000-0000-0000-000000000008','第8课课后作业','提交你对天气 API 调用结果的分析。','["text","file"]'::jsonb,TRUE,NULL,1),
  ('30000000-0000-0000-0000-000000000004','10000000-0000-0000-0000-000000000011','第11课综合项目提交','提交智慧校园导览系统的最终成果说明。','["text","file","link"]'::jsonb,TRUE,NULL,1),
  ('30000000-0000-0000-0000-000000000005','10000000-0000-0000-0000-000000000002','第2课课后作业','提交你完成的每日作息规划网页或页面链接。','["text","file","link"]'::jsonb,TRUE,NULL,1),
  ('30000000-0000-0000-0000-000000000006','10000000-0000-0000-0000-000000000004','第4课课后作业','提交你完成的智能时间屏保作品或说明文档。','["text","file","link"]'::jsonb,TRUE,NULL,1),
  ('30000000-0000-0000-0000-000000000007','10000000-0000-0000-0000-000000000005','第5课课后作业','提交你的 RFID 刷卡开锁系统方案或运行截图。','["text","file","link"]'::jsonb,TRUE,NULL,1),
  ('30000000-0000-0000-0000-000000000008','10000000-0000-0000-0000-000000000006','第6课课后作业','提交你的 Three.js 空间几何可视化作品或说明。','["text","file","link"]'::jsonb,TRUE,NULL,1),
  ('30000000-0000-0000-0000-000000000009','10000000-0000-0000-0000-000000000007','第7课课后作业','提交你的全息地球手势互动系统作品或说明。','["text","file","link"]'::jsonb,TRUE,NULL,1),
  ('30000000-0000-0000-0000-000000000010','10000000-0000-0000-0000-000000000009','第9课课后作业','提交你的 AI 天气智能问答页面或使用说明。','["text","file","link"]'::jsonb,TRUE,NULL,1),
  ('30000000-0000-0000-0000-000000000011','10000000-0000-0000-0000-000000000010','第10课课后作业','提交你的 3D 校园星空留言板或 Flask 后端说明。','["text","file","link"]'::jsonb,TRUE,NULL,1)
ON CONFLICT (id) DO NOTHING;
ON CONFLICT (id) DO NOTHING;

-- ------------------------------------------------------------
-- 5. Example submissions
-- ------------------------------------------------------------

INSERT INTO submissions (
  id, assignment_id, course_id, user_id, submission_type, text_content, file_url, link_url, status, review_comment, submitted_at
)
VALUES
  (
    '40000000-0000-0000-0000-000000000001',
    '30000000-0000-0000-0000-000000000001',
    '10000000-0000-0000-0000-000000000001',
    '00000000-0000-0000-0000-000000000003',
    'text',
    '我设计了一个可以输入方程并判断答案是否正确的网页。',
    NULL,
    NULL,
    'submitted',
    NULL,
    NOW()
  ),
  (
    '40000000-0000-0000-0000-000000000002',
    '30000000-0000-0000-0000-000000000003',
    '10000000-0000-0000-0000-000000000008',
    '00000000-0000-0000-0000-000000000003',
    'file',
    NULL,
    '/uploads/submissions/weather-analysis.pdf',
    NULL,
    'reviewed',
    '已查看，分析结构完整。',
    NOW()
  )
ON CONFLICT (id) DO NOTHING;

-- ------------------------------------------------------------
-- 6. Example download logs
-- ------------------------------------------------------------

INSERT INTO download_logs (
  id, user_id, resource_id, course_id, downloaded_at
)
VALUES
  (
    '50000000-0000-0000-0000-000000000001',
    '00000000-0000-0000-0000-000000000003',
    '20000000-0000-0000-0000-000000000002',
    '10000000-0000-0000-0000-000000000001',
    NOW()
  ),
  (
    '50000000-0000-0000-0000-000000000002',
    '00000000-0000-0000-0000-000000000002',
    '20000000-0000-0000-0000-000000000011',
    '10000000-0000-0000-0000-000000000008',
    NOW()
  )
ON CONFLICT (id) DO NOTHING;

COMMIT;

