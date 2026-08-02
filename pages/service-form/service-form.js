const { schools: mockSchools } = require("../../utils/mock");
const { ensureLogin, request } = require("../../utils/api");

function formatDate(date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function normalizeSchool(item) {
  return { id: item.id, name: item.name };
}

Page({
  data: {
    schools: mockSchools.map(normalizeSchool),
    schoolNames: mockSchools.map((item) => item.name),
    schoolIndex: 0,
    serviceDate: formatDate(new Date()),
    arrivalTime: "08:00",
    departureTime: "17:30",
    serviceItems: ["设备巡检", "教师答疑", "数据查看", "工单跟进", "管理沟通", "教研支持"],
    checkedItems: ["设备巡检", "教师答疑", "工单跟进"],
    serviceOptions: [
      { name: "设备巡检", checked: true },
      { name: "教师答疑", checked: true },
      { name: "数据查看", checked: false },
      { name: "工单跟进", checked: true },
      { name: "管理沟通", checked: false },
      { name: "教研支持", checked: false }
    ],
    teacherSupportCount: "0",
    ticketFollowCount: "0",
    summary: "",
    issues: "",
    location: null,
    locationStatus: "未读取",
    photos: []
  },

  async onLoad(options) {
    try {
      await ensureLogin();
      const data = await request({ url: "/api/my-schools" });
      const schools = (data.items || []).map(normalizeSchool);
      const schoolIndex = options.schoolId
        ? Math.max(0, schools.findIndex((item) => item.id === Number(options.schoolId)))
        : 0;
      this.setData({
        schools,
        schoolNames: schools.map((item) => item.name),
        schoolIndex
      });
    } catch (error) {
      this.setData({
        schools: mockSchools.map(normalizeSchool),
        schoolNames: mockSchools.map((item) => item.name)
      });
    }
  },

  onPickSchool(event) {
    this.setData({ schoolIndex: Number(event.detail.value) });
  },

  onPickDate(event) {
    this.setData({ serviceDate: event.detail.value });
  },

  onPickArrival(event) {
    this.setData({ arrivalTime: event.detail.value });
  },

  onPickDeparture(event) {
    this.setData({ departureTime: event.detail.value });
  },

  toggleItem(event) {
    const item = event.currentTarget.dataset.item;
    const checkedItems = this.data.checkedItems.includes(item)
      ? this.data.checkedItems.filter((value) => value !== item)
      : [...this.data.checkedItems, item];
    this.setData({
      checkedItems,
      serviceOptions: this.data.serviceOptions.map((option) => ({
        ...option,
        checked: checkedItems.includes(option.name)
      }))
    });
  },

  onTeacherCountInput(event) {
    this.setData({ teacherSupportCount: event.detail.value });
  },

  onTicketCountInput(event) {
    this.setData({ ticketFollowCount: event.detail.value });
  },

  onSummaryInput(event) {
    this.setData({ summary: event.detail.value });
  },

  onIssuesInput(event) {
    this.setData({ issues: event.detail.value });
  },

  async readLocation() {
    this.setData({ locationStatus: "正在读取实时地点..." });
    try {
      const position = await new Promise((resolve, reject) => {
        wx.getLocation({
          type: "gcj02",
          isHighAccuracy: true,
          success: resolve,
          fail: reject
        });
      });
      const location = await request({
        url: "/api/location/amap-regeo",
        method: "POST",
        data: {
          latitude: position.latitude,
          longitude: position.longitude,
          accuracy: position.accuracy || 0
        }
      });
      this.setData({
        location,
        locationStatus: `${location.address_name} · 精度 ${Math.round(location.accuracy)}米`
      });
    } catch (error) {
      this.setData({ location: null, locationStatus: "实时地点读取失败，请重试" });
      wx.showToast({ title: "定位失败", icon: "none" });
    }
  },

  choosePhotos() {
    wx.chooseMedia({
      count: 6,
      mediaType: ["image"],
      sourceType: ["album", "camera"],
      success: (res) => {
        const photos = res.tempFiles.map((file) => ({
          fileUrl: file.tempFilePath,
          fileName: file.tempFilePath.split("/").pop() || "设备巡检照片.jpg"
        }));
        this.setData({ photos });
      }
    });
  },

  async submit() {
    if (!this.data.location) {
      wx.showToast({ title: "请先读取打卡地点", icon: "none" });
      return;
    }
    if (this.data.checkedItems.includes("设备巡检") && !this.data.photos.length) {
      wx.showToast({ title: "请上传设备巡检照片", icon: "none" });
      return;
    }

    wx.showLoading({ title: "提交中" });
    try {
      await ensureLogin();
      const school = this.data.schools[this.data.schoolIndex];
      const record = await request({
        url: "/api/daily-service-records",
        method: "POST",
        data: {
          school_id: school.id,
          service_date: this.data.serviceDate,
          arrival_time: this.data.arrivalTime,
          departure_time: this.data.departureTime,
          location: this.data.location,
          standard_items: this.data.checkedItems,
          teacher_support_count: Number(this.data.teacherSupportCount) || 0,
          ticket_follow_count: Number(this.data.ticketFollowCount) || 0,
          summary: this.data.summary,
          issues: this.data.issues
        }
      });

      await Promise.all(this.data.photos.map((photo) => request({
        url: `/api/daily-service-records/${record.id}/photos`,
        method: "POST",
        data: {
          photo_type: "equipment_inspection",
          file_url: photo.fileUrl,
          file_name: photo.fileName
        }
      })));

      wx.hideLoading();
      wx.showToast({ title: "日报已提交", icon: "success" });
      setTimeout(() => wx.navigateBack(), 600);
    } catch (error) {
      wx.hideLoading();
      wx.showToast({ title: error.message || "提交失败", icon: "none" });
    }
  }
});
