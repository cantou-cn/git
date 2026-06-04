const cloud = require("wx-server-sdk");

cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV });
const db = cloud.database();

const adminOpenids = [
  // 可选：如果需要固定管理员，也可以在这里填写 openid。
  "oeVh33UlxlHplr_3PYUFzig92SwI"
];

exports.main = async (event) => {
  const wxContext = cloud.getWXContext();
  const openid = wxContext.OPENID;
  const taskId = event.taskId;
  const reason = String(event.reason || "违规内容").trim();
  const now = Date.now();

  const userRes = await db.collection("users").where({ openid }).limit(1).get();
  const user = userRes.data[0] || {};
  const isAdmin = adminOpenids.includes(openid) || user.role === "admin";

  if (!isAdmin) {
    return { success: false, message: "无管理员权限" };
  }
  if (!taskId) return { success: false, message: "缺少需求 ID" };

  await db.collection("tasks").doc(taskId).update({
    data: {
      status: "removed",
      removedReason: reason,
      removedBy: openid,
      removedAt: now,
      updatedAt: now
    }
  });

  return { success: true, message: "已下架" };
};
