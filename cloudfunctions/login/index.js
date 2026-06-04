const cloud = require("wx-server-sdk");

cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV });
const db = cloud.database();

exports.main = async () => {
  const wxContext = cloud.getWXContext();
  const openid = wxContext.OPENID;
  const users = db.collection("users");
  const now = Date.now();
  const adminRes = await users.where({ role: "admin" }).limit(1).get();
  const shouldBeAdmin = adminRes.data.length === 0;

  const found = await users.where({ openid }).limit(1).get();
  if (found.data.length) {
    const user = found.data[0];
    const role = shouldBeAdmin ? "admin" : user.role;
    await users.doc(user._id).update({ data: { lastLoginAt: now, role } });
    return { success: true, user: { ...user, role, lastLoginAt: now } };
  }

  const user = {
    openid,
    nickName: "校园同学",
    avatarUrl: "",
    creditScore: 100,
    role: shouldBeAdmin ? "admin" : "student",
    completedCount: 0,
    complaintCount: 0,
    createdAt: now,
    lastLoginAt: now
  };
  const created = await users.add({ data: user });
  return { success: true, user: { ...user, _id: created._id } };
};
