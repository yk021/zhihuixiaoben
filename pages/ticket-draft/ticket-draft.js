const { schools } = require("../../utils/mock");
const { ensureLogin, request } = require("../../utils/api");

function inferPriority(message) {
  if (/全校|无法使用|宕机|紧急|严重|打不开/.test(message)) {
    return "P1";
  }
  if (/影响|失败|异常|不能|识别/.test(message)) {
    return "P2";
  }
  if (/慢|卡|延迟|咨询/.test(message)) {
    return "P3";
  }
  return "P4";
}

function inferType(message) {
  if (/扫描|识别|答题卡/.test(message)) {
    return "设备/扫描";
  }
  if (/账号|权限|登录/.test(message)) {
    return "账号权限";
  }
  if (/报告|加载|讲评/.test(message)) {
    return "平台功能";
  }
  return "服务支持";
}

function buildTitle(message) {
  const clean = message.replace(/\s+/g, " ").trim();
  if (!clean) {
    return "待补充工单标题";
  }
  return clean.length > 22 ? clean.slice(0, 22) + "..." : clean;
}

Page({
  data: {
    schools: schools.map((item) => item.name),
    schoolItems: schools.map((item) => ({ id: item.id, name: item.name })),
    schoolIndex: 0,
    sender: "",
    rawMessage: "",
    draft: null
  },

  async onLoad() {
    try {
      await ensureLogin();
      const data = await request({ url: "/api/my-schools" });
      const schoolItems = (data.items || []).map((item) => ({ id: item.id, name: item.name }));
      this.setData({ schoolItems, schools: schoolItems.map((item) => item.name) });
    } catch (error) {
      this.setData({ schoolItems: schools.map((item) => ({ id: item.id, name: item.name })) });
    }
  },

  onPickSchool(event) {
    this.setData({ schoolIndex: Number(event.detail.value) });
  },

  onSenderInput(event) {
    this.setData({ sender: event.detail.value });
  },

  onMessageInput(event) {
    this.setData({ rawMessage: event.detail.value });
  },

  pasteSample() {
    this.setData({
      schoolIndex: 0,
      sender: "九年级数学组 王老师",
      rawMessage: "今天上午九年级数学作业扫描后，多张答题卡识别失败，讲评报告出不来，影响第三节课讲评。"
    });
  },

  recognizeDraft() {
    const message = this.data.rawMessage.trim();
    if (!message) {
      wx.showToast({ title: "请先粘贴消息", icon: "none" });
      return;
    }

    const schoolName = this.data.schools[this.data.schoolIndex];
    const priority = inferPriority(message);
    const draft = {
      title: buildTitle(message),
      type: inferType(message),
      priority,
      schoolName,
      submitter: this.data.sender || "服务群教师",
      impactScope: priority === "P1" ? "全校或多班级" : "单学科/单年级",
      confidence: priority === "P4" ? 72 : 86,
      description: message
    };

    this.setData({ draft });
  },

  async recognizeRemoteDraft() {
    const message = this.data.rawMessage.trim();
    if (!message) {
      wx.showToast({ title: "请先粘贴消息", icon: "none" });
      return;
    }
    wx.showLoading({ title: "识别中" });
    try {
      await ensureLogin();
      const school = this.data.schoolItems[this.data.schoolIndex];
      const data = await request({
        url: "/api/ticket-drafts/from-message",
        method: "POST",
        data: {
          school_id: school.id,
          raw_message: message,
          sender_name: this.data.sender,
          sender_role: "教师"
        }
      });
      wx.hideLoading();
      this.setData({
        draft: {
          id: data.id,
          title: data.parsed.parsed_title,
          type: data.parsed.parsed_ticket_type,
          priority: data.parsed.parsed_priority,
          schoolName: school.name,
          submitter: this.data.sender || "教师反馈",
          impactScope: data.parsed.parsed_impact_scope,
          confidence: data.parsed.confidence,
          description: data.parsed.parsed_description
        }
      });
    } catch (error) {
      wx.hideLoading();
      this.recognizeDraft();
      wx.showToast({ title: "已使用本地识别", icon: "none" });
    }
  },

  editDraft() {
    wx.showToast({ title: "可在输入区继续修改", icon: "none" });
  },

  async confirmTicket() {
    if (!this.data.draft) {
      return;
    }
    if (!this.data.draft.id) {
      wx.showModal({
        title: "生成工单",
        content: "当前是本地识别草稿，请先确认后端服务已启动再生成正式工单。",
        showCancel: false
      });
      return;
    }
    wx.showLoading({ title: "生成中" });
    try {
      const school = this.data.schoolItems[this.data.schoolIndex];
      await request({
        url: `/api/ticket-drafts/${this.data.draft.id}/confirm`,
        method: "POST",
        data: {
          school_id: school.id,
          title: this.data.draft.title,
          ticket_type: this.data.draft.type,
          priority: this.data.draft.priority,
          description: this.data.draft.description,
          impact_scope: this.data.draft.impactScope,
          submitter_name: this.data.draft.submitter
        }
      });
      wx.hideLoading();
      wx.showToast({ title: "工单已生成", icon: "success" });
      setTimeout(() => wx.switchTab({ url: "/pages/tickets/tickets" }), 600);
    } catch (error) {
      wx.hideLoading();
      wx.showToast({ title: error.message || "生成失败", icon: "none" });
    }
  }
});
