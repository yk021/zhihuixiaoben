const { reports } = require("../../utils/mock");
const { ensureLogin, request } = require("../../utils/api");

function formatDate(value) {
  return String(value || "").slice(0, 10);
}

function normalizeReport(item) {
  const statusMap = {
    draft: "草稿",
    pending_review: "待审核",
    rejected: "退回修改",
    published: "已发布",
    archived: "已归档"
  };
  return {
    id: item.id,
    title: item.title,
    schoolName: item.school_name,
    type: item.report_type === "weekly" ? "每周服务报告" : item.report_type,
    status: statusMap[item.status] || item.status,
    rawStatus: item.status,
    period: item.period_label || `${formatDate(item.period_start)} 至 ${formatDate(item.period_end)}`,
    summary: item.summary || "暂无摘要"
  };
}

Page({
  data: {
    reports,
    canReview: false
  },

  async onLoad() {
    await this.loadReports();
  },

  async onShow() {
    await this.loadReports();
  },

  async loadReports() {
    try {
      const user = await ensureLogin();
      const data = await request({ url: "/api/reports" });
      this.setData({
        reports: (data.items || []).map(normalizeReport),
        canReview: ["区域经理", "系统管理员"].includes(user.role_name)
      });
    } catch (error) {
      this.setData({ reports });
    }
  },

  async createWeeklyReport() {
    wx.showLoading({ title: "生成中" });
    try {
      await ensureLogin();
      const schools = await request({ url: "/api/my-schools" });
      const school = (schools.items || [])[0];
      if (!school) {
        throw new Error("暂无可生成报告的学校");
      }
      const now = new Date();
      const day = now.getDay() || 7;
      const start = new Date(now);
      start.setDate(now.getDate() - day + 1);
      const end = new Date(start);
      end.setDate(start.getDate() + 6);
      const format = (date) => {
        const year = date.getFullYear();
        const month = String(date.getMonth() + 1).padStart(2, "0");
        const dateValue = String(date.getDate()).padStart(2, "0");
        return `${year}-${month}-${dateValue}`;
      };
      const weekNo = Math.ceil((((now - new Date(now.getFullYear(), 0, 1)) / 86400000) + 1) / 7);
      await request({
        url: "/api/reports",
        method: "POST",
        data: {
          school_id: school.id,
          report_type: "weekly",
          period_label: `${now.getFullYear()}年第${weekNo}周`,
          period_start: format(start),
          period_end: format(end),
          title: `${school.name}每周服务报告`,
          content: { highlights: ["由小程序生成周报草稿"] },
          sources: {},
          summary: "系统已生成本周服务报告草稿，待补充服务亮点和风险建议。"
        }
      });
      wx.hideLoading();
      wx.showToast({ title: "周报草稿已生成", icon: "success" });
      await this.loadReports();
    } catch (error) {
      wx.hideLoading();
      wx.showToast({ title: error.message || "生成失败", icon: "none" });
    }
  },

  previewReport(event) {
    const id = event.currentTarget.dataset.id;
    const report = this.data.reports.find((item) => item.id === Number(id));
    wx.showModal({
      title: report.title,
      content: report.summary,
      showCancel: false
    });
  },

  async publishReport(event) {
    const id = event.currentTarget.dataset.id;
    wx.showLoading({ title: "发布中" });
    try {
      await request({
        url: `/api/reports/${id}/status`,
        method: "PATCH",
        data: {
          status: "published",
          review_comment: "区域经理确认发布"
        }
      });
      wx.hideLoading();
      wx.showToast({ title: "报告已发布", icon: "success" });
      await this.loadReports();
    } catch (error) {
      wx.hideLoading();
      wx.showToast({ title: error.message || "发布失败", icon: "none" });
    }
  }
});
