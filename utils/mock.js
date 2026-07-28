const schools = [
  {
    id: 1,
    name: "郑州市第十八中学",
    area: "郑州一区",
    stage: "成长期",
    health: "yellow",
    healthText: "预警",
    manager: "张明",
    students: 1820,
    teachers: 96,
    activeRate: 68,
    scanRate: 72,
    lectureRate: 61,
    retryRate: 38,
    satisfaction: 82,
    serviceCount: 24,
    alertReason: "错题重练率连续两周低于阶段目标"
  },
  {
    id: 2,
    name: "兰考第二高级中学",
    area: "兰考县",
    stage: "交付期",
    health: "green",
    healthText: "健康",
    manager: "李娜",
    students: 960,
    teachers: 54,
    activeRate: 76,
    scanRate: 64,
    lectureRate: 56,
    retryRate: 34,
    satisfaction: 88,
    serviceCount: 18,
    alertReason: "基础流程运行稳定"
  },
  {
    id: 3,
    name: "开封祥符高级中学",
    area: "祥符区",
    stage: "成熟期",
    health: "red",
    healthText: "危险",
    manager: "周宇",
    students: 2460,
    teachers: 128,
    activeRate: 49,
    scanRate: 58,
    lectureRate: 46,
    retryRate: 22,
    satisfaction: 70,
    serviceCount: 31,
    alertReason: "平台日活下降 24%，教师反馈明显减少"
  }
];

const tickets = [
  {
    id: 101,
    no: "TK20260704001",
    title: "扫描仪批量识别失败",
    schoolId: 1,
    schoolName: "郑州市第十八中学",
    priority: "P2",
    status: "处理中",
    slaStatus: "warning",
    owner: "张明",
    submitter: "九年级数学组",
    dueText: "剩余 1小时20分",
    createdAt: "2026-07-04 09:18",
    description: "九年级数学作业扫描后部分答题卡识别失败，影响上午讲评。",
    logs: [
      { time: "09:20", user: "张明", action: "已响应，正在现场排查扫描参数" },
      { time: "09:42", user: "张明", action: "确认纸张定位偏移，已重新校准设备" }
    ]
  },
  {
    id: 102,
    no: "TK20260704002",
    title: "教师端讲评报告加载慢",
    schoolId: 3,
    schoolName: "开封祥符高级中学",
    priority: "P3",
    status: "待受理",
    slaStatus: "overdue",
    owner: "周宇",
    submitter: "七年级英语组",
    dueText: "已超时 18分",
    createdAt: "2026-07-04 10:05",
    description: "英语组打开班级讲评报告时加载超过 30 秒。",
    logs: [
      { time: "10:05", user: "系统", action: "工单已创建，等待负责人受理" }
    ]
  },
  {
    id: 103,
    no: "TK20260703007",
    title: "新增班级账号权限确认",
    schoolId: 2,
    schoolName: "兰考第二高级中学",
    priority: "P4",
    status: "已关闭",
    slaStatus: "normal",
    owner: "李娜",
    submitter: "教务处",
    dueText: "按时关闭",
    createdAt: "2026-07-03 15:22",
    description: "新初一 2 个班级需要开通平台账号。",
    logs: [
      { time: "15:30", user: "李娜", action: "已完成班级和教师账号配置" },
      { time: "16:10", user: "教务处", action: "确认可正常登录，工单关闭" }
    ]
  }
];

const reports = [
  {
    id: 201,
    title: "郑州市第十八中学 6月服务报告",
    schoolName: "郑州市第十八中学",
    type: "月度服务报告",
    status: "待审核",
    period: "2026-06-01 至 2026-06-30",
    summary: "本月完成服务 24 次，工单 11 个，SLA 达标率 93%。"
  },
  {
    id: 202,
    title: "兰考第二高级中学 交付期周报",
    schoolName: "兰考第二高级中学",
    type: "服务周报",
    status: "已发布",
    period: "2026-06-24 至 2026-06-30",
    summary: "完成上线培训 3 场，教师覆盖率 92%。"
  },
  {
    id: 203,
    title: "开封祥符高级中学 二季度业务回顾",
    schoolName: "开封祥符高级中学",
    type: "季度业务回顾",
    status: "草稿",
    period: "2026-04-01 至 2026-06-30",
    summary: "应用深度不足，建议启动专项干预计划。"
  }
];

const tasks = [
  { id: 1, type: "巡检", schoolName: "郑州市第十八中学", title: "扫描仪晨检", due: "08:30", status: "已完成" },
  { id: 2, type: "工单", schoolName: "开封祥符高级中学", title: "讲评报告加载慢", due: "11:00", status: "待处理" },
  { id: 3, type: "培训", schoolName: "兰考第二高级中学", title: "高一教师平台实操", due: "15:30", status: "未开始" }
];

const knowledge = [
  { id: 301, category: "故障处理", title: "扫描仪识别失败排查 SOP", tags: "扫描仪,答题卡,校准", updatedAt: "2026-06-28" },
  { id: 302, category: "平台培训", title: "教师端精准讲评 20 分钟培训脚本", tags: "讲评,教师培训", updatedAt: "2026-06-20" },
  { id: 303, category: "数据分析", title: "作业扫描率下降的根因诊断清单", tags: "扫描率,健康度", updatedAt: "2026-06-16" }
];

const deliveryRecords = [
  {
    id: 401,
    schoolId: 1,
    schoolName: "郑州市第十八中学",
    deliveryDate: "2026-07-28",
    grade: "高一",
    subject: "数学",
    materialType: "学案",
    paperType: "16K",
    content: "暑期衔接练习讲义",
    pagesPerSet: 12,
    studentCount: 420,
    totalPages: 5040,
    creator: "张明"
  },
  {
    id: 402,
    schoolId: 2,
    schoolName: "兰考第二高级中学",
    deliveryDate: "2026-07-26",
    grade: "高二",
    subject: "英语",
    materialType: "作业",
    paperType: "8K",
    content: "阅读理解专项训练",
    pagesPerSet: 8,
    studentCount: 360,
    totalPages: 2880,
    creator: "李娜"
  }
];

function getSchoolById(id) {
  return schools.find((item) => item.id === Number(id)) || schools[0];
}

function getTicketById(id) {
  return tickets.find((item) => item.id === Number(id)) || tickets[0];
}

module.exports = {
  schools,
  tickets,
  reports,
  tasks,
  knowledge,
  deliveryRecords,
  getSchoolById,
  getTicketById
};
