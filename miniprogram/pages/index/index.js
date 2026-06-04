const app = getApp();
const db = wx.cloud.database();
const _ = db.command;

Page({
  data: {
    keyword: "",
    currentType: "",
    categories: app.globalData.categories,
    tasks: [],
    loading: false
  },

  onShow() {
    this.loadTasks({ silent: true });
  },

  onPullDownRefresh() {
    this.loadTasks({ fromPullDown: true });
  },

  onKeywordInput(e) {
    this.setData({ keyword: e.detail.value });
  },

  changeType(e) {
    this.setData({ currentType: e.currentTarget.dataset.type }, () => {
      this.loadTasks({ silent: true });
    });
  },

  loadTasks(options = {}) {
    const { keyword, currentType } = this.data;
    const conditions = [
      { status: _.in(["pending", "accepted", "doing"]) }
    ];

    if (currentType) conditions.push({ type: currentType });
    if (keyword.trim()) {
      const reg = db.RegExp({
        regexp: keyword.trim(),
        options: "i"
      });
      conditions.push(_.or([
        { title: reg },
        { courseName: reg },
        { location: reg },
        { description: reg }
      ]));
    }
    const where = conditions.length > 1 ? _.and(conditions) : conditions[0];

    this.setData({ loading: true });
    db.collection("tasks")
      .where(where)
      .orderBy("createdAt", "desc")
      .limit(50)
      .get()
      .then((res) => {
        const tasks = res.data.map((item) => ({
          ...item,
          typeName: this.typeName(item.type),
          statusText: app.globalData.statusMap[item.status] || item.status,
          publisherName: item.publisherName || "同学"
        }));
        this.setData({ tasks, loading: false });
        if (options.fromPullDown) {
          wx.stopPullDownRefresh();
        }
      })
      .catch(() => {
        this.setData({ loading: false });
        if (!options.silent && !options.fromPullDown) {
          wx.showToast({ title: "加载失败", icon: "none" });
        }
        if (options.fromPullDown) {
          wx.stopPullDownRefresh();
        }
      });
  },

  typeName(type) {
    const found = app.globalData.categories.find((item) => item.key === type);
    return found ? found.name : "互助";
  },

  goDetail(e) {
    wx.navigateTo({
      url: `/pages/detail/index?id=${e.currentTarget.dataset.id}`
    });
  }
});
