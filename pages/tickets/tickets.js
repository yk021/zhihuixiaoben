const { tickets } = require("../../utils/mock");

Page({
  data: {
    tabs: ["全部", "待受理", "处理中", "已超时", "已关闭"],
    activeTab: "全部",
    tickets
  },

  setTab(event) {
    const activeTab = event.currentTarget.dataset.value;
    let next = tickets;
    if (activeTab === "已超时") {
      next = tickets.filter((item) => item.slaStatus === "overdue");
    } else if (activeTab !== "全部") {
      next = tickets.filter((item) => item.status === activeTab);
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
