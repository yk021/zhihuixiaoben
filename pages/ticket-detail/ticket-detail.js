const { getTicketById } = require("../../utils/mock");
const { ensureLogin, request } = require("../../utils/api");

function normalizeTicket(item) {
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
    schoolName: item.school_name || `学校 ${item.school_id}`,
    priority: item.priority,
    status: statusMap[item.status] || item.status,
    rawStatus: item.status,
    slaStatus: item.sla_status,
    owner: item.assignee_id ? `负责人 ${item.assignee_id}` : "待分派",
    submitter: item.submitter_name || "教师反馈",
    dueText: item.sla_status === "overdue" ? "已超时" : item.sla_status === "warning" ? "即将超时" : "正常",
    createdAt: String(item.created_at || "").replace("T", " ").slice(0, 16),
    description: item.description,
    logs: (item.logs || []).map((log) => ({
      time: String(log.created_at || "").replace("T", " ").slice(0, 16),
      user: log.operator_name || "系统",
      action: log.content || log.action
    }))
  };
}

Page({
  data: {
    ticket: {},
    processText: ""
  },

  async onLoad(options) {
    this.ticketId = Number(options.id);
    await this.loadTicket();
  },

  async loadTicket() {
    try {
      await ensureLogin();
      const data = await request({ url: `/api/tickets/${this.ticketId}` });
      this.setData({ ticket: normalizeTicket(data) });
    } catch (error) {
      this.setData({ ticket: getTicketById(this.ticketId) });
    }
  },

  onProcessInput(event) {
    this.setData({ processText: event.detail.value });
  },

  async updateTicket() {
    const content = this.data.processText.trim() || "已记录现场处理进展";
    wx.showLoading({ title: "保存中" });
    try {
      await request({
        url: `/api/tickets/${this.ticketId}/logs`,
        method: "POST",
        data: { action: "update", content }
      });
      if (this.data.ticket.rawStatus === "pending") {
        await request({
          url: `/api/tickets/${this.ticketId}/status`,
          method: "PATCH",
          data: { status: "processing", content: "工单已受理并开始处理" }
        });
      }
      wx.hideLoading();
      wx.showToast({ title: "已记录进展", icon: "success" });
      this.setData({ processText: "" });
      await this.loadTicket();
    } catch (error) {
      wx.hideLoading();
      wx.showToast({ title: error.message || "保存失败", icon: "none" });
    }
  },

  toKnowledge() {
    wx.navigateTo({ url: "/pages/knowledge/knowledge" });
  }
});
