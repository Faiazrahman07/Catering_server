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