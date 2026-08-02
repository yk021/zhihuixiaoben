const { schools } = require("../../utils/mock");
const { ensureLogin, request } = require("../../utils/api");

function normalizeSchool(item) {
  const healthTextMap = { green: "健康", yellow: "预警", red: "危险" };
  const stageMap = { delivery: "交付期", growth: "成长期", mature: "成熟期" };
  return {
    id: item.id,
    name: item.name,
    area: item.city || "负责学校",
    stage: stageMap[item.project_stage] || item.project_stage || "项目阶段",
    health: item.health_level || "green",
    healthText: healthTextMap[item.health_level] || "健康",
    manager: item.resident_manager_name || "驻校服务人员",
    scanRate: item.scanRate || 0,
    lectureRate: item.lectureRate || 0,
    serviceCount: Number(item.service_count_this_month || 0)
  };
}

Page({
  data: {
    schools,
    allSchools: schools,
    filters: ["全部", "交付期", "成长期", "成熟期", "预警"],
    activeFilter: "全部"
  },

  async onLoad() {
    try {
      await ensureLogin();
      const data = await request({ url: "/api/my-schools" });
      const allSchools = (data.items || []).map(normalizeSchool);
      this.setData({ schools: allSchools, allSchools });
    } catch (error) {
      this.setData({ schools, allSchools: schools });
    }
  },

  setFilter(event) {
    const activeFilter = event.currentTarget.dataset.value;
    let next = this.data.allSchools;
    if (activeFilter === "预警") {
      next = this.data.allSchools.filter((item) => item.health !== "green");
    } else if (activeFilter !== "全部") {
      next = this.data.allSchools.filter((item) => item.stage === activeFilter);
    }
    this.setData({ activeFilter, schools: next });
  },

  openSchool(event) {
    wx.navigateTo({ url: `/pages/school-detail/school-detail?id=${event.currentTarget.dataset.id}` });
  }
});
