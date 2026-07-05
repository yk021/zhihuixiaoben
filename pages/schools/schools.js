const { schools } = require("../../utils/mock");

Page({
  data: {
    schools,
    filters: ["全部", "交付期", "成长期", "成熟期", "预警"],
    activeFilter: "全部"
  },

  setFilter(event) {
    const activeFilter = event.currentTarget.dataset.value;
    let next = schools;
    if (activeFilter === "预警") {
      next = schools.filter((item) => item.health !== "green");
    } else if (activeFilter !== "全部") {
      next = schools.filter((item) => item.stage === activeFilter);
    }
    this.setData({ activeFilter, schools: next });
  },

  openSchool(event) {
    wx.navigateTo({ url: `/pages/school-detail/school-detail?id=${event.currentTarget.dataset.id}` });
  }
});

