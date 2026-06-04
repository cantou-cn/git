const app = getApp();

Page({
  data: {
    categories: app.globalData.categories,
    typeIndex: 0,
    agreed: false,
    submitting: false,
    form: {
      title: "",
      type: "course",
      courseName: "",
      time: "",
      location: "",
      reward: "",
      contact: "",
      description: ""
    }
  },

  onInput(e) {
    const field = e.currentTarget.dataset.field;
    this.setData({ [`form.${field}`]: e.detail.value });
  },

  onTypeChange(e) {
    const typeIndex = Number(e.detail.value);
    const type = this.data.categories[typeIndex].key;
    const patch = { typeIndex, "form.type": type };
    if (type === "errand") patch["form.courseName"] = "";
    this.setData(patch);
  },

  onAgreeChange(e) {
    this.setData({ agreed: e.detail.value.includes("agree") });
  },

  validate() {
    const { form, agreed } = this.data;
    if (!form.title.trim()) return "请填写标题";
    if (form.type !== "errand" && !form.courseName.trim()) return "请填写课程名";
    if (!form.time.trim()) return "请填写时间";
    if (!form.reward) return "请填写报酬";
    if (!form.description.trim()) return "请填写描述";
    if (!agreed) return "请先确认合规承诺";
    return "";
  },

  submit() {
    const error = this.validate();
    if (error) {
      wx.showToast({ title: error, icon: "none" });
      return;
    }

    this.setData({ submitting: true });
    wx.cloud.callFunction({
      name: "createTask",
      data: this.data.form
    }).then((res) => {
      this.setData({ submitting: false });
      if (!res.result || !res.result.success) {
        wx.showModal({
          title: "发布失败",
          content: (res.result && res.result.message) || "请确认信息填写完整。",
          showCancel: false
        });
        return;
      }
      wx.showToast({ title: "发布成功" });
      this.resetForm();
      setTimeout(() => wx.switchTab({ url: "/pages/index/index" }), 500);
    }).catch((err) => {
      this.setData({ submitting: false });
      console.error("createTask failed", err);
      wx.showModal({
        title: "发布失败",
        content: err.errMsg || "请确认 createTask 云函数已部署，tasks 集合已创建。",
        showCancel: false
      });
    });
  },

  resetForm() {
    this.setData({
      typeIndex: 0,
      agreed: false,
      form: {
        title: "",
        type: "course",
        courseName: "",
        time: "",
        location: "",
        reward: "",
        contact: "",
        description: ""
      }
    });
  }
});
