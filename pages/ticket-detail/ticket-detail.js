const { getTicketById } = require("../../utils/mock");

Page({
  data: {
    ticket: {}
  },

  onLoad(options) {
    this.setData({ ticket: getTicketById(options.id) });
  },

  updateTicket() {
    wx.showToast({ title: "已记录处理进展", icon: "success" });
  },

  toKnowledge() {
    wx.navigateTo({ url: "/pages/knowledge/knowledge" });
  }
});

