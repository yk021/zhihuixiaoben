const { getSchoolById, tickets, tasks } = require("../../utils/mock");
const { ensureLogin, request } = require("../../utils/api");

function normalizeSchool(item) {
  const healthTextMap = { green: "健康", yellow: "预警", red: "危险" };
  const stageMap = { delivery: "交付期", growth: "成长期", mature: "成熟期" };
  return {
    id: item.id,
    name: item.name,
    area: `${item.city || ""}${item.district ? ` · ${item.district}` : ""}`,
    stage: stageMap[item.project_stage] || item.project_stage,
    health: item.health_level,
    healthText: healthTextMap[item.health_level] || item.health_level,
    manager: item.resident_manager_name || "驻校服务人员",
    activeRate: 0,
    scanRate: 0,
    lectureRate: 0,
    retryRate: 0,
    serviceCount: Number(item.service_count_this_month || 0),
    openTicketCount: Number(item.open_ticket_count || 0),
    overdueTicketCount: Number(item.overdue_ticket_count || 0)
  };
}

function normalizeTicket(item, schoolName) {
  const statusMap = {
    pending: "待受理",
    processing: "处理中",
    verifying: "待验证",
    resolved: "已解决",
    closed: "已关闭",
    escalated: "已升级"
  };
  return {
    id: item.id,
    title: item.title,
    priority: item.priority,
    status: statusMap[item.status] || item.status,
    owner: item.assignee_id ? `负责人 ${item.assignee_id}` : "待分派",
    slaStatus: item.sla_status,
    dueText: item.sla_status === "overdue" ? "已超时" : item.sla_status === "warning" ? "即将超时" : "正常",
    schoolName
  };
}

function normalizeDailyRecord(item) {
  return {
    id: item.id,
    title: "每日标准化服务日报",
    type: "服务日报",
    due: String(item.service_date || "").slice(0, 10),
    status: item.checkin_address_name || "已提交"
  };
}

Page({
  data: {
    school: {},
    metrics: [],
    tickets: [],
    timeline: []
  },

  async onLoad(options) {
    this.schoolId = Number(options.id);
    await this.loadRemote();
  },

  async loadRemote() {
    try {
      await ensureLogin();
      const school = normalizeSchool(await request({ url: `/api/schools/${this.schoolId}` }));
      const ticketData = await request({ url: `/api/schools/${this.schoolId}/tickets` });
      const serviceData = await request({ url: `/api/schools/${this.schoolId}/daily-service-records` });
      this.setData({
        school,
        metrics: [
          { label: "本月服务", value: String(school.serviceCount) },
          { label: "在办工单", value: String(school.openTicketCount) },
          { label: "超时工单", value: String(school.overdueTicketCount) },
          { label: "健康度", value: school.healthText }
        ],
        tickets: (ticketData.items || []).map((item) => normalizeTicket(item, school.name)),
        timeline: (serviceData.items || []).map(normalizeDailyRecord)
      });
    } catch (error) {
      this.loadMock();
    }
  },

  loadMock() {
    const options = { id: this.schoolId };
    const school = getSchoolById(options.id);
    this.setData({
      school,
      metrics: [
        { label: "日活跃", value: `${school.activeRate}%` },
        { label: "扫描率", value: `${school.scanRate}%` },
        { label: "讲评率", value: `${school.lectureRate}%` },
        { label: "重练率", value: `${school.retryRate}%` }
      ],
      tickets: tickets.filter((item) => item.schoolId === school.id),
      timeline: tasks.filter((item) => item.schoolName === school.name)
    });
  },

  createService() {
    wx.navigateTo({ url: `/pages/service-form/service-form?schoolId=${this.data.school.id}` });
  },

  assessHealth() {
    wx.navigateTo({ url: `/pages/health/health?schoolId=${this.data.school.id}` });
  },

  createDelivery() {
    wx.navigateTo({ url: `/pages/delivery-form/delivery-form?schoolId=${this.data.school.id}` });
  },

  openTicket(event) {
    wx.navigateTo({ url: `/pages/ticket-detail/ticket-detail?id=${event.currentTarget.dataset.id}` });
  }
});
