const { getSchoolById, tickets, tasks } = require("../../utils/mock");

Page({
  data: {
    school: {},
    metrics: [],
    tickets: [],
    timeline: []
  },

  onLoad(options) {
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
