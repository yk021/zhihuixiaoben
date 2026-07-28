const { schools, tickets, tasks } = require("../../utils/mock");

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
    warningSchools: [],
    tasks: [],
    trend: [
      { label: "作业扫描率", value: "72%" },
      { label: "精准讲评率", value: "61%" },
      { label: "错题重练率", value: "38%" },
      { label: "满意度", value: "82" }
    ]
  },

  onLoad() {
    const app = getApp();
    this.setData({
      user: app.globalData.currentUser,
      warningSchools: schools.filter((item) => item.health !== "green"),
      tasks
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

  openTicket() {
    const activeTicket = tickets.find((item) => item.status !== "已关闭");
    wx.navigateTo({ url: `/pages/ticket-detail/ticket-detail?id=${activeTicket.id}` });
  }
});
