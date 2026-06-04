const cloud = require("wx-server-sdk");

cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV });
const db = cloud.database();

exports.main = async (event) => {
  const wxContext = cloud.getWXContext();
  const openid = wxContext.OPENID;
  const taskId = event.taskId;
  const now = Date.now();

  if (!taskId) return { success: false, message: "缺少需求 ID" };

  const taskRes = await db.collection("tasks").doc(taskId).get();
  const task = taskRes.data;
  if (!task || task.status !== "pending") return { success: false, message: "该需求不可接单" };
  if (task.publisherOpenid === openid) return { success: false, message: "不能接自己发布的需求" };

  const existed = await db.collection("orders").where({ taskId }).limit(1).get();
  if (existed.data.length) return { success: false, message: "该需求已被接单" };

  const userRes = await db.collection("users").where({ openid }).limit(1).get();
  const user = userRes.data[0] || {};

  const order = {
    taskId,
    taskTitle: task.title,
    publisherOpenid: task.publisherOpenid,
    receiverOpenid: openid,
    receiverName: user.nickName || "校园同学",
    status: "accepted",
    reward: task.reward,
    createdAt: now,
    updatedAt: now
  };

  const orderRes = await db.collection("orders").add({ data: order });
  await db.collection("tasks").doc(taskId).update({
    data: {
      status: "accepted",
      receiverOpenid: openid,
      receiverName: order.receiverName,
      orderId: orderRes._id,
      updatedAt: now
    }
  });

  return { success: true, orderId: orderRes._id, message: "接单成功" };
};
