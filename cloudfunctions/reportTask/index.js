const cloud = require("wx-server-sdk");

cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV });
const db = cloud.database();
const _ = db.command;

exports.main = async (event) => {
  const wxContext = cloud.getWXContext();
  const openid = wxContext.OPENID;
  const taskId = event.taskId;
  const orderId = event.orderId || "";
  const reason = String(event.reason || "").trim();
  const now = Date.now();

  if (!taskId || !reason) return { success: false, message: "请填写举报原因" };

  const taskRes = await db.collection("tasks").doc(taskId).get();
  const task = taskRes.data;
  if (!task) return { success: false, message: "需求不存在" };

  let targetOpenid = task.publisherOpenid;
  if (orderId) {
    const orderRes = await db.collection("orders").doc(orderId).get();
    const order = orderRes.data;
    if (order) {
      targetOpenid = openid === order.publisherOpenid ? order.receiverOpenid : order.publisherOpenid;
    }
  }

  const report = {
    taskId,
    orderId,
    taskTitle: task.title,
    reporterOpenid: openid,
    targetOpenid,
    reason,
    status: "pending",
    createdAt: now,
    handledAt: null,
    handlerOpenid: ""
  };

  await db.collection("reports").add({ data: report });
  await db.collection("tasks").doc(taskId).update({
    data: {
      reportCount: _.inc(1),
      updatedAt: now
    }
  });

  const targetUsers = await db.collection("users").where({ openid: targetOpenid }).limit(1).get();
  if (targetUsers.data.length) {
    await db.collection("users").doc(targetUsers.data[0]._id).update({
      data: {
        creditScore: _.inc(-3),
        complaintCount: _.inc(1)
      }
    });
  }

  return { success: true, message: "投诉已提交" };
};
