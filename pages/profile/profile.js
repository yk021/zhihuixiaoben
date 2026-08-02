const { ensureLogin, login, request } = require("../../utils/api");

const roleOptions = [
  { label: "驻校服务人员", mobile: "18800000002" },
  { label: "区域经理", mobile: "18800000001" },
  { label: "系统管理员", mobile: "18800000005" }
];

Page({
  data: {
    user: {},
    roleOptions,
    roleNames: roleOptions.map((item) => item.label),
    roleIndex: 0,
    stats: [
      { label: "负责学校", value: "3" },
      { label: "本月服务", value: "73" },
      { label: "SLA 达标", value: "94%" },
      { label: "满意度", value: "84" }
    ],
    entries: ["知识库", "报告模板", "指标说明", "系统设置"]
  },

  async onLoad() {
    await this.loadProfile();
  },

  async onShow() {
    await this.loadProfile();
  },

  async loadProfile() {
    try {
      const user = await ensureLogin();
      const schools = await request({ url: "/api/my-schools" });
      const roleIndex = Math.max(0, roleOptions.findIndex((item) => item.label === user.role_name));
      this.setData({
        user: {
          name: user.name,
          roleName: user.role_name,
          orgName: getApp().globalData.currentUser.orgName
        },
        roleIndex,
        stats: [
          { label: "负责学校", value: String((schools.items || []).length) },
          { label: "本月服务", value: "-" },
          { label: "SLA 达标", value: "-" },
          { label: "满意度", value: "-" }
        ]
      });
    } catch (error) {
      this.setData({ user: getApp().globalData.currentUser });
    }
  },

  async onPickRole(event) {
    const roleIndex = Number(event.detail.value);
    const role = roleOptions[roleIndex];
    wx.showLoading({ title: "切换中" });
    try {
      await login(role.mobile);
      wx.hideLoading();
      wx.showToast({ title: `已切换为${role.label}`, icon: "none" });
      this.setData({ roleIndex });
      await this.loadProfile();
    } catch (error) {
      wx.hideLoading();
      wx.showToast({ title: error.message || "切换失败", icon: "none" });
    }
  },

  openKnowledge(event) {
    if (event.currentTarget.dataset.name === "知识库") {
      wx.navigateTo({ url: "/pages/knowledge/knowledge" });
    } else {
      wx.showToast({ title: "后续版本开放", icon: "none" });
    }
  }
});
