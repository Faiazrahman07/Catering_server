import { userCollection } from "../admin/admin.model.js";
import { bookingCollection } from "../bookings/booking.model.js";
import { paymentCollection } from "../payment/payment.model.js";

const PAID_STATUS = "Paid";
const COMPLETED_STATUS = "Completed";

const buildManagerMatch = (managerId) => ({
  $expr: {
    $eq: [{ $toString: "$managerId" }, String(managerId)],
  },
});

// Platform-wide (or manager-scoped) total revenue from successfully paid payments.
export const getTotalRevenue = async (managerId = null) => {
  const match = { status: PAID_STATUS };

  if (managerId) {
    match.$expr = buildManagerMatch(managerId).$expr;
  }

  const result = await paymentCollection()
    .aggregate([
      { $match: match },
      {
        $group: {
          _id: null,
          totalRevenue: { $sum: "$amount" },
        },
      },
    ])
    .toArray();

  return result[0]?.totalRevenue || 0;
};

// Monthly revenue grouped from successfully paid payments only.
export const getMonthlyRevenue = async (managerId = null) => {
  const match = { status: PAID_STATUS };

  if (managerId) {
    match.$expr = buildManagerMatch(managerId).$expr;
  }

  const result = await paymentCollection()
    .aggregate([
      { $match: match },
      {
        $addFields: {
          revenueDate: { $ifNull: ["$paidAt", "$createdAt"] },
        },
      },
      {
        $match: {
          revenueDate: { $ne: null },
        },
      },
      {
        $group: {
          _id: {
            $dateToString: {
              format: "%Y-%m",
              date: "$revenueDate",
            },
          },
          totalRevenue: { $sum: "$amount" },
          totalPayments: { $sum: 1 },
        },
      },
      { $sort: { _id: 1 } },
    ])
    .toArray();

  return result;
};

// Booking status distribution for the platform or a single manager.
export const getBookingStatusDistribution = async (managerId = null) => {
  const pipeline = [];

  if (managerId) {
    pipeline.push({ $match: buildManagerMatch(managerId) });
  }

  pipeline.push(
    {
      $group: {
        _id: "$bookingStatus",
        totalBookings: { $sum: 1 },
      },
    },
    { $sort: { totalBookings: -1, _id: 1 } }
  );

  return await bookingCollection().aggregate(pipeline).toArray();
};

// Most popular packages based on booking frequency.
export const getPopularPackages = async (managerId = null) => {
  const pipeline = [];

  if (managerId) {
    pipeline.push({ $match: buildManagerMatch(managerId) });
  }

  pipeline.push(
    {
      $match: {
        packageId: { $exists: true, $ne: null },
      },
    },
    {
      $group: {
        _id: "$packageId",
        totalBookings: { $sum: 1 },
      },
    },
    { $sort: { totalBookings: -1, _id: 1 } },
    {
      $lookup: {
        from: "packages",
        let: { packageId: "$_id" },
        pipeline: [
          {
            $match: {
              $expr: {
                $eq: [{ $toString: "$_id" }, { $toString: "$$packageId" }],
              },
            },
          },
        ],
        as: "package",
      },
    },
    {
      $unwind: {
        path: "$package",
        preserveNullAndEmptyArrays: true,
      },
    },
    {
      $project: {
        _id: 0,
        packageId: "$_id",
        package: { $ifNull: ["$package", null] },
        totalBookings: 1,
      },
    }
  );

  return await bookingCollection().aggregate(pipeline).toArray();
};

// Total bookings for each catering manager.
export const getManagerBookingStatistics = async () => {
  return await userCollection()
    .aggregate([
      { $match: { role: "CateringManager" } },
      {
        $lookup: {
          from: "bookings",
          let: { managerId: { $toString: "$_id" } },
          pipeline: [
            {
              $match: {
                $expr: {
                  $eq: [{ $toString: "$managerId" }, "$$managerId"],
                },
              },
            },
            { $count: "total" },
          ],
          as: "bookingStats",
        },
      },
      {
        $project: {
          _id: 0,
          managerId: { $toString: "$_id" },
          managerName: "$name",
          managerEmail: "$email",
          totalBookings: {
            $ifNull: [{ $arrayElemAt: ["$bookingStats.total", 0] }, 0],
          },
        },
      },
      { $sort: { totalBookings: -1, managerName: 1 } },
    ])
    .toArray();
};

// Completed bookings that have not been successfully paid yet.
export const getCompletedAwaitingPaymentBookings = async (
  managerId = null
) => {
  const match = { bookingStatus: COMPLETED_STATUS };

  if (managerId) {
    match.$expr = buildManagerMatch(managerId).$expr;
  }

  return await bookingCollection()
    .aggregate([
      { $match: match },
      {
        $lookup: {
          from: "payments",
          let: { bookingId: "$_id" },
          pipeline: [
            {
              $match: {
                $expr: {
                  $eq: [
                    { $toString: "$bookingId" },
                    { $toString: "$$bookingId" },
                  ],
                },
              },
            },
            { $sort: { createdAt: -1 } },
            {
              $project: {
                _id: 1,
                status: 1,
                amount: 1,
                currency: 1,
                transactionId: 1,
                paidAt: 1,
                createdAt: 1,
              },
            },
          ],
          as: "payments",
        },
      },
      {
        $addFields: {
          hasPaidPayment: { $in: [PAID_STATUS, "$payments.status"] },
        },
      },
      {
        $match: {
          paymentStatus: { $ne: PAID_STATUS },
          hasPaidPayment: false,
        },
      },
      { $sort: { updatedAt: -1, createdAt: -1, _id: -1 } },
      {
        $project: {
          hasPaidPayment: 0,
          payments: 0,
        },
      },
    ])
    .toArray();
};

// Aggregated dashboard summary for a single catering manager.
export const getManagerAnalyticsOverview = async (managerId) => {
  const managerMatch = buildManagerMatch(managerId);

  const [bookingFacets, totalRevenue, monthlyRevenue, bookingStatusDistribution, popularPackages, awaitingPayments] =
    await Promise.all([
      bookingCollection()
        .aggregate([
          { $match: managerMatch },
          {
            $facet: {
              totals: [
                {
                  $group: {
                    _id: null,
                    totalBookings: { $sum: 1 },
                    completedBookings: {
                      $sum: {
                        $cond: [
                          { $eq: ["$bookingStatus", COMPLETED_STATUS] },
                          1,
                          0,
                        ],
                      },
                    },
                    pendingBookings: {
                      $sum: {
                        $cond: [{ $eq: ["$bookingStatus", "Pending"] }, 1, 0],
                      },
                    },
                  },
                },
              ],
            },
          },
        ])
        .toArray(),
      getTotalRevenue(managerId),
      getMonthlyRevenue(managerId),
      getBookingStatusDistribution(managerId),
      getPopularPackages(managerId),
      getCompletedAwaitingPaymentBookings(managerId),
    ]);

  const totals = bookingFacets[0]?.totals?.[0] || {
    totalBookings: 0,
    completedBookings: 0,
    pendingBookings: 0,
  };

  return {
    managerId: String(managerId),
    totalBookings: totals.totalBookings,
    totalRevenue,
    completedBookings: totals.completedBookings,
    pendingBookings: totals.pendingBookings,
    awaitingPaymentsCount: awaitingPayments.length,
    bookingStatusDistribution,
    monthlyRevenue,
    popularPackages,
  };
};
