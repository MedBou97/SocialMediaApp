import Activity from "../models/ActivityModel.js";

export async function logActivity(userId, type) {
  await Activity.create({
    userId,
    type,
  });
}

// helper function
const parseRange = (range = "7d") => {
  const now = new Date();
  if (range === "today")
    return new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const n = parseInt(range, 10);
  return new Date(Date.now() - n * 24 * 60 * 60 * 1000);
};

export async function getActivitySummary(req, res) {
  try {
    const range = req.query.range || "7d";
    const since = parseRange(range);

    const [countsByType, uniqueActives] = await Promise.all([
      Activity.aggregate([
        { $match: { createdAt: { $gte: since } } },
        { $group: { _id: "$type", count: { $sum: 1 } } },
      ]),
      Activity.aggregate([
        { $match: { createdAt: { $gte: since } } },
        { $group: { _id: null, users: { $addToSet: "$userId" } } },
        { $project: { _id: 0, activeUsers: { $size: "$users" } } },
      ]),
    ]);

    // DAU (today), WAU (7d), MAU (30d; with TTL it's really 90-day max)
    const startOfToday = new Date(new Date().setHours(0, 0, 0, 0));
    const [dau, wau, mau] = await Promise.all(
      [1, 7, 30].map((days) =>
        Activity.aggregate([
          {
            $match: {
              createdAt: { $gte: new Date(Date.now() - days * 86400000) },
            },
          },
          { $group: { _id: null, users: { $addToSet: "$userId" } } },
          { $project: { _id: 0, value: { $size: "$users" } } },
        ]).then((r) => r[0]?.value || 0)
      )
    );

    res.json({
      success: true,
      countsByType, // [{_id:'post',count:...}, ...]
      activeUsersInRange: uniqueActives[0]?.activeUsers || 0,
      dau,
      wau,
      mau,
    });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
}

// GET /api/admin/activity/timeseries?range=30d
export async function getActivityTimeSeries(req, res) {
  try {
    const since = parseRange(req.query.range || "30d");
    const rows = await Activity.aggregate([
      { $match: { createdAt: { $gte: since } } },
      {
        $group: {
          _id: {
            day: { $dateTrunc: { date: "$createdAt", unit: "day" } },
            type: "$type",
          },
          count: { $sum: 1 },
        },
      },
      {
        $group: {
          _id: "$_id.day",
          counts: { $push: { type: "$_id.type", count: "$count" } },
        },
      },
      {
        $project: {
          _id: 0,
          day: "$_id",
          post: {
            $sum: {
              $map: {
                input: "$counts",
                as: "c",
                in: { $cond: [{ $eq: ["$$c.type", "post"] }, "$$c.count", 0] },
              },
            },
          },
          comment: {
            $sum: {
              $map: {
                input: "$counts",
                as: "c",
                in: {
                  $cond: [{ $eq: ["$$c.type", "comment"] }, "$$c.count", 0],
                },
              },
            },
          },
          login: {
            $sum: {
              $map: {
                input: "$counts",
                as: "c",
                in: { $cond: [{ $eq: ["$$c.type", "login"] }, "$$c.count", 0] },
              },
            },
          },
          signup: {
            $sum: {
              $map: {
                input: "$counts",
                as: "c",
                in: {
                  $cond: [{ $eq: ["$$c.type", "signup"] }, "$$c.count", 0],
                },
              },
            },
          },
        },
      },
      { $sort: { day: 1 } },
    ]);
    res.json({ success: true, rows });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
}

// GET /api/admin/activity/top-users?type=post&range=30d&limit=10
export async function getTopUsers(req, res) {
  try {
    const { type = "post", limit = 10 } = req.query;
    const since = parseRange(req.query.range || "30d");

    const rows = await Activity.aggregate([
      { $match: { type, createdAt: { $gte: since } } },
      { $group: { _id: "$userId", count: { $sum: 1 } } },
      { $sort: { count: -1 } },
      { $limit: Number(limit) },
      {
        $lookup: {
          from: "users",
          localField: "_id",
          foreignField: "_id",
          as: "user",
        },
      },
      { $unwind: "$user" },
      {
        $project: {
          _id: 0,
          userId: "$user._id",
          name: "$user.name",
          email: "$user.email",
          profilePic: "$user.profilePic",
          isBanned: "$user.isBanned",
          count: 1,
        },
      },
    ]);

    res.json({ success: true, rows });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
}

// GET /api/admin/activity/funnel?range=30d
export async function getSignupToPostFunnel(req, res) {
  try {
    const since = parseRange(req.query.range || "30d");

    const signups = await Activity.aggregate([
      { $match: { type: "signup", createdAt: { $gte: since } } },
      { $group: { _id: "$userId", signupAt: { $min: "$createdAt" } } },
    ]);

    if (!signups.length)
      return res.json({ success: true, signup: 0, postedWithin7d: 0, rate: 0 });

    const ids = signups.map((s) => s._id);
    const posts = await Activity.aggregate([
      { $match: { type: "post", userId: { $in: ids } } },
      { $group: { _id: "$userId", firstPostAt: { $min: "$createdAt" } } },
    ]);

    const postMap = new Map(posts.map((p) => [String(p._id), p.firstPostAt]));
    let postedWithin7d = 0;
    for (const s of signups) {
      const fp = postMap.get(String(s._id));
      if (fp && fp - s.signupAt <= 7 * 86400000) postedWithin7d++;
    }

    res.json({
      success: true,
      signup: signups.length,
      postedWithin7d,
      rate: signups.length ? postedWithin7d / signups.length : 0,
    });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
}

// GET /api/admin/activity/recent?limit=20
export async function getRecentActivity(req, res) {
  try {
    const limit = Math.min(Number(req.query.limit) || 20, 100);
    const rows = await Activity.find({})
      .sort({ createdAt: -1 })
      .limit(limit)
      .populate("userId", "name email profilePic isBanned")
      .lean();
    res.json({ success: true, rows });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
}
