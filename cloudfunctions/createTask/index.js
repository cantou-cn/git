const cloud = require("wx-server-sdk");
const { checkContentSafety } = require("./safety");

cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV });
const db = cloud.database();

const validTypes = ["course", "material", "errand", "notes", "other"];
const typeNames = {
  course: "课程协助",
  material: "资料共享",
  errand: "校园跑腿",
  notes: "笔记互换",
  other: "其他互助"
};

function clean(value) {
  return typeof value === "string" ? value.trim() : "";
}

exports.main = async (event) => {
  try {
    const wxContext = cloud.getWXContext();
    const openid = wxContext.OPENID;
    const now = Date.now();

    const data = {
      title: clean(event.title),
      type: clean(event.type),
      courseName: clean(event.courseName),
      time: clean(event.time),
      location: clean(event.location),
      reward: Number(event.reward || 0),
      contact: clean(event.contact),
      description: clean(event.description)
    };

    if (!data.title || !validTypes.includes(data.type) || !data.time || !data.reward || !data.description) {
      return { success: false, message: "请完整填写需求信息" };
    }
    if (data.type !== "errand" && !data.courseName) {
      return { success: false, message: "课程类需求需填写课程名" };
    }
    if (data.reward < 0 || data.reward > 9999) {
      return { success: false, message: "报酬金额不合理" };
    }

    const safety = checkContentSafety(data);
    if (!safety.safe) {
      return {
        success: false,
        message: `内容包含违规关键词：${safety.matched.join("、")}`
      };
    }

    const userRes = await db.collection("users").where({ openid }).limit(1).get();
    const user = userRes.data[0] || {};
    const record = {
      ...data,
      typeName: typeNames[data.type],
      status: "pending",
      publisherOpenid: openid,
      publisherName: user.nickName || "校园同学",
      publisherAvatar: user.avatarUrl || "",
      reportCount: 0,
      removedReason: "",
      createdAt: now,
      updatedAt: now
    };

    const added = await db.collection("tasks").add({ data: record });
    return { success: true, taskId: added._id, message: "发布成功" };
  } catch (err) {
    return {
      success: false,
      message: `发布失败：${err.message || err.errMsg || "请确认 createTask 已部署，users 和 tasks 集合已创建"}`
    };
  }
};
