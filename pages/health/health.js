const { getSchoolById } = require("../../utils/mock");

Page({
  data: {
    school: {},
    scores: [
      { label: "应用深度", value: 72, desc: "数据分析、讲评、重练、个性化指导" },
      { label: "应用广度", value: 68, desc: "教师、班级、学科覆盖范围" },
      { label: "应用效果", value: 64, desc: "成绩变化、效率变化、管理改善" },
      { label: "满意度", value: 82, desc: "教师、学生、管理者评分" }
    ],
    result: "yellow"
  },

  onLoad(options) {
    this.setData({ school: getSchoolById(options.schoolId) });
  },

  saveAssessment() {
    wx.showModal({
      title: "评估已保存",
      content: "当前结论为黄色预警，建议创建干预计划并在 2 周后复评。",
      showCancel: false
    });
  }
});

