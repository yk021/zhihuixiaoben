const { schools } = require("../../utils/mock");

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
    schoolIndex: 0,
    sender: "",
    rawMessage: "",
    draft: null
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
      wx.showToast({ title: "请先粘贴群消息", icon: "none" });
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

  editDraft() {
    wx.showToast({ title: "可在输入区继续修改", icon: "none" });
  },

  confirmTicket() {
    if (!this.data.draft) {
      return;
    }

    wx.showModal({
      title: "生成工单",
      content: "已生成工单草稿，正式版本将调用确认接口创建工单并写入处理日志。",
      showCancel: false,
      success: () => {
        wx.switchTab({ url: "/pages/tickets/tickets" });
      }
    });
  }
});
