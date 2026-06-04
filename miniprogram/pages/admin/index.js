const app = getApp();
const db = wx.cloud.database();
const _ = db.command;

Page({
  data: {
    tab: "tasks",
    tasks: [],
    reports: []
  },

  onShow() {
    this.loadData();
  },

  switchTab(e) {
    this.setData({ tab: e.currentTarget.dataset.tab }, () => this.loadData());
  },

  loadData() {
    if (this.data.tab === "tasks") {
      db.collection("tasks")
        .where({
          status: _.neq("removed")
        })
        .orderBy("createdAt", "desc")
        .limit(50)
        .get()
        .then((res) => {
          this.setData({
            tasks: res.data.map((item) => ({
              ...item,
              statusText: app.globalData.statusMap[item.status] || item.status
            }))
          });
        });
      return;
    }

    db.collection("reports")
      .orderBy("createdAt", "desc")
      .limit(50)
      .get()
      .then((res) => this.setData({ reports: res.data }));
  },

  removeTask(e) {
    wx.showModal({
      title: "确认下架",
      content: "下架后该需求不会继续展示。",
      success: (res) => {
        if (!res.confirm) return;
        wx.cloud.callFunction({
          name: "adminRemoveTask",
          data: {
            taskId: e.currentTarget.dataset.id,
            reason: "管理员下架违规内容"
          }
        }).then((ret) => {
          wx.showToast({
            title: ret.result.message || "已处理",
            icon: ret.result.success ? "success" : "none"
          });
          if (ret.result.success) this.loadData();
        });
      }
    });
  },

  goDetail(e) {
    wx.navigateTo({ url: `/pages/detail/index?id=${e.currentTarget.dataset.id}` });
  }
});
