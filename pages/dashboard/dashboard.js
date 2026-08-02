const { schools, tickets, deliveryRecords } = require("../../utils/mock");
const { ensureLogin, request } = require("../../utils/api");

function normalizeSchool(item) {
  const healthTextMap = { green: "健康", yellow: "预警", red: "危险" };
  const stageMap = { delivery: "交付期", growth: "成长期", mature: "成熟期" };
  return {
    id: item.id,
    name: item.name,
    area: item.city || item.org_name || "负责学校",
    stage: stageMap[item.project_stage] || item.project_stage || "项目阶段",
    health: item.health_level || "green",
    healthText: healthTextMap[item.health_level] || "健康",
    manager: item.resident_manager_name || "驻校服务人员",
    serviceCount: Number(item.service_count_this_month || 0),
    alertReason: item.health_level === "green" ? "基础流程运行稳定" : "需关注学校服务和工单风险"
  };
}

Page({
  data: {
    user: {},
    metrics: [
      { label: "待处理工单", value: "2" },
      { label: "SLA 风险", value: "1" },
      { label: "预警学校", value: "2" },
      { label: "今日待办", value: "3" }
    ],
    actions: [
      { key: "ticket", label: "建工单", icon: "单" },
      { key: "service", label: "记服务", icon: "服" },
      { key: "delivery", label: "配送", icon: "配" },
      { key: "operation", label: "作业", icon: "业" }
    ],
    priorityItems: [],
    warningSchools: [],
    trend: [
      { label: "作业扫描率", value: "72%" },
      { label: "精准讲评率", value: "61%" },
      { label: "错题重练率", value: "38%" },
      { label: "满意度", value: "82" }
    ]
  },

  async onLoad() {
    await this.loadRemoteData();
  },

  async onShow() {
    await this.loadRemoteData();
  },

  async loadRemoteData() {
    const app = getApp();
    try {
      const user = await ensureLogin();
      const schoolData = await request({ url: "/api/my-schools" });
      const remoteSchools = (schoolData.items || []).map(normalizeSchool);
      const firstSchool = remoteSchools[0];
      const ticketData = firstSchool ? await request({ url: `/api/schools/${firstSchool.id}/tickets` }) : { items: [] };
      const remoteTickets = (ticketData.items || []).map((item) => ({
        id: item.id,
        title: item.title,
        schoolName: firstSchool ? firstSchool.name : "学校",
        priority: item.priority,
        slaStatus: item.sla_status,
        dueText: item.sla_status === "overdue" ? "已超时" : item.sla_status === "warning" ? "即将超时" : "正常",
        status: item.status
      }));
      this.applyDashboardData({
        user: {
          id: user.id,
          name: user.name,
          roleName: user.role_name || "驻校服务人员",
          orgName: app.globalData.currentUser.orgName,
          schoolCount: remoteSchools.length
        },
        schools: remoteSchools,
        tickets: remoteTickets,
        deliveries: []
      });
    } catch (error) {
      this.applyDashboardData({
        user: app.globalData.currentUser,
        schools,
        tickets,
        deliveries: deliveryRecords
      });
    }
  },

  applyDashboardData({ user, schools: schoolItems, tickets: ticketItems, deliveries }) {
    const activeTickets = ticketItems.filter((item) => !["已关闭", "closed", "canceled"].includes(item.status));
    const overdueTickets = activeTickets.filter((item) => item.slaStatus === "overdue");
    const warningTickets = activeTickets.filter((item) => item.slaStatus === "warning");
    const latestDelivery = deliveries[0];

    this.setData({
      user,
      metrics: [
        { label: "待处理工单", value: String(activeTickets.length) },
        { label: "SLA 风险", value: String(overdueTickets.length + warningTickets.length) },
        { label: "预警学校", value: String(schoolItems.filter((item) => item.health !== "green").length) },
        { label: "本周配送页数", value: String(deliveries.reduce((sum, item) => sum + item.totalPages, 0)) }
      ],
      priorityItems: [
        ...overdueTickets.map((item) => ({
          id: `ticket-${item.id}`,
          kind: "工单",
          title: item.title,
          meta: `${item.schoolName} · ${item.dueText}`,
          tag: item.priority,
          tagClass: "tag-red",
          action: "ticket",
          refId: item.id
        })),
        ...warningTickets.map((item) => ({
          id: `ticket-${item.id}`,
          kind: "工单",
          title: item.title,
          meta: `${item.schoolName} · ${item.dueText}`,
          tag: item.priority,
          tagClass: "tag-yellow",
          action: "ticket",
          refId: item.id
        })),
        ...(latestDelivery ? [{
          id: `delivery-${latestDelivery.id}`,
          kind: "配送",
          title: `${latestDelivery.grade}${latestDelivery.subject}${latestDelivery.materialType}配送登记`,
          meta: `${latestDelivery.schoolName} · ${latestDelivery.pagesPerSet}页/套 · ${latestDelivery.studentCount}人 · ${latestDelivery.paperType}`,
          tag: `${latestDelivery.totalPages}页`,
          tagClass: "tag-blue",
          action: "delivery",
          refId: latestDelivery.schoolId
        }] : [])
      ],
      warningSchools: schoolItems.filter((item) => item.health !== "green")
    });
  },

  handleAction(event) {
    const { key } = event.currentTarget.dataset;
    if (key === "service") {
      wx.navigateTo({ url: "/pages/service-form/service-form" });
      return;
    }
    if (key === "ticket") {
      wx.switchTab({ url: "/pages/tickets/tickets" });
      return;
    }
    if (key === "delivery") {
      wx.navigateTo({ url: "/pages/delivery-form/delivery-form" });
      return;
    }
    if (key === "operation") {
      wx.showToast({ title: "模块原型已预留", icon: "none" });
    }
  },

  openSchool(event) {
    wx.navigateTo({ url: `/pages/school-detail/school-detail?id=${event.currentTarget.dataset.id}` });
  },

  openPriorityItem(event) {
    const { action, refId } = event.currentTarget.dataset;
    if (action === "ticket") {
      wx.navigateTo({ url: `/pages/ticket-detail/ticket-detail?id=${refId}` });
      return;
    }
    if (action === "delivery") {
      wx.navigateTo({ url: `/pages/delivery-form/delivery-form?schoolId=${refId}` });
    }
  },

  openTicket() {
    const activeTicket = tickets.find((item) => item.status !== "已关闭");
    wx.navigateTo({ url: `/pages/ticket-detail/ticket-detail?id=${activeTicket.id}` });
  }
});
