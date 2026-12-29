import { userCollection } from "./admin.model.js";
import { packageCollection } from "../package/package.model.js";
import { bookingCollection } from "../bookings/booking.model.js";
export const updateUserRole = async (userId, role) => {
  const result = await userCollection().updateOne(
    { _id: userId },
    {
      $set: {
        role,
        updatedAt: new Date(),
      },
    }
  );

  return result;
};

export const getAllUsers = async () => {
  const result = await userCollection()
    .find(
      {},
      {
        projection: {
          name: 1,
          email: 1,
          role: 1,
          image: 1,
          createdAt: 1,
        },
      }
    )
    .toArray();

  return result;
};
export const getTotalUsers = async () => {
  const result = await userCollection().countDocuments({
       role:"Customer",
  });

  return result;
};

export const getTotalManagers = async () => {
  const result = await userCollection().countDocuments({
    role: "CateringManager",
  });

  return result;
};

export const getTotalPackages = async () => {
  const result = await packageCollection().countDocuments();

  return result;
};

export const getTotalBookings = async () => {
  const result = await bookingCollection().countDocuments();

  return result;
};


export const getTotalRevenue = async () => {
  const result = await bookingCollection()
    .aggregate([
      {
        $match: {
          paymentStatus: "Paid",
        },
      },
      {
        $group: {
          _id: null,
          totalRevenue: {
            $sum: "$totalAmount",
          },
        },
      },
    ])
    .toArray();

  return result[0]?.totalRevenue || 0;
};

export const getAdminStatistics = async () => {
  const [
    totalUsers,
    totalCustomers,
    totalManagers,
    totalPackages,
    totalBookings,
    totalRevenue,
     totalCompletedEvents,
  ] = await Promise.all([
    getTotalUsers(),
    getTotalCustomers(),
    getTotalManagers(),
    getTotalPackages(),
    getTotalBookings(),
    getTotalRevenue(),
      getTotalCompletedEvents(),
  ]);

  return {
    totalUsers,
    totalCustomers,
    totalManagers,
    totalPackages,
    totalBookings,
    totalRevenue,
     totalCompletedEvents,
  };
};
export const getTotalCompletedEvents = async () => {
  return await bookingCollection().countDocuments({
    bookingStatus: "Completed",
  });
};

export const getAllManagers = async () => {
  const result = await userCollection()
    .find(
      {
        role: "CateringManager",
      },
      {
        projection: {
          name: 1,
          email: 1,
          image: 1,
          role: 1,
          createdAt: 1,
        },
      }
    )
    .toArray();

  return result;
};

export const updateManagerStatus = async (managerId, isActive) => {
  const result = await userCollection().updateOne(
    {
      _id: managerId,
      role: "CateringManager",
    },
    {
      $set: {
        isActive,
        updatedAt: new Date(),
      },
    }
  );

  return result;
};
export const getManagerPackages = async (managerId) => {
  const result = await packageCollection()
    .find({
      managerId,
    })
    .toArray();

  return result;
};
export const getManagerBookings = async (managerId) => {
  const result = await bookingCollection()
    .find({
      managerId,
    })
    .toArray();

  return result;
};
export const searchCustomers = async (searchTerm = "") => {
  const query = {
    role: "Customer",
  };

  if (searchTerm.trim()) {
    const searchRegex = new RegExp(searchTerm, "i");

    query.$or = [
      { name: searchRegex },
      { email: searchRegex },
    ];
  }

  const result = await userCollection()
    .find(query, {
      projection: {
        name: 1,
        email: 1,
        image: 1,
        role: 1,
        createdAt: 1,
      },
    })
    .toArray();

  return result;
};
export const getCustomerDetails = async (customerId) => {
  const result = await userCollection().findOne(
    {
      _id: customerId,
      role: "Customer",
    },
    {
      projection: {
        name: 1,
        email: 1,
        image: 1,
        role: 1,
        createdAt: 1,
      },
    }
  );

  return result;
};

export const getMonthlyRevenue = async () => {
  const result = await bookingCollection()
    .aggregate([
      {
        $match: {
          paymentStatus: "Paid",
        },
      },
      {
        $group: {
          _id: {
            $dateToString: {
              format: "%Y-%m",
              date: "$createdAt",
            },
          },
          totalRevenue: {
            $sum: "$totalAmount",
          },
          totalPayments: {
            $sum: 1,
          },
        },
      },
      {
        $sort: {
          _id: 1,
        },
      },
    ])
    .toArray();

  return result;
};

export const getBookingStatusDistribution = async () => {
  const result = await bookingCollection()
    .aggregate([
      {
        $group: {
          _id: "$bookingStatus",
          totalBookings: {
            $sum: 1,
          },
        },
      },
      {
        $sort: {
          totalBookings: -1,
        },
      },
    ])
    .toArray();

  return result;
};

export const getPopularPackages = async () => {
  const result = await bookingCollection()
    .aggregate([
      {
        $group: {
          _id: "$packageId",
          totalBookings: {
            $sum: 1,
          },
        },
      },
      {
        $sort: {
          totalBookings: -1,
        },
      },
      {
        $lookup: {
          from: "packages",
          localField: "_id",
          foreignField: "_id",
          as: "package",
        },
      },
      {
        $unwind: "$package",
      },
      {
        $project: {
          _id: 0,
          packageId: "$_id",
          package: 1,
          totalBookings: 1,
        },
      },
    ])
    .toArray();

  return result;
};
export const getManagerBookingStatistics = async () => {
  const result = await bookingCollection()
    .aggregate([
      {
        $group: {
          _id: "$managerId",
          totalBookings: {
            $sum: 1,
          },
        },
      },
      {
        $lookup: {
          from: "user",
          localField: "_id",
          foreignField: "_id",
          as: "manager",
        },
      },
      {
        $unwind: "$manager",
      },
      {
        $project: {
          _id: 0,
          managerId: "$_id",
          managerName: "$manager.name",
          managerEmail: "$manager.email",
          totalBookings: 1,
        },
      },
      {
        $sort: {
          totalBookings: -1,
        },
      },
    ])
    .toArray();

  return result;
};