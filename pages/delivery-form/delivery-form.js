const { schools, deliveryRecords } = require("../../utils/mock");
const { ensureLogin, request } = require("../../utils/api");

function formatDate(date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

Page({
  data: {
    schools: schools.map((item) => item.name),
    schoolItems: schools.map((item) => ({ id: item.id, name: item.name })),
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
    this.loadSchools(options);
  },

  async loadSchools(options = {}) {
    try {
      await ensureLogin();
      const data = await request({ url: "/api/my-schools" });
      const schoolItems = (data.items || []).map((item) => ({ id: item.id, name: item.name }));
      const schoolIndex = options.schoolId
        ? Math.max(0, schoolItems.findIndex((item) => item.id === Number(options.schoolId)))
        : 0;
      this.setData({
        schoolItems,
        schools: schoolItems.map((item) => item.name),
        schoolIndex
      });
      await this.loadRecentRecords();
    } catch (error) {
      if (!options.schoolId) return;
      const index = schools.findIndex((item) => item.id === Number(options.schoolId));
      if (index >= 0) {
        this.setData({
          schoolIndex: index,
          recentRecords: deliveryRecords.filter((item) => item.schoolId === Number(options.schoolId))
        });
      }
    }
  },

  onPickSchool(event) {
    const schoolIndex = Number(event.detail.value);
    const schoolId = this.data.schoolItems[schoolIndex].id;
    this.setData({
      schoolIndex
    });
    this.loadRecentRecords(schoolId);
  },

  async loadRecentRecords(schoolId = this.data.schoolItems[this.data.schoolIndex].id) {
    try {
      const data = await request({ url: `/api/schools/${schoolId}/delivery-records` });
      const recentRecords = (data.items || []).map((item) => ({
        id: item.id,
        schoolId: item.school_id,
        schoolName: item.school_name,
        deliveryDate: String(item.delivery_date || "").slice(0, 10),
        grade: item.grade,
        subject: item.subject,
        materialType: item.material_type,
        paperType: item.paper_type,
        content: item.content,
        pagesPerSet: item.pages_per_set,
        studentCount: item.student_count,
        totalPages: item.total_pages
      }));
      this.setData({ recentRecords });
    } catch (error) {
      this.setData({ recentRecords: deliveryRecords.filter((item) => item.schoolId === schoolId) });
    }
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

    wx.showLoading({ title: "提交中" });
    request({
      url: "/api/delivery-records",
      method: "POST",
      data: {
        school_id: this.data.schoolItems[this.data.schoolIndex].id,
        delivery_date: this.data.deliveryDate,
        grade: this.data.grades[this.data.gradeIndex],
        subject: this.data.subjects[this.data.subjectIndex],
        material_type: this.data.materialTypes[this.data.materialTypeIndex],
        paper_type: this.data.paperTypes[this.data.paperTypeIndex],
        content: this.data.content,
        pages_per_set: Number(this.data.pagesPerSet),
        student_count: Number(this.data.studentCount)
      }
    }).then(() => {
      wx.hideLoading();
      wx.showModal({
        title: "提交成功",
        content: `本次配送 ${this.data.totalSets} 套，共 ${this.data.totalPages} 页。`,
        showCancel: false,
        success: () => wx.navigateBack()
      });
    }).catch((error) => {
      wx.hideLoading();
      wx.showToast({ title: error.message || "提交失败", icon: "none" });
    });
  }
});
