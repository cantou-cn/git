const app = getApp();
const db = wx.cloud.database();

Page({
  data: {
    id: "",
    loading: true,
    task: null,
    order: null,
    me: null,
    accepting: false,
    canAccept: false,
    canStart: false,
    canComplete: false,
    canCancel: false
  },

  onLoad(options) {
    this.setData({ id: options.id || "", loading: true });
  },

  onShow() {
    this.setData({ loading: true });
    app.ensureLogin().then((user) => {
      this.setData({ me: user });
      this.loadDetail();
    });
  },

  loadDetail() {
    const { id } = this.data;
    if (!id) {
      this.setData({ loading: false, task: null, order: null });
      return;
    }

    this.setData({ loading: true });
    Promise.all([
      db.collection("tasks").doc(id).get(),
      db.collection("orders").where({ taskId: id }).limit(1).get()
    ]).then(([taskRes, orderRes]) => {
      const task = this.decorateTask(taskRes.data);
      const order = orderRes.data[0] ? this.decorateOrder(orderRes.data[0]) : null;
      this.setData({ task, order, loading: false }, () => this.refreshActions());
    }).catch(() => {
      this.setData({
        task: null,
        order: null,
        loading: false,
        canAccept: false,
        canStart: false,
        canComplete: false,
        canCancel: false
      });
    });
  },

  decorateTask(task) {
    const type = app.globalData.categories.find((item) => item.key === task.type);
    return {
      ...task,
      typeName: type ? type.name : "互助",
      statusText: app.globalData.statusMap[task.status] || task.status,
      publisherName: task.publisherName || "同学"
    };
  },

  decorateOrder(order) {
    return {
      ...order,
      statusText: app.globalData.statusMap[order.status] || order.status
    };
  },

  refreshActions() {
    const { task, order, me } = this.data;
    const openid = me && me.openid;
    const isPublisher = task && task.publisherOpenid === openid;
    const isReceiver = order && order.receiverOpenid === openid;
    this.setData({
      canAccept: !!task && task.status === "pending" && !isPublisher,
      canStart: !!order && order.status === "accepted" && isReceiver,
      canComplete: !!order && order.status === "doing" && (isReceiver || isPublisher),
      canCancel: !!order && ["accepted", "doing"].includes(order.status) && (isReceiver || isPublisher)
    });
  },

  acceptTask() {
    this.setData({ accepting: true });
    wx.cloud.callFunction({
      name: "acceptTask",
      data: { taskId: this.data.id }
    }).then((res) => {
      this.setData({ accepting: false });
      wx.showToast({
        title: res.result.message || "接单成功",
        icon: res.result.success ? "success" : "none"
      });
      if (res.result.success) this.loadDetail();
    }).catch(() => {
      this.setData({ accepting: false });
      wx.showToast({ title: "接单失败", icon: "none" });
    });
  },

  updateStatus(e) {
    const status = e.currentTarget.dataset.status;
    wx.cloud.callFunction({
      name: "updateOrderStatus",
      data: { orderId: this.data.order._id, status }
    }).then((res) => {
      wx.showToast({
        title: res.result.message || "已更新",
        icon: res.result.success ? "success" : "none"
      });
      if (res.result.success) this.loadDetail();
    });
  },

  contactPublisher() {
    const contact = this.data.task.contact || "发布者未填写联系方式";
    wx.showModal({
      title: "联系发布者",
      content: contact,
      confirmText: "复制",
      success: (res) => {
        if (res.confirm && this.data.task.contact) {
          wx.setClipboardData({ data: this.data.task.contact });
        }
      }
    });
  },

  openReport() {
    wx.showModal({
      title: "举报/投诉",
      editable: true,
      placeholderText: "请填写原因，如违规内容、爽约、虚假信息等",
      success: (res) => {
        if (!res.confirm || !res.content.trim()) return;
        wx.cloud.callFunction({
          name: "reportTask",
          data: {
            taskId: this.data.id,
            orderId: this.data.order ? this.data.order._id : "",
            reason: res.content.trim()
          }
        }).then((ret) => {
          wx.showToast({
            title: ret.result.message || "已提交",
            icon: ret.result.success ? "success" : "none"
          });
        });
      }
    });
  }
});
