const cloud = require("wx-server-sdk");

cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV });
const db = cloud.database();
const _ = db.command;

const flow = {
  accepted: ["doing", "cancelled"],
  doing: ["completed", "cancelled"]
};

exports.main = async (event) => {
  const wxContext = cloud.getWXContext();
  const openid = wxContext.OPENID;
  const orderId = event.orderId;
  const nextStatus = event.status;
  const now = Date.now();

  if (!orderId || !nextStatus) return { success: false, message: "缺少订单信息" };

  const orderRes = await db.collection("orders").doc(orderId).get();
  const order = orderRes.data;
  if (!order) return { success: false, message: "订单不存在" };
  if (![order.publisherOpenid, order.receiverOpenid].includes(openid)) {
    return { success: false, message: "无权操作该订单" };
  }
  if (!(flow[order.status] || []).includes(nextStatus)) {
    return { success: false, message: "订单状态不可这样更新" };
  }

  await db.collection("orders").doc(orderId).update({
    data: {
      status: nextStatus,
      updatedAt: now,
      completedAt: nextStatus === "completed" ? now : order.completedAt || null,
      cancelledAt: nextStatus === "cancelled" ? now : order.cancelledAt || null
    }
  });

  await db.collection("tasks").doc(order.taskId).update({
    data: {
      status: nextStatus,
      updatedAt: now
    }
  });

  if (nextStatus === "completed") {
    const users = await db.collection("users").where({ openid: order.receiverOpenid }).limit(1).get();
    if (users.data.length) {
      await db.collection("users").doc(users.data[0]._id).update({
        data: {
          creditScore: _.inc(2),
          completedCount: _.inc(1)
        }
      });
    }
  }

  return { success: true, message: "状态已更新" };
};
