const { reports } = require("../../utils/mock");

Page({
  data: { reports },

  previewReport(event) {
    const id = event.currentTarget.dataset.id;
    const report = reports.find((item) => item.id === Number(id));
    wx.showModal({
      title: report.title,
      content: report.summary,
      showCancel: false
    });
  }
});

