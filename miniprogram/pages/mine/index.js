const app = getApp();
const db = wx.cloud.database();

Page({
  data: {
    user: {},
    profileForm: {
      nickName: "",
      avatarUrl: ""
    },
    savingProfile: false,
    tab: "published",
    items: []
  },

  onShow() {
    this.refreshUser();
  },

  refreshUser() {
    app.ensureLogin().then((user) => {
      const currentUser = user || {};
      this.setData({
        user: currentUser,
        profileForm: {
          nickName: currentUser.nickName === "校园同学" ? "" : currentUser.nickName || "",
          avatarUrl: currentUser.avatarUrl || ""
        }
      });
      this.loadItems();
    });
  },

  onChooseAvatar(e) {
    this.setData({
      "profileForm.avatarUrl": e.detail.avatarUrl
    });
  },

  onNicknameInput(e) {
    this.setData({
      "profileForm.nickName": e.detail.value
    });
  },

  async saveWechatProfile() {
    const { profileForm, user } = this.data;
    const nickName = profileForm.nickName.trim();

    if (!nickName) {
      wx.showToast({ title: "请填写微信昵称", icon: "none" });
      return;
    }

    this.setData({ savingProfile: true });
    try {
      let avatarUrl = profileForm.avatarUrl || user.avatarUrl || "";
      if (avatarUrl && !avatarUrl.startsWith("cloud://") && !avatarUrl.startsWith("https://")) {
        avatarUrl = await this.uploadAvatar(avatarUrl);
      }

      const res = await wx.cloud.callFunction({
        name: "updateUserProfile",
        data: { nickName, avatarUrl }
      });

      if (!res.result || !res.result.success) {
        wx.showToast({ title: "保存失败", icon: "none" });
        return;
      }

      app.globalData.user = res.result.user;
      this.setData({ user: res.result.user });
      wx.showToast({ title: "保存成功" });
      this.loadItems();
    } catch (err) {
      console.error("save profile failed", err);
      wx.showModal({
        title: "保存失败",
        content: err.errMsg || "请确认 updateUserProfile 云函数已部署，云存储已开通。",
        showCancel: false
      });
    } finally {
      this.setData({ savingProfile: false });
    }
  },

  uploadAvatar(tempPath) {
    const openid = this.data.user.openid || "guest";
    const ext = tempPath.split(".").pop() || "png";
    const cloudPath = `avatars/${openid}-${Date.now()}.${ext}`;
    return wx.cloud.uploadFile({
      cloudPath,
      filePath: tempPath
    }).then((res) => res.fileID);
  },

  switchTab(e) {
    this.setData({ tab: e.currentTarget.dataset.tab }, () => this.loadItems());
  },

  loadItems() {
    const openid = this.data.user.openid;
    if (!openid) return;
    if (this.data.tab === "published") {
      db.collection("tasks")
        .where({ publisherOpenid: openid })
        .orderBy("createdAt", "desc")
        .get()
        .then((res) => {
          this.setData({ items: res.data.map((item) => this.decorateTask(item)) });
        });
      return;
    }

    db.collection("orders")
      .where({ receiverOpenid: openid })
      .orderBy("createdAt", "desc")
      .get()
      .then((res) => {
        this.setData({ items: res.data.map((item) => this.decorateOrder(item)) });
      });
  },

  decorateTask(item) {
    const type = app.globalData.categories.find((cat) => cat.key === item.type);
    return {
      ...item,
      typeName: type ? type.name : "互助",
      statusText: app.globalData.statusMap[item.status] || item.status
    };
  },

  decorateOrder(item) {
    return {
      ...item,
      statusText: app.globalData.statusMap[item.status] || item.status,
      createdAtText: item.createdAt ? new Date(item.createdAt).toLocaleDateString() : ""
    };
  },

  goDetail(e) {
    wx.navigateTo({ url: `/pages/detail/index?id=${e.currentTarget.dataset.id}` });
  },

  goAdmin() {
    wx.navigateTo({ url: "/pages/admin/index" });
  }
});
