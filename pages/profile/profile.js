Page({
  data: {
    user: {},
    stats: [
      { label: "负责学校", value: "3" },
      { label: "本月服务", value: "73" },
      { label: "SLA 达标", value: "94%" },
      { label: "满意度", value: "84" }
    ],
    entries: ["知识库", "报告模板", "指标说明", "系统设置"]
  },

  onLoad() {
    this.setData({ user: getApp().globalData.currentUser });
  },

  openKnowledge(event) {
    if (event.currentTarget.dataset.name === "知识库") {
      wx.navigateTo({ url: "/pages/knowledge/knowledge" });
    } else {
      wx.showToast({ title: "后续版本开放", icon: "none" });
    }
  }
});

