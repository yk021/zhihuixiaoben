const API_BASE_URL = "http://127.0.0.1:3010";

function request(options) {
  const token = wx.getStorageSync("token");
  return new Promise((resolve, reject) => {
    wx.request({
      url: `${API_BASE_URL}${options.url}`,
      method: options.method || "GET",
      data: options.data || {},
      header: {
        "content-type": "application/json",
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
        ...(options.header || {})
      },
      success(res) {
        if (res.statusCode >= 200 && res.statusCode < 300) {
          resolve(res.data);
          return;
        }
        reject(res.data || { message: `请求失败：${res.statusCode}` });
      },
      fail: reject
    });
  });
}

async function login(mobile = "18800000002") {
  const data = await request({
    url: "/api/auth/wechat-login",
    method: "POST",
    data: { mobile }
  });
  if (data.token) {
    wx.setStorageSync("token", data.token);
    wx.setStorageSync("currentUser", data.user);
  }
  return data;
}

async function ensureLogin() {
  const token = wx.getStorageSync("token");
  const currentUser = wx.getStorageSync("currentUser");
  if (token && currentUser) {
    return currentUser;
  }
  const data = await login();
  return data.user;
}

module.exports = {
  API_BASE_URL,
  request,
  login,
  ensureLogin
};
