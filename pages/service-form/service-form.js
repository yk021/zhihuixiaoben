Page({
  data: {
    schools: ["郑州市第十八中学", "兰考第二高级中学", "开封祥符高级中学"],
    types: ["平台应用指导", "技术支持", "硬件运维", "资源分发", "数据分析", "教师沟通", "管理者沟通", "教研活动", "业务回顾"],
    targets: ["学校管理者", "一线教师", "学生", "家长", "驻校团队"],
    schoolIndex: 0,
    typeIndex: 0,
    targetIndex: 1
  },

  onPickSchool(event) {
    this.setData({ schoolIndex: Number(event.detail.value) });
  },

  onPickType(event) {
    this.setData({ typeIndex: Number(event.detail.value) });
  },

  onPickTarget(event) {
    this.setData({ targetIndex: Number(event.detail.value) });
  },

  submit() {
    wx.showToast({ title: "服务记录已提交", icon: "success" });
    setTimeout(() => wx.navigateBack(), 600);
  }
});
