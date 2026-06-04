App({
  globalData: {
    env: "cloud1-d7gmoffrvb192a048",
    user: null,
    categories: [
      { key: "course", name: "课程协助" },
      { key: "material", name: "资料共享" },
      { key: "errand", name: "校园跑腿" },
      { key: "notes", name: "笔记互换" },
      { key: "other", name: "其他互助" }
    ],
    statusMap: {
      pending: "待接单",
      accepted: "已接单",
      doing: "进行中",
      completed: "已完成",
      cancelled: "已取消",
      removed: "已下架"
    }
  },

  onLaunch() {
    if (!wx.cloud) {
      wx.showModal({
        title: "提示",
        content: "请使用支持云开发的微信开发者工具或基础库。"
      });
      return;
    }

    wx.cloud.init({
      env: this.globalData.env,
      traceUser: true
    });

    this.ensureLogin();
  },

  ensureLogin() {
    return wx.cloud.callFunction({ name: "login" })
      .then((res) => {
        this.globalData.user = res.result.user;
        return res.result.user;
      })
      .catch(() => null);
  }
});
