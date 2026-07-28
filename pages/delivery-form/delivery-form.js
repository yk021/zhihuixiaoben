const { schools, deliveryRecords } = require("../../utils/mock");

function formatDate(date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

Page({
  data: {
    schools: schools.map((item) => item.name),
    schoolIndex: 0,
    deliveryDate: formatDate(new Date()),
    grades: ["高一", "高二", "高三", "初一", "初二", "初三"],
    gradeIndex: 0,
    subjects: ["语文", "数学", "英语", "物理", "化学", "生物", "政治", "历史", "地理"],
    subjectIndex: 1,
    materialTypes: ["学案", "作业", "试卷", "其他"],
    materialTypeIndex: 0,
    paperTypes: ["16K", "8K"],
    paperTypeIndex: 0,
    content: "",
    pagesPerSet: "",
    studentCount: "",
    totalSets: 0,
    totalPages: 0,
    recentRecords: deliveryRecords
  },

  onLoad(options) {
    if (!options.schoolId) {
      return;
    }
    const index = schools.findIndex((item) => item.id === Number(options.schoolId));
    if (index >= 0) {
      this.setData({
        schoolIndex: index,
        recentRecords: deliveryRecords.filter((item) => item.schoolId === Number(options.schoolId))
      });
    }
  },

  onPickSchool(event) {
    const schoolIndex = Number(event.detail.value);
    const schoolId = schools[schoolIndex].id;
    this.setData({
      schoolIndex,
      recentRecords: deliveryRecords.filter((item) => item.schoolId === schoolId)
    });
  },

  onPickDate(event) {
    this.setData({ deliveryDate: event.detail.value });
  },

  onPickGrade(event) {
    this.setData({ gradeIndex: Number(event.detail.value) });
  },

  onPickSubject(event) {
    this.setData({ subjectIndex: Number(event.detail.value) });
  },

  onPickMaterialType(event) {
    this.setData({ materialTypeIndex: Number(event.detail.value) });
  },

  onPickPaperType(event) {
    this.setData({ paperTypeIndex: Number(event.detail.value) });
  },

  onContentInput(event) {
    this.setData({ content: event.detail.value });
  },

  onPagesInput(event) {
    this.updateTotals({ pagesPerSet: event.detail.value });
  },

  onStudentsInput(event) {
    this.updateTotals({ studentCount: event.detail.value });
  },

  updateTotals(nextValues) {
    const pagesPerSet = nextValues.pagesPerSet !== undefined ? nextValues.pagesPerSet : this.data.pagesPerSet;
    const studentCount = nextValues.studentCount !== undefined ? nextValues.studentCount : this.data.studentCount;
    const pages = Number(pagesPerSet) || 0;
    const students = Number(studentCount) || 0;

    this.setData({
      ...nextValues,
      totalSets: students,
      totalPages: pages * students
    });
  },

  submit() {
    if (!this.data.content.trim()) {
      wx.showToast({ title: "请填写资料内容", icon: "none" });
      return;
    }
    if (!Number(this.data.pagesPerSet) || !Number(this.data.studentCount)) {
      wx.showToast({ title: "请填写页数和人数", icon: "none" });
      return;
    }

    wx.showModal({
      title: "提交成功",
      content: `本次配送 ${this.data.totalSets} 套，共 ${this.data.totalPages} 页。`,
      showCancel: false,
      success: () => wx.navigateBack()
    });
  }
});
