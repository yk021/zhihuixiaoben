const { schools, tickets, deliveryRecords } = require("../../utils/mock");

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

  onLoad() {
    const app = getApp();
    const activeTickets = tickets.filter((item) => item.status !== "已关闭");
    const overdueTickets = activeTickets.filter((item) => item.slaStatus === "overdue");
    const warningTickets = activeTickets.filter((item) => item.slaStatus === "warning");
    const latestDelivery = deliveryRecords[0];

    this.setData({
      user: app.globalData.currentUser,
      metrics: [
        { label: "待处理工单", value: String(activeTickets.length) },
        { label: "SLA 风险", value: String(overdueTickets.length + warningTickets.length) },
        { label: "预警学校", value: String(schools.filter((item) => item.health !== "green").length) },
        { label: "本周配送页数", value: String(deliveryRecords.reduce((sum, item) => sum + item.totalPages, 0)) }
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
        {
          id: `delivery-${latestDelivery.id}`,
          kind: "配送",
          title: `${latestDelivery.grade}${latestDelivery.subject}${latestDelivery.materialType}配送登记`,
          meta: `${latestDelivery.schoolName} · ${latestDelivery.pagesPerSet}页/套 · ${latestDelivery.studentCount}人 · ${latestDelivery.paperType}`,
          tag: `${latestDelivery.totalPages}页`,
          tagClass: "tag-blue",
          action: "delivery",
          refId: latestDelivery.schoolId
        }
      ],
      warningSchools: schools.filter((item) => item.health !== "green")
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
