const cloud = require("wx-server-sdk");

cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV });
const db = cloud.database();

function clean(value, fallback = "") {
  return typeof value === "string" ? value.trim() : fallback;
}

exports.main = async (event) => {
  const wxContext = cloud.getWXContext();
  const openid = wxContext.OPENID;
  const now = Date.now();

  const nickName = clean(event.nickName, "校园同学").slice(0, 30);
  const avatarUrl = clean(event.avatarUrl);

  const users = db.collection("users");
  const found = await users.where({ openid }).limit(1).get();

  if (found.data.length) {
    const user = found.data[0];
    await users.doc(user._id).update({
      data: {
        nickName,
        avatarUrl,
        updatedAt: now
      }
    });
    return {
      success: true,
      user: {
        ...user,
        nickName,
        avatarUrl,
        updatedAt: now
      }
    };
  }

  const user = {
    openid,
    nickName,
    avatarUrl,
    creditScore: 100,
    role: "student",
    completedCount: 0,
    complaintCount: 0,
    createdAt: now,
    updatedAt: now,
    lastLoginAt: now
  };
  const created = await users.add({ data: user });
  return { success: true, user: { ...user, _id: created._id } };
};
