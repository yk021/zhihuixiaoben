const { tickets } = require("../../utils/mock");
const { ensureLogin, request } = require("../../utils/api");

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
    no: item.ticket_no,
    title: item.title,
    schoolName,
    priority: item.priority,
    status: statusMap[item.status] || item.status,
    slaStatus: item.sla_status,
    owner: item.assignee_id ? `负责人 ${item.assignee_id}` : "待分派",
    dueText: item.sla_status === "overdue" ? "已超时" : item.sla_status === "warning" ? "即将超时" : "正常"
  };
}

Page({
  data: {
    tabs: ["全部", "待受理", "处理中", "已超时", "已关闭"],
    activeTab: "全部",
    tickets,
    allTickets: tickets
  },

  async onLoad() {
    await this.loadTickets();
  },

  async onShow() {
    await this.loadTickets();
  },

  async loadTickets() {
    try {
      await ensureLogin();
      const schoolsData = await request({ url: "/api/my-schools" });
      const school = (schoolsData.items || [])[0];
      if (!school) return;
      const data = await request({ url: `/api/schools/${school.id}/tickets` });
      const allTickets = (data.items || []).map((item) => normalizeTicket(item, school.name));
      this.setData({ tickets: allTickets, allTickets });
    } catch (error) {
      this.setData({ tickets, allTickets: tickets });
    }
  },

  setTab(event) {
    const activeTab = event.currentTarget.dataset.value;
    let next = this.data.allTickets;
    if (activeTab === "已超时") {
      next = this.data.allTickets.filter((item) => item.slaStatus === "overdue");
    } else if (activeTab !== "全部") {
      next = this.data.allTickets.filter((item) => item.status === activeTab);
    }
    this.setData({ activeTab, tickets: next });
  },

  openTicket(event) {
    wx.navigateTo({ url: `/pages/ticket-detail/ticket-detail?id=${event.currentTarget.dataset.id}` });
  },

  openDraft() {
    wx.navigateTo({ url: "/pages/ticket-draft/ticket-draft" });
  }
});
